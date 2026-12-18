using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Text.Json.Serialization;
using AttunedWebApi.CodeGen;
using AttunedWebApi.Dtos.Conjunction;
using AttunedWebApi.Dtos.Limits;
using iTunesSmartParser.Data;
using Reinforced.Typings.Attributes;

namespace AttunedWebApi.Dtos.Playlists;

/// <summary>
/// A partial update to a playlist. Only properties that have a value are changed, and a property that is not provided
/// is left as it was.
/// Everything except the name is about smart playlists, and can't be used on one that isn't.
/// </summary>
[TypescriptDto]
public record PlaylistPatchDto : IValidatableObject
{
    public Option<string> Name { get; init; }

    public Option<LimitDto> Limit { get; init; }

    public Option<bool> LiveUpdating { get; init; }

    /// <summary>
    /// The rules of the playlist. If this is provided as null, the playlist stops matching on its rules. The rules that
    /// were saved are kept, so that matching can be turned back on later without losing them.
    /// </summary>
    public Option<ConjunctionDto?> Rules { get; init; }

    /// <summary>
    /// Anything sent that is not a patchable property, so it can be rejected rather than silently ignored
    /// </summary>
    [JsonExtensionData]
    [JsonInclude]
    [TsIgnore]
    internal Dictionary<string, JsonElement>? Unrecognised { get; init; }

    /// <summary>
    /// True if the patch would not change anything
    /// </summary>
    [TsIgnore]
    public bool IsEmpty => !(Name.HasValue || Limit.HasValue || LiveUpdating.HasValue || Rules.HasValue);
    
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        foreach (var name in Unrecognised?.Keys.ToList() ?? [])
        {
            yield return new ValidationResult($"\"{name}\" is not a property that can be patched.", [name]);
        }
    }
}