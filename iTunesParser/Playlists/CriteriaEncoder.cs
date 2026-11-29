using System.Buffers.Binary;
using System.Text;
using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;
using iTunesSmartParser.Data.Rules;
using iTunesSmartParser.Fields;
using iTunesSmartParser.Validation;
using static iTunesSmartParser.Playlists.CriteriaLayout;

namespace iTunesSmartParser.Playlists;

/// <summary>
/// Turns a <see cref="Conjunction"/> back into the bytes iTunes stores as a smart playlist's "Smart Criteria". It is the
/// inverse of <see cref="CriteriaParser"/>. <see cref="CriteriaLayout"/> describes the bytes.
/// </summary>
public static class CriteriaEncoder
{
    /// <summary>
    /// iTunes marks the "from value" and the "to value" of an "in the last" rule as not being used by filling them with
    /// this
    /// </summary>
    private const long UNUSED_VALUE = 0x2dae2dae2dae2daeL;

    /// <summary>
    /// Encode the rules as iTunes does.
    ///
    /// <see cref="Conjunction"/> keeps its rules and its groups apart, so it doesn't know which came first, and iTunes
    /// lets a person put them in any order. To keep the order that a playlist has, give the criteria the playlist has
    /// now. Any list in the conjunction with the same number of rules and groups as the one in the same place in the
    /// existing criteria, is written in the order of that one. Otherwise rules come before groups.
    /// </summary>
    /// <param name="conjunction">The rules to encode</param>
    /// <param name="existing">The criteria the playlist has now, if it has any</param>
    /// <exception cref="InvalidConjunctionException">A rule can't be stored in a smart playlist</exception>
    public static byte[] Encode(Conjunction conjunction, byte[]? existing = null)
    {
        ConjunctionValidator.ThrowIfInvalid(conjunction);

        return EncodeList(conjunction, ReadOrder(existing));
    }

    private static byte[] EncodeList(Conjunction conjunction, ListOrder? existingOrder)
    {
        // The existing order is only used if the list still has the same number of rules and groups
        var order = existingOrder != null && existingOrder.Fits(conjunction)
            ? existingOrder
            : ListOrder.RulesThenGroups(conjunction);

        var rules = new Queue<IRule>(conjunction.Rules);
        var groups = new Queue<Conjunction>(conjunction.SubConjunctions);

        var children = order.Slots.Select(slot => slot is GroupSlot group
                ? EncodeGroup(groups.Dequeue(), group.Order)
                : EncodeRule(rules.Dequeue()))
            .ToList();

        var list = new byte[HEADER_LENGTH + children.Sum(x => x.Length)];

        LIST_MAGIC.CopyTo(list);
        list[5] = 1;
        list[7] = 1;
        WriteInt(list, HEADER_RULE_COUNT, children.Count);
        WriteInt(list, HEADER_CONJUNCTION, (int) conjunction.Type);

        var offset = HEADER_LENGTH;
        foreach (var child in children)
        {
            child.CopyTo(list, offset);
            offset += child.Length;
        }

        return list;
    }

    private static byte[] EncodeGroup(Conjunction group, ListOrder? existingOrder)
    {
        var list = EncodeList(group, existingOrder);

        // A group is the rule 0, with the usual sign and operator for "is", that says that it is a group
        var rule = NewRule(0, list.Length, Sign.IntPositive, Operator.Is);
        rule[PREFIX_GROUP] = 1;

        list.CopyTo(rule, PREFIX_LENGTH);

        return rule;
    }

    /// <summary>
    /// What is in each place in a list, from first to last: a rule or a group
    /// </summary>
    private record ListOrder(IReadOnlyList<Slot> Slots)
    {
        public static ListOrder RulesThenGroups(Conjunction list) => new(
        [
            .. Enumerable.Repeat<Slot>(new RuleSlot(), list.Rules.Count),
            .. Enumerable.Repeat<Slot>(new GroupSlot(null), list.SubConjunctions.Count)
        ]);

        /// <summary>
        /// Whether there is a place for each of the rules and groups in a list, and no more
        /// </summary>
        public bool Fits(Conjunction list) =>
            Slots.OfType<RuleSlot>().Count() == list.Rules.Count &&
            Slots.OfType<GroupSlot>().Count() == list.SubConjunctions.Count;
    }

    private abstract record Slot;

    private sealed record RuleSlot : Slot;

    /// <summary>
    /// A place for a group, which has the order of what is in it, if that is known
    /// </summary>
    private sealed record GroupSlot(ListOrder? Order) : Slot;

