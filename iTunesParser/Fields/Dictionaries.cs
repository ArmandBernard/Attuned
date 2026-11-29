namespace iTunesSmartParser.Fields;

public static class Dictionaries
{
    public static readonly Dictionary<string, string> File = new()
    {
        {"Protected AAC audio file", ".m4p"},
        {"MPEG audio file", ".mp3"},
        {"AIFF audio file", ".aiff"},
        {"WAV audio file", ".wav"},
        {"QuickTime movie file", ".mov"},
        {"MPEG-4 video file", ".mp4"},
        {"AAC audio file", ".m4a"},
    };

    public static readonly Dictionary<int, string> Media = new()
    {
        {0x01, "Music"},
        {0x02, "Movie"},
        {0x04, "Podcast"},
        {0x08, "Audiobook"},
        {0x20, "Music Video"},
        {0x40, "TV Show"},
        {0x400, "Home Video"},
        {0x10000, "iTunes Extras"},
        {0x100000, "Voice Memo"},
        {0x200000, "iTunes U"},
        {0xC00000, "Book"},
        {0xC00008, "Book or Audiobook"},
        {0x1021B1, "Music"},
        {0x208004, "Undesired Music"},
        {0x20A004, "Undesired Other"}
    };

    public static readonly Dictionary<int, string> Love = new()
    {
        {0x00, "None"},
        {0x02, "Loved"},
        {0x03, "Disliked"}
    };

    public static readonly Dictionary<int, string> Location = new()
    {
        {0x01, "Computer"},
        {0x10, "iCloud"}
    };

    public static readonly Dictionary<int, string> iCloudStatus = new()
    {
        {0x01, "Purchased"},
        {0x02, "Matched"},
        {0x03, "Uploaded"},
        {0x04, "Ineligible"},
        {0x05, "Local Only"},
        {0x07, "Duplicate"}
    };

    /// <summary>
    /// The values that a rule about the given field can be, by number
    /// </summary>
    public static Dictionary<int, string> For(DictionaryFields field) => field switch
    {
        DictionaryFields.Love => Love,
        // the rule that was made in iTunes for Album Love chose "Loved", which is 2 here as well
        DictionaryFields.AlbumLove => Love,
        DictionaryFields.MediaKind => Media,
        DictionaryFields.Location => Location,
        DictionaryFields.iCloudStatus => iCloudStatus,
        _ => throw new ArgumentOutOfRangeException(nameof(field), field, "Unknown field.")
    };
}