using AttunedWebApi.CodeGen;

namespace AttunedWebApi.Dtos.Limits;

[TypescriptDto]
public record LimitDto
{
    public required bool IsLimited { get; init; }
    public bool OnlyChecked { get; init; }
    public SortFieldDto SortField { get; init; }
    public SortDirection SortDirection { get; init; }
    public LimitUnitsDto Units { get; init; }
    public int Amount { get; init; }
}