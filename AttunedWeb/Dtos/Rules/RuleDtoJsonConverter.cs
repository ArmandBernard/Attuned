using System.Text.Json;
using System.Text.Json.Serialization;

namespace AttunedWebApi.Dtos.Rules;

/// <summary>
/// Reads each rule as the type of rule that its RuleType says it is. Rules are written as the type they are, but
/// without being told which type to read there is nothing to pick one from.
/// </summary>
public class RuleDtoJsonConverter : JsonConverter<IRuleDto>
{
    public override IRuleDto Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        using var document = JsonDocument.ParseValue(ref reader);
        var root = document.RootElement;

        if (root.ValueKind != JsonValueKind.Object)
        {
            throw new JsonException("A rule must be an object.");
        }

        if (!root.TryGetProperty(nameof(IRuleDto.RuleType), out var ruleTypeElement) ||
            ruleTypeElement.ValueKind != JsonValueKind.String ||
            !Enum.TryParse<RuleType>(ruleTypeElement.GetString(), out var ruleType) ||
            !Enum.IsDefined(ruleType))
        {
            throw new JsonException($"A rule needs a {nameof(IRuleDto.RuleType)} that is one of: " +
                                    string.Join(", ", Enum.GetNames<RuleType>()));
        }

        return (IRuleDto) root.Deserialize(ToType(ruleType), options)!;
    }

    public override void Write(Utf8JsonWriter writer, IRuleDto value, JsonSerializerOptions options) =>
        // as the type that it is, as only that has the value and field properties
        JsonSerializer.Serialize(writer, value, value.GetType(), options);

    private static Type ToType(RuleType ruleType) => ruleType switch
    {
        RuleType.Boolean => typeof(BooleanRuleDto),
        RuleType.Date => typeof(DateRuleDto),
        RuleType.Dictionary => typeof(DictionaryRuleDto),
        RuleType.Int => typeof(IntRuleDto),
        RuleType.Playlist => typeof(PlaylistRuleDto),
        RuleType.String => typeof(StringRuleDto),
        RuleType.TimeSpan => typeof(TimeSpanRuleDto),
        RuleType.Rating => typeof(RatingRuleDto),
        _ => throw new ArgumentOutOfRangeException(nameof(ruleType), ruleType, null)
    };
}