    /// <summary>
    /// Find the order in criteria. If the criteria is not as expected, there is no order to keep.
    /// </summary>
    private static ListOrder? ReadOrder(byte[]? criteria)
    {
        if (criteria == null)
        {
            return null;
        }

        try
        {
            var order = ReadListOrder(criteria, 0, out var end);

            return end == criteria.Length ? order : null;
        }
        catch (Exception ex) when (ex is FormatException or ArgumentException)
        {
            return null;
        }
    }

    private static ListOrder ReadListOrder(byte[] criteria, int start, out int end)
    {
        if (start + HEADER_LENGTH > criteria.Length || !criteria.AsSpan(start, 4).SequenceEqual(LIST_MAGIC))
        {
            throw new FormatException("Expected a list of rules.");
        }

        var count = ReadInt(criteria, start + HEADER_RULE_COUNT);
        var offset = start + HEADER_LENGTH;

        var slots = new List<Slot>();

        for (var i = 0; i < count; i++)
        {
            var field = ReadInt(criteria, offset + PREFIX_FIELD);
            var dataLength = ReadInt(criteria, offset + PREFIX_DATA_LENGTH);

            if (dataLength < 0 || offset + PREFIX_LENGTH + dataLength > criteria.Length)
            {
                throw new FormatException("A rule is longer than the criteria.");
            }

            slots.Add(field == 0
                ? new GroupSlot(ReadListOrder(criteria, offset + PREFIX_LENGTH, out _))
                : new RuleSlot());

            offset += PREFIX_LENGTH + dataLength;
        }

        end = offset;

        return new ListOrder(slots);
    }

    private static byte[] EncodeRule(IRule rule) => rule switch
    {
        StringRule stringRule => EncodeString(stringRule),
        IntRule intRule => EncodeInt(intRule),
        DateRule dateRule => EncodeDate(dateRule),
        TimeSpanRule timeSpanRule => EncodeTimeSpan(timeSpanRule),
        BooleanRule booleanRule => EncodeBoolean(booleanRule),
        DictionaryRule dictionaryRule => EncodeDictionary(dictionaryRule),
        PlaylistRule playlistRule => EncodePlaylist(playlistRule),
        _ => throw new InvalidOperationException($"{rule.GetType().Name} should have been rejected by the validator.")
    };

    #region rules

    private static byte[] EncodeString(StringRule rule)
    {
        var text = Encoding.BigEndianUnicode.GetBytes(rule.Value);

        var bytes = NewRule((int) rule.Field, text.Length, rule.Sign, rule.Operator);

        text.CopyTo(bytes, PREFIX_LENGTH);

        return bytes;
    }

    private static byte[] EncodeInt(IntRule rule)
    {
        var isRange = rule.Operator == Operator.Other;

        var from = rule.ValueA;
        var to = isRange ? rule.ValueB!.Value : from;

        if (RatingScale.Applies(rule.Field))
        {
            // Each number of stars is a band of the numbers that are stored. A range covers from the start of the
            // first band to the end of the last. "Greater than" has to be above the whole band, but "less than" is
            // below the start of it.
            (from, to) = rule.Operator switch
            {
                Operator.Other => (RatingScale.FirstStored(from), RatingScale.LastStored(to)),
                Operator.Greater => (RatingScale.LastStored(from), RatingScale.LastStored(from)),
                _ => (RatingScale.FirstStored(from), RatingScale.FirstStored(from))
            };
        }

        var bytes = NewFixedRule((int) rule.Field, rule.Sign, rule.Operator);

        if (isRange)
        {
            bytes[PREFIX_VARIANT] = (byte) RuleVariant.Range;
        }

        WriteLong(bytes, PREFIX_LENGTH + FROM_VALUE, from);
        WriteLong(bytes, PREFIX_LENGTH + TO_VALUE, to);

        return bytes;
    }

    private static byte[] EncodeDate(DateRule rule)
    {
        var isRange = rule.Operator == Operator.Other;

        var from = Utils.DateTimeToMacSeconds(rule.ValueA);
        var to = isRange ? Utils.DateTimeToMacSeconds(rule.ValueB!.Value) : from;

        var bytes = NewFixedRule((int) rule.Field, rule.Sign, rule.Operator);

        if (isRange)
        {
            bytes[PREFIX_VARIANT] = (byte) RuleVariant.Range;
        }

        WriteLong(bytes, PREFIX_LENGTH + FROM_VALUE, from);
        WriteLong(bytes, PREFIX_LENGTH + TO_VALUE, to);

        return bytes;
    }

