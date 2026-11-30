using System.Buffers.Binary;
using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;

namespace iTunesParserTests.Playlists;

/// <summary>
/// A list of rules in encoded criteria, read by the names that the format gives its parts, so that a test can say what
/// is in the bytes instead of where.
///
/// The offsets are written here separately from the code being tested, so that a mistake in them is noticed.
/// </summary>
public class EncodedCriteria
{
    private const int HEADER_LENGTH = 136;
    private const int HEADER_RULE_COUNT = 8;
    private const int HEADER_CONJUNCTION = 12;

    private readonly byte[] _bytes;

    public EncodedCriteria(byte[] bytes)
    {
        _bytes = bytes;

        var rules = new List<EncodedRule>();
        var offset = HEADER_LENGTH;

        for (var i = 0; i < ReadInt32(HEADER_RULE_COUNT); i++)
        {
            var rule = new EncodedRule(bytes[offset..][..EncodedRule.LengthOfRuleAt(bytes, offset)]);

            rules.Add(rule);
            offset += rule.Bytes.Length;
        }

        Rules = rules;
    }

    public ConjunctionType Type => (ConjunctionType) ReadInt32(HEADER_CONJUNCTION);

    /// <summary>
    /// The rules that the header says there are, in order. A group is one rule.
    /// </summary>
    public IReadOnlyList<EncodedRule> Rules { get; }

    /// <summary>
    /// The number of bytes that the header and the rules take up
    /// </summary>
    public int Length => HEADER_LENGTH + Rules.Sum(x => x.Bytes.Length);

    private int ReadInt32(int offset) => BinaryPrimitives.ReadInt32BigEndian(_bytes.AsSpan(offset));
}

/// <summary>
/// A rule in encoded criteria, read by the names that the format gives its parts
/// </summary>
public class EncodedRule(byte[] bytes)
{
    private const int PREFIX_LENGTH = 56;

    // offsets in the prefix
    private const int FIELD = 0;
    private const int SIGN = 4;
    private const int VARIANT = 6;
    private const int OPERATOR = 7;
    private const int DATA_LENGTH = 52;

    // offsets in the 68 bytes of data that most rules have, of numbers that are 8 bytes long
    private const int FROM_VALUE = PREFIX_LENGTH + 0;
    private const int FROM_DATE = PREFIX_LENGTH + 8;
    private const int FROM_UNITS = PREFIX_LENGTH + 16;
    private const int TO_VALUE = PREFIX_LENGTH + 24;
    private const int TO_DATE = PREFIX_LENGTH + 32;
    private const int TO_UNITS = PREFIX_LENGTH + 40;

    public static int LengthOfRuleAt(byte[] criteria, int offset) =>
        PREFIX_LENGTH + BinaryPrimitives.ReadInt32BigEndian(criteria.AsSpan(offset + DATA_LENGTH));

    /// <summary>
    /// Every byte of the rule, including its data
    /// </summary>
    public byte[] Bytes => bytes;

    /// <summary>
    /// The number of the field the rule is about, which is 0 for a group
    /// </summary>
    public int Field => ReadInt32(FIELD);

    public Sign Sign => (Sign) bytes[SIGN];

    public RuleVariant Variant => (RuleVariant) bytes[VARIANT];

    public Operator Operator => (Operator) bytes[OPERATOR];

    public int DataLength => ReadInt32(DATA_LENGTH);

    public byte[] Data => bytes[PREFIX_LENGTH..];

    /// <summary>
    /// For a group, the list of rules that it has
    /// </summary>
    public EncodedCriteria List => new(Data);

    // The numbers that a rule has. How they are used depends on the kind of rule.
    public long FromValue => ReadInt64(FROM_VALUE);
    public long FromDate => ReadInt64(FROM_DATE);
    public long FromUnits => ReadInt64(FROM_UNITS);
    public long ToValue => ReadInt64(TO_VALUE);
    public long ToDate => ReadInt64(TO_DATE);
    public long ToUnits => ReadInt64(TO_UNITS);

    private int ReadInt32(int offset) => BinaryPrimitives.ReadInt32BigEndian(bytes.AsSpan(offset));

    private long ReadInt64(int offset) => BinaryPrimitives.ReadInt64BigEndian(bytes.AsSpan(offset));
}
