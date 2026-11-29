using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;

namespace iTunesSmartParser.Playlists;

/// <summary>
/// Where things are in the bytes iTunes stores as a smart playlist's "Smart Criteria". These are used to read the
/// bytes with <see cref="CriteriaParser"/> and to write them with <see cref="CriteriaEncoder"/>.
///
/// These rules are inferred from real smart playlists, but there may be gaps.
///
/// A list of rules ("SLst") is a 136 byte header followed by its rules, one after another:
/// <code>
///   0   "SLst"
///   4   00 01 00 01     (iTunes writes these as constants)
///   8   int             the number of rules (a group counts as one rule)
///   12  int             the <see cref="ConjunctionType"/>: 0 if all of the rules must match, 1 if any of them can
///   16  zeros           (120 bytes)
/// </code>
///
/// A rule is a 56 byte prefix, followed by its data. The prefix is:
/// <code>
///   0   int             the field being matched, or 0 for a group of rules
///   4   byte            the <see cref="Sign"/>: whether the rule is negated and whether it is a string or number rule
///   5   byte            always 0
///   6   byte            the <see cref="RuleVariant"/>: 1 for a range, 2 for "in the last", 4 for one of a list of values
///   7   byte            the <see cref="Operator"/>
///   8   byte            1 if the rule is a group, which has a list of rules as its data, otherwise 0
///   9   zeros           (43 bytes)
///   52  int             the length of the data, in bytes
/// </code>
///
/// A string rule's data is the string in UTF-16, big endian. There is no null at the end.
///
/// Every other kind of rule has 68 bytes of data, made of six 8 byte numbers and 20 bytes of zeros. Best to read the
/// code to figure out the possible combinations.
///
/// A group's data is a nested list of rules, so a group is a prefix with a field of 0, followed by a nested "SLst". The
/// nested list's rules follow its header directly.
///
/// Every offset here is from the start of the list or the rule that it is in, and every integer is big endian.
/// </summary>
internal static class CriteriaLayout
{
    public static ReadOnlySpan<byte> LIST_MAGIC => "SLst"u8;

    public const int HEADER_LENGTH = 136;
    public const int PREFIX_LENGTH = 56;
    public const int FIXED_DATA_LENGTH = 68;

    // offsets in a header
    public const int HEADER_RULE_COUNT = 8;
    public const int HEADER_CONJUNCTION = 12;

    // offsets in a rule's prefix
    public const int PREFIX_FIELD = 0;
    public const int PREFIX_SIGN = 4;
    public const int PREFIX_VARIANT = 6;
    public const int PREFIX_OPERATOR = 7;
    public const int PREFIX_GROUP = 8;
    public const int PREFIX_DATA_LENGTH = 52;

    // offsets in a rule's 68 bytes of data
    public const int FROM_VALUE = 0;
    public const int FROM_DATE = 8;
    public const int FROM_UNITS = 16;
    public const int TO_VALUE = 24;
    public const int TO_UNITS = 40; // (the "to date" is at 32, and is always 0)
}
