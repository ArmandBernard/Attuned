namespace iTunesSmartParser.Data;

/// <summary>
/// Whether all of the rules in a list need to match, or just any of them. The numbers are the ones iTunes stores.
/// </summary>
public enum ConjunctionType
{
    And = 0x00,
    Or = 0x01
}