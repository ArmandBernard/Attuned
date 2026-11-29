namespace iTunesSmartParser.Fields;

public enum BoolFields
{
    HasArtwork = 0x25,
    Purchased = 0x29,
    Checked = 0x1d
}

/// <summary>
/// How a rule about a boolean field is stored. iTunes stores "is true" and "is false" both as a rule that "is" 1, and says
/// which it is by whether the rule is negated.
/// </summary>
public static class BooleanStorage
{
    /// <summary>
    /// Whether the rule iTunes stores for "is true" is the one that is negated. It is for Ticked, which is stored as a
    /// rule about the track not being ticked. This is the case in a playlist that iTunes wrote. It is not known for the
    /// other fields, so they are taken to be stored the other way round.
    /// </summary>
    public static bool TrueIsNegated(BoolFields field) => field == BoolFields.Checked;
}
