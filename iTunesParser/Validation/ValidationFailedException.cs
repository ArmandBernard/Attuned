namespace iTunesSmartParser.Validation;

/// <summary>
/// A value can't be stored in a smart playlist, for one or more reasons
/// </summary>
public class ValidationFailedException(IReadOnlyList<ValidationError> errors) : ArgumentException(Describe(errors))
{
    public IReadOnlyList<ValidationError> Errors { get; } = errors;

    private static string Describe(IReadOnlyList<ValidationError> errors) => string.Join(Environment.NewLine,
        errors.Select(x => x.Path == "" ? x.Message : $"{x.Path}: {x.Message}"));
}
