namespace iTunesSmartParser.Validation;

/// <summary>
/// The rules can't be stored in a smart playlist
/// </summary>
public class InvalidConjunctionException(IReadOnlyList<ValidationError> errors)
    : ArgumentException(string.Join(Environment.NewLine,
        errors.Select(x => x.Path == "" ? x.Message : $"{x.Path}: {x.Message}")))
{
    public IReadOnlyList<ValidationError> Errors { get; } = errors;
}
