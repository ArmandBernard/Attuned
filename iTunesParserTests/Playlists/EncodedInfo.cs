using System.Buffers.Binary;

namespace iTunesParserTests.Playlists;

/// <summary>
/// The bytes of a smart playlist's info, read by the names that the format gives its parts, so that a test can say what
/// is in the bytes instead of where.
///
/// The offsets are written here separately from the code being tested, so that a mistake in them is noticed.
/// </summary>
public class EncodedInfo(byte[] bytes)
{
    private const int LIVE_UPDATING = 0;
    private const int MATCHING = 1;
    private const int LIMITED = 2;
    private const int UNITS = 3;
    private const int SORT_BY = 7;
    private const int AMOUNT = 8; // 4 bytes
    private const int ONLY_CHECKED = 12;
    private const int SORT_DIRECTION = 13;

    /// <summary>
    /// The offset of a byte that is 7 in every playlist. Nothing else is known about it.
    /// </summary>
    public const int ALWAYS_SEVEN_OFFSET = 19;

    /// <summary>
    /// The offset of a byte that is 0 in some playlists and 1 in others. It looks like a flag that iTunes sets when
    /// it upgrades an old library. See SmartPlaylistWriting.md.
    /// </summary>
    public const int UNEXPLAINED_OFFSET = 21;

    // The offsets of the bytes that each setting is in
    public static readonly int[] LiveUpdatingOffsets = [LIVE_UPDATING];
    public static readonly int[] MatchingOffsets = [MATCHING];

    public static readonly int[] LimitOffsets =
        [LIMITED, UNITS, SORT_BY, AMOUNT, AMOUNT + 1, AMOUNT + 2, AMOUNT + 3, ONLY_CHECKED, SORT_DIRECTION];

    public bool LiveUpdating => bytes[LIVE_UPDATING] == 1;

    public bool Matching => bytes[MATCHING] == 1;

    /// <summary>
    /// The number that the limit's units are stored as
    /// </summary>
    public byte Units => bytes[UNITS];

    public int Amount => BinaryPrimitives.ReadInt32BigEndian(bytes.AsSpan(AMOUNT));

    /// <summary>
    /// Whether the limit takes the least (rather than the most) of what it selects by. The most is stored as 0.
    /// </summary>
    public bool TakesLeast => bytes[SORT_DIRECTION] == 1;

    public byte AlwaysSeven => bytes[ALWAYS_SEVEN_OFFSET];

    public byte Unexplained => bytes[UNEXPLAINED_OFFSET];
}
