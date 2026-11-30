namespace iTunesSmartParser.Fields;

public enum BoolFields
{
    HasArtwork = 0x25,
    Purchased = 0x29,
    Checked = 0x1d
}

/// <summary>
/// How a rule about a boolean field is stored. In a playlist that iTunes wrote, "is false" is the rule that "is" a number,
/// and "is true" is the same rule negated. The number depends on the field.
/// </summary>
public static class BooleanStorage
{
    /// <summary>
    /// The number that the rule is about: 1 for Ticked, and 0 for Purchased and Has Artwork. Ticked is the field that is
    /// the other way round to the others, as it is stored as a rule about the track not being ticked.
    /// </summary>
    public static long StoredValue(BoolFields field) => field == BoolFields.Checked ? 1 : 0;
}
