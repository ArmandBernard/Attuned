namespace iTunesSmartParser.Validation;

/// <summary>
/// The rules can't be stored in a smart playlist
/// </summary>
public class InvalidConjunctionException(IReadOnlyList<ValidationError> errors) : ValidationFailedException(errors);
