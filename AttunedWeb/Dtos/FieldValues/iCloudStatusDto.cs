using AttunedWebApi.CodeGen;

namespace AttunedWebApi.Dtos.FieldValues;

[TypescriptEnum]
public enum iCloudStatusDto
{
    Purchased,
    Matched,
    Uploaded,
    Ineligible,
    LocalOnly,
    Duplicate,
}