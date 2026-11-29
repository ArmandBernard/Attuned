namespace iTunesSmartParser.Validation;

/// <summary>
/// The limit can't be stored in a smart playlist
/// </summary>
public class InvalidLimitException(IReadOnlyList<ValidationError> errors) : ValidationFailedException(errors);