    /// <summary>
    /// "in the last [number] [days, weeks or months]"
    /// </summary>
    private static byte[] EncodeTimeSpan(TimeSpanRule rule)
    {
        var seconds = (long) rule.Value.TotalSeconds;

        var unit = rule.Value.LargestWholeUnit()!.Value;

        var bytes = NewFixedRule((int) rule.Field, rule.Sign, rule.Operator);

        bytes[PREFIX_VARIANT] = (byte) RuleVariant.TimeSpan;

        WriteLong(bytes, PREFIX_LENGTH + FROM_VALUE, UNUSED_VALUE);
        // "in the last" a number of units is a date in x units before now
        WriteLong(bytes, PREFIX_LENGTH + FROM_DATE, -(seconds / (int) unit));
        WriteLong(bytes, PREFIX_LENGTH + FROM_UNITS, (int) unit);
        WriteLong(bytes, PREFIX_LENGTH + TO_VALUE, UNUSED_VALUE);

        return bytes;
    }

    private static byte[] EncodeBoolean(BooleanRule rule)
    {
        // iTunes stores false as a rule that "is" the field's number, and true as the same rule negated
        var bytes = NewFixedRule((int) rule.Field, rule.Sign == Sign.IntPositive ? Sign.IntNegative : Sign.IntPositive,
            Operator.Is);

        var value = BooleanStorage.StoredValue(rule.Field);

        WriteLong(bytes, PREFIX_LENGTH + FROM_VALUE, value);
        WriteLong(bytes, PREFIX_LENGTH + TO_VALUE, value);

        return bytes;
    }

    private static byte[] EncodePlaylist(PlaylistRule rule)
    {
        var bytes = NewFixedRule((int) rule.Field, rule.Sign, rule.Operator);

        // The playlist's persistent id is a number, and is in the rule's data in the same way as the number in an "is"
        // rule on a number.
        var id = Convert.FromHexString(rule.Value);
        id.CopyTo(bytes, PREFIX_LENGTH + FROM_VALUE);
        id.CopyTo(bytes, PREFIX_LENGTH + TO_VALUE);

        return bytes;
    }

    private static byte[] EncodeDictionary(DictionaryRule rule)
    {
        var value = LookUpValue(rule);

        // "Other" means the value is one of a list: iTunes uses it for the playlists that are built in, and for "is" some
        // media kinds
        var isList = rule.Operator == Operator.Other || Dictionaries.IsStoredAsList(rule.Field, value);

        var bytes = NewFixedRule((int) rule.Field, rule.Sign, isList ? Operator.Other : rule.Operator);

        if (isList)
        {
            bytes[PREFIX_VARIANT] = (byte) RuleVariant.AnyOf;
        }

        WriteLong(bytes, PREFIX_LENGTH + FROM_VALUE, value);
        WriteLong(bytes, PREFIX_LENGTH + TO_VALUE, value);

        return bytes;
    }

    /// <summary>
    /// Find the number for the name of a value in a list. More than one number can have the same name. "Music" is 1
    /// when it is chosen by a person, but "Music" in the playlist that has all of the music is another number.
    /// </summary>
    private static int LookUpValue(DictionaryRule rule)
    {
        var matches = Dictionaries.For(rule.Field).Where(x => x.Value == rule.Value).Select(x => x.Key).ToList();

        return rule.Operator == Operator.Is ? matches.First() : matches.Last();
    }

    #endregion

    #region helpers

    private static byte[] NewFixedRule(int field, Sign sign, Operator @operator)
    {
        var bytes = NewRule(field, FIXED_DATA_LENGTH, sign, @operator);

        // The units are the number 1, except where a number of days, weeks or months is given
        WriteLong(bytes, PREFIX_LENGTH + FROM_UNITS, 1);
        WriteLong(bytes, PREFIX_LENGTH + TO_UNITS, 1);

        return bytes;
    }

    private static byte[] NewRule(int field, int dataLength, Sign sign, Operator @operator)
    {
        var bytes = new byte[PREFIX_LENGTH + dataLength];

        WriteInt(bytes, PREFIX_FIELD, field);
        bytes[PREFIX_SIGN] = (byte) sign;
        bytes[PREFIX_OPERATOR] = (byte) @operator;
        WriteInt(bytes, PREFIX_DATA_LENGTH, dataLength);

        return bytes;
    }

    private static int ReadInt(byte[] bytes, int offset) =>
        BinaryPrimitives.ReadInt32BigEndian(bytes.AsSpan(offset));

    private static void WriteInt(byte[] bytes, int offset, int value) =>
        BinaryPrimitives.WriteInt32BigEndian(bytes.AsSpan(offset), value);

    private static void WriteLong(byte[] bytes, int offset, long value) =>
        BinaryPrimitives.WriteInt64BigEndian(bytes.AsSpan(offset), value);

    #endregion
}
