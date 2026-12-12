using AttunedWebApi.Dtos.Rules;
using iTunesSmartParser.Data;

namespace AttunedWebApi.Dtos.Conjunction;

public static class ConjunctionConverter
{
    public static ConjunctionDto ToDto(this iTunesSmartParser.Data.Conjunction conjunction)
    {
        return new ConjunctionDto
        {
            Type = conjunction.Type.ToDto(),
            SubConjunctions = conjunction.SubConjunctions.Select(x => x.ToDto()),
            Rules = conjunction.Rules.Select(x => x.ToDto())
        };
    }

    public static iTunesSmartParser.Data.Conjunction ToConjunction(this ConjunctionDto dto)
    {
        return new iTunesSmartParser.Data.Conjunction(
            dto.Type.ToConjunctionType(),
            dto.SubConjunctions.Select(x => x.ToConjunction()).ToList(),
            dto.Rules.Select(x => x.ToRule()).ToList());
    }

    private static ConjunctionType ToConjunctionType(this ConjunctionTypeDto type) => type switch
    {
        ConjunctionTypeDto.And => ConjunctionType.And,
        ConjunctionTypeDto.Or => ConjunctionType.Or,
        _ => throw new ArgumentOutOfRangeException(nameof(type), type, null)
    };

    private static ConjunctionTypeDto ToDto(this ConjunctionType conjunctionType) => conjunctionType switch
    {
        ConjunctionType.And => ConjunctionTypeDto.And,
        ConjunctionType.Or => ConjunctionTypeDto.Or,
        _ => throw new ArgumentOutOfRangeException(nameof(conjunctionType), conjunctionType, null)
    };
}