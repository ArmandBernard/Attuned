using AttunedWebApi.Dtos.Fields;
using AttunedWebApi.Dtos.Logic;
using iTunesSmartParser.Data.Rules;
using iTunesSmartParser.Fields;

namespace AttunedWebApi.Dtos.Rules;

public static class RuleConverters
{
    public const string TYPE_SCRIPT_UNION_TYPE =
        "BooleanRuleDto | DateRuleDto | DictionaryRuleDto | IntRuleDto | RatingRuleDto | PlaylistRuleDto | StringRuleDto | TimeSpanRuleDto";

    public static IRule ToRule(this IRuleDto iRuleDto)
    {
        var @operator = iRuleDto.Operator.ToOperator();
        var sign = iRuleDto.Sign.ToSign(iRuleDto is StringRuleDto);

        return iRuleDto switch
        {
            BooleanRuleDto rule => new BooleanRule(rule.Field.ToField(), @operator, sign),
            DateRuleDto rule => new DateRule(rule.Field.ToField(), @operator, sign, rule.ValueA, rule.ValueB),
            DictionaryRuleDto rule => new DictionaryRule(rule.Field.ToField(), @operator, sign, rule.ValueA),
            IntRuleDto rule => new IntRule(rule.Field.ToField(), @operator, sign, rule.ValueA, rule.ValueB),
            RatingRuleDto rule => new IntRule(Enum.Parse<IntFields>(rule.Field), @operator, sign, rule.ValueA,
                rule.ValueB),
            PlaylistRuleDto rule => new PlaylistRule(rule.FieldDto.ToField(), @operator, sign, rule.ValueA),
            StringRuleDto rule => new StringRule(rule.Field.ToField(), @operator, sign, rule.ValueA),
            TimeSpanRuleDto rule => new TimeSpanRule(rule.Field.ToField(), @operator, sign, rule.ValueA),
            _ => throw new ArgumentOutOfRangeException(nameof(iRuleDto))
        };
    }

    public static IRuleDto ToDto(this IRule iRule)
    {
        return iRule switch
        {
            BooleanRule rule => new BooleanRuleDto(rule.Field.ToDto(), rule.Operator.ToDto(),
                rule.Sign.ToDto()),
            DateRule rule => new DateRuleDto(rule.Field.ToDto(), rule.Operator.ToDto(),
                rule.Sign.ToDto(), rule.ValueA, rule.ValueB),
            DictionaryRule rule => new DictionaryRuleDto(rule.Field.ToDto(),
                rule.Operator.ToDto(), rule.Sign.ToDto(), rule.Value),
            IntRule rule => RatingScale.Applies(rule.Field)
                ? new RatingRuleDto
                {
                    Field = rule.Field.ToDto().ToString(),
                    Operator = rule.Operator.ToDto(),
                    Sign = rule.Sign.ToDto(),
                    ValueA = rule.ValueA,
                    ValueB = rule.ValueB
                }
                : new IntRuleDto(rule.Field.ToDto(), rule.Operator.ToDto(),
                    rule.Sign.ToDto(), rule.ValueA, rule.ValueB),
            PlaylistRule rule => new PlaylistRuleDto(PlaylistFieldsDto.PlaylistPersistentID, rule.Operator.ToDto(),
                rule.Sign.ToDto(), rule.Value),
            StringRule rule => new StringRuleDto(rule.Field.ToDto(),
                rule.Operator.ToDto(), rule.Sign.ToDto(), rule.Value),
            TimeSpanRule rule => new TimeSpanRuleDto(rule.Field.ToDto(),
                rule.Operator.ToDto(), rule.Sign.ToDto(), rule.Value),
            _ => throw new ArgumentOutOfRangeException(nameof(iRule))
        };
    }
}