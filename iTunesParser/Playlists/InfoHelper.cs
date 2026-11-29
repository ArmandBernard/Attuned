using iTunesSmartParser.Data.Limits;

namespace iTunesSmartParser.Playlists;

public class InfoHelper(byte[] info)
{
    // INFO OFFSETS
    // Offsets for bytes which...
    internal const int LIVEUPDATE = 0; // determine whether live updating is enabled - Absolute offset
    internal const int MATCHBOOL = 1; // determine whether logical matching is to be performed - Absolute offset

    internal const int SELECTIONMETHOD = 7; // determine by what criteria limited playlists are populated - Absolute offset

    internal const int LIMITBOOL = 2; // determine whether results are limited - Absolute offset
    internal const int LIMITMETHOD = 3; // determine by what criteria the results are limited - Absolute offset
    internal const int LIMITINT = 8; // determine the limited - Absolute offset
    internal const int LIMITCHECKED = 12; // determine whether to exclude unchecked items - Absolute offset

    internal const int
        SELECTIONMETHODSIGN = 13; // determine whether certain selection methods are "most" or "least" - Absolute offset

    public bool IsLimited => info[LIMITBOOL] == 1;

    public bool OnlyChecked => info[LIMITCHECKED] == 1;

    public SelectionMethods SortBy => (SelectionMethods) info[SELECTIONMETHOD];

    public bool SortDescending => info[SELECTIONMETHODSIGN] == 0;

    public LimitUnits LimitUnits => (LimitUnits) Convert.ToInt32(info[LIMITMETHOD]);

    public int LimitNumber => Utils.ByteToInt(info.Skip(LIMITINT).Take(4).ToArray());

    public bool Match => info[MATCHBOOL] == 1;
    
    public bool LiveUpdate => info[LIVEUPDATE] == 1;
}