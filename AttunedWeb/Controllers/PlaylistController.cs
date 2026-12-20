using AttunedWebApi.Dtos.Playlists;
using AttunedWebApi.Filters;
using AttunedWebApi.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace AttunedWebApi.Controllers;

[ApiController]
[Route("[controller]")]
public class PlaylistController(IRepository<PlaylistDto, PlaylistDetailsDto> playlistRepository, IPlaylistWriter playlistWriter) : ControllerBase
{
    [HttpGet]
    [Route("")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<PlaylistDto>))]
    public async Task<IActionResult> Get(CancellationToken token)
    {
        return Ok(await playlistRepository.Get(token));
    }

    [HttpGet]
    [Route("{id:int}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(PlaylistDetailsDto))]
    public async Task<IActionResult> Get(int id, CancellationToken token)
    {
        var playlist = await playlistRepository.GetDetailsById(id, token);

        return playlist != null ? Ok(playlist) : NotFound();
    }
    
    [HttpPatch]
    [Route("{id:int}")]
    [RequireWritable]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(PlaylistDetailsDto))]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Patch(int id, PlaylistPatchDto patchDto, CancellationToken token)
    {
        if (patchDto.IsEmpty)
        {
            // nothing to change, so there is no need to write anything. Just say how the playlist is.
            var existing = await playlistRepository.GetDetailsById(id, token);

            return existing == null ? NotFound() : Ok(existing);
        }

        try
        {
            var playlist = await playlistWriter.Patch(id, patchDto.ToPatch(), token);

            return playlist == null ? NotFound() : Ok(playlist);
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException)
        {
            // the patch can't be applied to this playlist, and nothing was changed
            return BadRequest(new ProblemDetails { Title = "The patch can't be applied", Detail = e.Message });
        }
    }
}