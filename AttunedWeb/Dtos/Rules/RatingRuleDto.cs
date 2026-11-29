using AttunedWebApi.CodeGen;
using AttunedWebApi.Dtos.Logic;
using Reinforced.Typings.Attributes;

namespace AttunedWebApi.Dtos.Rules;

[TypescriptDto]
public record RatingRuleDto : IRuleDto
{
    [TsProperty(Type = $"\"{nameof(RuleType.Rating)}\"")]
    public RuleType RuleType => RuleType.Rating;

    // The rating of a track, or of its album
    [TsProperty(Type = "\"Rating\" | \"AlbumRating\"")]
    public required string Field { get; init; }

    public required OperatorDto Operator { get; init; }
    public required SignDto Sign { get; init; }

    [TsProperty(Type = "Rating")] public required long ValueA { get; init; }
    

    [TsProperty(Type = "Rating | undefined")]
    public required long? ValueB { get; init; }
}