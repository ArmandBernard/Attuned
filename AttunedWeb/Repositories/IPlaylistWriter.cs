using AttunedWebApi.Dtos.Playlists;
using iTunesSmartParser.Data;

namespace AttunedWebApi.Repositories;

public interface IPlaylistWriter
{
    /// <summary>
    /// Apply a patch to a playlist in the library
    /// </summary>
    /// <returns>The updated playlist, or null if there is no playlist with that id</returns>
    /// <exception cref="InvalidOperationException">The patch changes smart playlist information, but the playlist is not smart</exception>
    /// <exception cref="ArgumentException">The patch has rules or a limit that can't be stored in a smart playlist</exception>
    Task<PlaylistDetailsDto?> Patch(int id, PlaylistPatch patch, CancellationToken token);
}
