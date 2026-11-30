using System.Buffers.Binary;
using System.Text;
using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;
using iTunesSmartParser.Fields;
using static iTunesSmartParser.Playlists.CriteriaLayout;

namespace iTunesSmartParser.Playlists;

/// <summary>
/// Reads values from the bytes of a smart playlist's criteria. See <see cref="CriteriaLayout"/> for what the bytes are.
/// Where a method takes an offset, it is of the start of the rule that is being read.
/// </summary>
public class CriteriaHelper(byte[] criteria)
{
    // The numbers in a rule are 8 bytes. Integers are read in full, as a size in bytes can be more than 4 bytes hold. The
    // rest (dates, and the units and number of a time span) only have the last 4 bytes read, as the first 4 are 0.
    private const int NUMBER_LENGTH = 8;
    private const int NUMBER_READ_LENGTH = 4;

    /// <summary>
    /// The offset of the first rule in the criteria
    /// </summary>
    public static int StartingOffset => HEADER_LENGTH;

    public int Field(int offset) => ReadInt(offset + PREFIX_FIELD);

    #region logic properties

    /// <summary>
    /// Whether all of the rules at the top need to match, or any of them
    /// </summary>
    public ConjunctionType LogicType => ListType(0);

    /// <summary>
    /// Whether all of the rules in a group need to match, or any of them
    /// </summary>
    public ConjunctionType SubLogicType(int offset) => ListType(NestedListOffset(offset));

    public Sign GetSign(int offset) => (Sign) criteria[offset + PREFIX_SIGN];

    public Operator GetRule(int offset) => (Operator) criteria[offset + PREFIX_OPERATOR];

    private RuleVariant GetVariant(int offset) => (RuleVariant) criteria[offset + PREFIX_VARIANT];

    public bool IsListField(int offset) => GetVariant(offset) == RuleVariant.AnyOf;

    public bool IsRangeField(int offset) =>
        GetRule(offset) == Operator.Other && GetVariant(offset) == RuleVariant.Range;

    /// <summary>
    /// The number of rules directly in a group
    /// </summary>
    public int NumberOfSubExpressions(int offset) => ReadInt(NestedListOffset(offset) + HEADER_RULE_COUNT);

    /// <summary>
    /// The offset of the first rule in a group. The rules in a group follow directly after its header.
    /// </summary>
    public static int PostSubExpressionOffset(int offset) => NestedListOffset(offset) + HEADER_LENGTH;

    private ConjunctionType ListType(int listOffset) => (ConjunctionType) ReadInt(listOffset + HEADER_CONJUNCTION);

    /// <summary>
    /// The list of rules that a group has in its data
    /// </summary>
    private static int NestedListOffset(int groupOffset) => groupOffset + PREFIX_LENGTH;

    #endregion

    #region strings

    /// <summary>
    /// Strings are stored as a length in bytes, followed by that many bytes of big endian UTF-16.
    /// </summary>
    public string ReadStringContent(int offset)
    {
        var start = offset + PREFIX_LENGTH;

        var length = ReadInt(offset + PREFIX_DATA_LENGTH);

        // don't read past the end if the data is cut short
        length = Math.Clamp(length, 0, criteria.Length - start);

        // a character is 2 bytes, so a half character at the end can't be read
        return Encoding.BigEndianUnicode.GetString(criteria, start, length - length % 2);
    }

    /// <summary>
    /// The offset of the rule after a string rule
    /// </summary>
    public static int PostStringOffset(int offset, string content) => offset + PREFIX_LENGTH + 2 * content.Length;

    #endregion

    #region ints

    public long IntA(int offset) => HandleIntField(offset, FROM_VALUE);

    public long IntB(int offset) => HandleIntField(offset, TO_VALUE);

    private long HandleIntField(int offset, int numberOffset)
    {
        var rawValue = BinaryPrimitives.ReadInt64BigEndian(
            criteria.AsSpan(offset + PREFIX_LENGTH + numberOffset, NUMBER_LENGTH));

        // ratings field requires special attention as it gives weird numbers like 109 for 5 stars
        if (RatingScale.Applies((IntFields) Field(offset)))
        {
            return RatingScale.ToStars(rawValue);
        }

        return rawValue;
    }

    #endregion

    #region dates

    public DateTime DateA(int offset) => Utils.BytesToDateTime(NumberBytes(offset, FROM_VALUE));

    public DateTime DateB(int offset) => Utils.BytesToDateTime(NumberBytes(offset, TO_VALUE));

    /// <summary>
    /// Whether a rule about a boolean field is for it being true. See <see cref="BooleanStorage"/>: it is the rule that
    /// is not the field's number. A rule about another number is read as being for the opposite.
    /// </summary>
    public bool IsTrueBoolean(int offset)
    {
        var isTheNumber = IntA(offset) == BooleanStorage.StoredValue((BoolFields) Field(offset));
        var isNegated = GetSign(offset) != Sign.IntPositive;

        return isTheNumber == isNegated;
    }

    public bool IsTimeSpanRule(int offset) =>
        GetRule(offset) == Operator.Other && GetVariant(offset) == RuleVariant.TimeSpan;

    public TimeUnits TimeUnits(int offset) => (TimeUnits) Utils.ByteToInt(NumberBytes(offset, FROM_UNITS));

    // Determine the number of the given time unit
    // (I have no idea why this needs two's complement, needs to be capped or the + 1)
    public int TimeSpanValue(int offset)
    {
        var bytes = NumberBytes(offset, FROM_DATE);

        var flippedBytes = bytes.Select(b => (byte) ~b);

        return (int) ((Utils.ByteToInt(flippedBytes) + 1) % 4294967296);
    }

    #endregion

    #region playlist ids

    /// <summary>
    /// A playlist's persistent id is stored as a number, which is the first number in the rule's data. It is read as 16
    /// hex digits, e.g. 0AB4B9146BF18882.
    /// </summary>
    public string PlaylistId(int offset) =>
        Convert.ToHexString(criteria, offset + PREFIX_LENGTH + FROM_VALUE, NUMBER_LENGTH);

    #endregion

    /// <summary>
    /// The offset of the rule after a rule that has a number or a date
    /// </summary>
    public static int PostFixedLengthFieldOffset(int offset) => offset + PREFIX_LENGTH + FIXED_DATA_LENGTH;

    public bool KeepReading(int offset) => offset < criteria.Length;

    private int ReadInt(int offset) => Utils.ByteToInt(criteria.Skip(offset).Take(4));

    private IEnumerable<byte> NumberBytes(int offset, int numberOffset) =>
        criteria.Skip(offset + PREFIX_LENGTH + numberOffset + NUMBER_LENGTH - NUMBER_READ_LENGTH)
            .Take(NUMBER_READ_LENGTH);
}
