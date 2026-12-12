using AttunedWebApi.Dtos.Conjunction;
using AttunedWebApi.Dtos.Limits;
using iTunesSmartParser.Data;

namespace AttunedWebApi.Dtos.Playlists;

public static class PlaylistPatchConverter
{
    public static PlaylistPatch ToPatch(this PlaylistPatchDto patchDto) =>
        new()
        {
            Name = patchDto.Name,
            Limit = patchDto.Limit.Select(limit => limit.ToLimit()),
            LiveUpdating = patchDto.LiveUpdating,
            Rules = patchDto.Rules.Select(rules => rules?.ToConjunction())
        };
}
