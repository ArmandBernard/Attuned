import { getRouteApi, useNavigate, useParams } from "@tanstack/react-router";
import RouteLink from "@components/RouteLink.tsx";
import { PlaylistsView } from "@views/playlists/PlaylistsView.tsx";
import { AlbumDetails } from "@views/albums/AlbumDetails.tsx";
import { getAlbumTracks } from "@views/albums/albumTracks.ts";

// getRouteApi avoids importing the route (which would be circular, as the
// route lazily imports this file).
const allTracksRouteApi = getRouteApi("/allTracks");

export function AllTracksRouteView() {
  const navigate = useNavigate();
  const { album, albumArtist } = allTracksRouteApi.useSearch();
  const trackParams = useParams({
    from: "/allTracks/tracks/$trackId",
    shouldThrow: false,
  });

  const goToTracks = (search: { album?: string; albumArtist?: string }) =>
    void navigate({ to: "/", search, resetScroll: false });

  return (
    <main className="h-full min-w-0 flex-1">
      <PlaylistsView
        title="All tracks"
        playlist={undefined}
        // a track that is open while an album is, is shown by the album
        trackDetailsHidden={album !== undefined}
        renderDialogs={(tracks) => (
          <AlbumDetails
            show={album !== undefined}
            onClose={() => goToTracks({})}
            album={album}
            albumArtist={albumArtist}
            tracks={
              album === undefined
                ? undefined
                : getAlbumTracks(tracks, album, albumArtist)
            }
            openedTrackId={
              trackParams ? parseInt(trackParams.trackId) : undefined
            }
            onCloseTrack={() => goToTracks({ album, albumArtist })}
            renderTrackLink={(track) => (
              <RouteLink
                className="block"
                to="/tracks/$trackId"
                params={{ trackId: String(track.Id) }}
                search={{ album, albumArtist }}
                resetScroll={false}
              >
                {track.Name}
              </RouteLink>
            )}
          />
        )}
      />
    </main>
  );
}
