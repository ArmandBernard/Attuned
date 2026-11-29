using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;
using iTunesSmartParser.Data.Rules;
using iTunesSmartParser.Fields;

namespace iTunesSmartParser.Validation;

/// <summary>
/// Checks that rules can be stored in a smart playlist, which means that each rule has an operator and sign that go with
/// the field it is about, and a value that can be stored.
/// </summary>
public static class ConjunctionValidator
{
    private static readonly Operator[] _stringOperators = [Operator.Is, Operator.Contains, Operator.Starts, Operator.Ends];
    private static readonly Operator[] _numberOperators = [Operator.Is, Operator.Greater, Operator.Less, Operator.Other];

    private static readonly Sign[] _stringSigns = [Sign.StringPositive, Sign.StringNegative];
    private static readonly Sign[] _numberSigns = [Sign.IntPositive, Sign.IntNegative];

    /// <summary>
    /// Find everything that is wrong with the rules, so that all of it can be reported at once. Nothing is returned if
    /// the rules can be stored.
    /// </summary>
    public static IReadOnlyList<ValidationError> Validate(Conjunction conjunction)
    {
        var errors = new List<ValidationError>();

        Validate(conjunction, "", errors);

        return errors;
    }

    /// <exception cref="InvalidConjunctionException">The rules can't be stored</exception>
    public static void ThrowIfInvalid(Conjunction conjunction)
    {
        var errors = Validate(conjunction);

        if (errors.Count > 0)
        {
            throw new InvalidConjunctionException(errors);
        }
    }

    private static void Validate(Conjunction conjunction, string path, List<ValidationError> errors)
    {
        for (var i = 0; i < conjunction.Rules.Count; i++)
        {
            var rulePath = Combine(path, $"Rules[{i}]");

            errors.AddRange(Problems(conjunction.Rules[i]).Select(x => new ValidationError(rulePath, x)));
        }

        for (var i = 0; i < conjunction.SubConjunctions.Count; i++)
        {
            Validate(conjunction.SubConjunctions[i], Combine(path, $"SubConjunctions[{i}]"), errors);
        }
    }

    private static string Combine(string path, string name) => path == "" ? name : $"{path}.{name}";

    private static IEnumerable<string> Problems(IRule rule) => rule switch
    {
        StringRule stringRule => OperatorAndSignProblems(stringRule, _stringOperators, _stringSigns)
            .Concat(FieldProblems(stringRule.Field)),

        IntRule intRule => OperatorAndSignProblems(intRule, _numberOperators, _numberSigns)
            .Concat(FieldProblems(intRule.Field))
            .Concat(RangeProblems(intRule, intRule.ValueB != null)),

        DateRule dateRule => OperatorAndSignProblems(dateRule, _numberOperators, _numberSigns)
            .Concat(FieldProblems(dateRule.Field))
            .Concat(RangeProblems(dateRule, dateRule.ValueB != null))
            .Concat(DateProblems(dateRule)),

        TimeSpanRule timeSpanRule => OperatorAndSignProblems(timeSpanRule, [Operator.Other], _numberSigns)
            .Concat(FieldProblems(timeSpanRule.Field))
            .Concat(TimeSpanProblems(timeSpanRule)),

        BooleanRule booleanRule => OperatorAndSignProblems(booleanRule, [Operator.Is], _numberSigns)
            .Concat(FieldProblems(booleanRule.Field)),

        DictionaryRule dictionaryRule => OperatorAndSignProblems(dictionaryRule, [Operator.Is, Operator.Other], _numberSigns)
            .Concat(FieldProblems(dictionaryRule.Field))
            .Concat(DictionaryProblems(dictionaryRule)),

        PlaylistRule playlistRule => OperatorAndSignProblems(playlistRule, [Operator.Is], _numberSigns)
            .Concat(FieldProblems(playlistRule.Field))
            .Concat(PlaylistIdProblems(playlistRule)),

        _ => [$"{rule.GetType().Name} is not a kind of rule that can be written."]
    };

    private static IEnumerable<string> OperatorAndSignProblems(IRule rule, Operator[] operators, Sign[] signs)
    {
        if (!operators.Contains(rule.Operator))
        {
            yield return
                $"{rule.GetType().Name} can't use the operator {rule.Operator}. It can use {string.Join(", ", operators)}.";
        }

        if (!signs.Contains(rule.Sign))
        {
            yield return $"{rule.GetType().Name} can't use the sign {rule.Sign}. It can use {string.Join(", ", signs)}.";
        }
    }

    private static IEnumerable<string> FieldProblems<TField>(TField field) where TField : struct, Enum
    {
        if (!Enum.IsDefined(field))
        {
            yield return $"{field} is not a field that {typeof(TField).Name} has.";
        }
    }

    private static IEnumerable<string> RangeProblems(IRule rule, bool hasSecondValue)
    {
        if (rule.Operator == Operator.Other && !hasSecondValue)
        {
            yield return $"A range needs two values, but this {rule.GetType().Name} has one.";
        }
    }

    private static IEnumerable<string> DateProblems(DateRule rule)
    {
        var dates = rule.Operator == Operator.Other && rule.ValueB != null
            ? new[] {rule.ValueA, rule.ValueB.Value}
            : [rule.ValueA];

        return dates.Where(x => !Utils.TryDateTimeToMacSeconds(x, out _))
            .Select(x => $"The date {x:O} can't be stored. Dates must be between 1904 and 2040.");
    }

    private static IEnumerable<string> TimeSpanProblems(TimeSpanRule rule)
    {
        if (rule.Value.LargestWholeUnit() == null)
        {
            yield return $"{rule.Value} can't be stored as a whole number of days, weeks or months.";
        }
    }

    private static IEnumerable<string> PlaylistIdProblems(PlaylistRule rule)
    {
        // a persistent id is 8 bytes, written as 16 hexadecimal digits
        if (rule.Value is not { Length: 16 } || !rule.Value.All(Uri.IsHexDigit))
        {
            yield return $"'{rule.Value}' is not a playlist's persistent id, which is 16 hexadecimal digits.";
        }
    }

    private static IEnumerable<string> DictionaryProblems(DictionaryRule rule)
    {
        // an unknown field is reported already
        if (Enum.IsDefined(rule.Field) && !Dictionaries.For(rule.Field).ContainsValue(rule.Value))
        {
            yield return $"'{rule.Value}' is not a value of {rule.Field}.";
        }
    }
}
