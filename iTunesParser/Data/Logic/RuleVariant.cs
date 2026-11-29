namespace iTunesSmartParser.Data.Logic;

/// <summary>
/// Says what kind of value a rule is about. It is only ever set on a rule with <see cref="Operator.Other"/>, apart
/// from lists of values.
/// </summary>
public enum RuleVariant
{
    /// <summary>
    /// A single value
    /// </summary>
    None = 0x00,

    /// <summary>
    /// Between two values ("is in the range")
    /// </summary>
    Range = 0x01,

    /// <summary>
    /// A number of days, weeks or months before now ("in the last")
    /// </summary>
    TimeSpan = 0x02,

    /// <summary>
    /// One of a list of values. iTunes uses this for the playlists that are built in.
    /// </summary>
    AnyOf = 0x04
}
