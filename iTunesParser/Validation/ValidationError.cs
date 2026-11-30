namespace iTunesSmartParser.Validation;

/// <summary>
/// Something that is wrong with a value, and where it is
/// </summary>
/// <param name="Path">
/// Where the problem is, from the value that was checked, in the way a request's properties are named, e.g.
/// "SubConjunctions[0].Rules[1]". It is empty if it is the value that was checked.
/// </param>
/// <param name="Message">What is wrong</param>
public record ValidationError(string Path, string Message);
