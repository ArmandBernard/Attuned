using iTunesSmartParser.Data.Limits;

namespace iTunesSmartParser.Validation;

/// <summary>
/// Checks that a limit can be stored in a smart playlist
/// </summary>
public static class LimitValidator
{
    /// <summary>
    /// Find everything that is wrong with the limit, so that all of it can be reported at once. Nothing is returned if
    /// the limit can be stored. Paths are the names of the properties of the limit.
    /// </summary>
    public static IReadOnlyList<ValidationError> Validate(Limit limit)
    {
        var errors = new List<ValidationError>();

        if (!Enum.IsDefined(limit.Units))
        {
            errors.Add(new ValidationError(nameof(Limit.Units), $"{limit.Units} is not a unit that a limit can be in."));
        }

        if (!Enum.IsDefined(limit.SortBy))
        {
            errors.Add(new ValidationError(nameof(Limit.SortBy),
                $"{limit.SortBy} is not a way that a limit can select songs."));
        }

        if (limit.Amount < 0)
        {
            errors.Add(new ValidationError(nameof(Limit.Amount), "A limit can't be below 0."));
        }

        return errors;
    }

    /// <exception cref="InvalidLimitException">The limit can't be stored</exception>
    public static void ThrowIfInvalid(Limit limit)
    {
        var errors = Validate(limit);

        if (errors.Count > 0)
        {
            throw new InvalidLimitException(errors);
        }
    }
}
