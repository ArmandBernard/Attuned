import { getRouteApi, useNavigate, useParams } from "@tanstack/react-router";
import RouteLink from "@components/RouteLink.tsx";
import { PlaylistsView } from "@views/playlists/PlaylistsView.tsx";
import { AlbumDetails } from "@views/albums/AlbumDetails.tsx";
import {
  albumSearchOf,
  getAlbumTracks,
  isOnAlbum,
} from "@views/albums/albumTracks.ts";
import { TrackDetails } from "@views/track-details/TrackDetails.tsx";
import { getTrackWithNeighbours } from "@views/tracks/trackNeighbours.ts";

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
  const trackId = trackParams ? parseInt(trackParams.trackId) : undefined;

  const goToTracks = (search: { album?: string; albumArtist?: string }) =>
    void navigate({ to: "/", search, resetScroll: false });

  return (
    <main className="h-full min-w-0 flex-1">
      <PlaylistsView
        title="All tracks"
        playlist={undefined}
        renderTrackLink={(track, className) => (
          <RouteLink
            className={className}
            to="/tracks/$trackId"
            params={{ trackId: String(track.Id) }}
          >
            {track.Name}
          </RouteLink>
        )}
        renderAlbumLink={(track, className) => (
          // the album is in the search, and is shown over the tracks that it was opened from
          <RouteLink
            className={className}
            to="/"
            search={albumSearchOf(track)}
            resetScroll={false}
          >
            {track.Album}
          </RouteLink>
        )}
        renderDialogs={({ visibleTracks, allTracks }) => {
          // a track that is open while an album is, is shown by the album, and not as well as it by the list
          const { current, previous, next } = getTrackWithNeighbours(
            visibleTracks,
            album === undefined ? trackId : undefined,
          );

          return (
            <>
              <TrackDetails
                track={current}
                previousTrack={previous}
                nextTrack={next}
                onClose={() => goToTracks({})}
              />
              <AlbumDetails
                show={album !== undefined}
                onClose={() => goToTracks({})}
                album={album}
                albumArtist={albumArtist}
                tracks={
                  album === undefined
                    ? undefined
                    : getAlbumTracks(allTracks, album, albumArtist)
                }
                openedTrackId={trackId}
                onCloseTrack={() => goToTracks({ album, albumArtist })}
                // an edit can move the track to another album, so the album that is open follows it
                onTrackSaved={(saved) => {
                  if (!isOnAlbum(saved, album, albumArtist)) {
                    void navigate({
                      to: "/tracks/$trackId",
                      params: { trackId: String(saved.Id) },
                      search: albumSearchOf(saved),
                      resetScroll: false,
                    });
                  }
                }}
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
            </>
          );
        }}
      />
    </main>
  );
}
