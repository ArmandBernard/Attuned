namespace iTunesSmartParser.Fields;

/// <summary>
/// How a rule stores a number of stars. iTunes stores a rating as 20 for each star, and the stored numbers from 20 times
/// a number of stars up to 9 more than that all count as that number of stars. So 3 stars is the numbers from 60 to 69,
/// and "up to 5 stars" is stored as up to 109.
/// </summary>
public static class RatingScale
{
    private const int PER_STAR = 20;
    private const int LAST_AFTER_FIRST = 9;

    /// <summary>
    /// Whether a rule about the field is about a number of stars, which are stored in this way
    /// </summary>
    public static bool Applies(IntFields field) => field is IntFields.Rating or IntFields.AlbumRating;

    /// <summary>
    /// The number of stars that a stored rating counts as
    /// </summary>
    public static long ToStars(long stored) => stored / PER_STAR;

    /// <summary>
    /// The lowest stored rating that counts as the number of stars
    /// </summary>
    public static long FirstStored(long stars) => stars * PER_STAR;

    /// <summary>
    /// The highest stored rating that counts as the number of stars
    /// </summary>
    public static long LastStored(long stars) => FirstStored(stars) + LAST_AFTER_FIRST;
}
