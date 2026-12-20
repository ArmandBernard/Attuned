import { getRouteApi, useNavigate, useParams } from "@tanstack/react-router";
import { useRouteQuery } from "@utils/useRouteQuery.ts";
import { PlaylistDto } from "@dtos";
import { PlaylistsView } from "@views/playlists/PlaylistsView.tsx";
import { FullScreenLoading } from "@components/FullScreenLoading.tsx";
import RouteLink from "@components/RouteLink.tsx";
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
const playlistRouteApi = getRouteApi("/playlists/$playlistId");

export function PlaylistRouteView() {
  const navigate = useNavigate();
  const { playlistId } = playlistRouteApi.useParams();
  const { album, albumArtist } = playlistRouteApi.useSearch();
  const trackParams = useParams({
    from: "/playlists/$playlistId/tracks/$trackId",
    shouldThrow: false,
  });
  const trackId = trackParams ? parseInt(trackParams.trackId) : undefined;

  const { data, isLoading } = useRouteQuery<PlaylistDto, { id: number }>({
    url: "playlist/{id}",
    parameters: {
      id: parseInt(playlistId),
    },
    refetchOnWindowFocus: false,
  });

  const goToPlaylist = (search: { album?: string; albumArtist?: string }) =>
    void navigate({
      to: "/playlists/$playlistId",
      params: { playlistId },
      search,
      resetScroll: false,
    });

  return (
    <main className="h-full min-w-0 flex-1">
      {playlistId && data && (
        <PlaylistsView
          title={data.Name}
          playlist={data}
          renderTrackLink={(track, className) => (
            <RouteLink
              className={className}
              to="/playlists/$playlistId/tracks/$trackId"
              params={{ playlistId, trackId: String(track.Id) }}
            >
              {track.Name}
            </RouteLink>
          )}
          renderAlbumLink={(track, className) => (
            // the album is in the search, and is shown over the playlist that it was opened from
            <RouteLink
              className={className}
              to="/playlists/$playlistId"
              params={{ playlistId }}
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
                  onClose={() => goToPlaylist({})}
                />
                <AlbumDetails
                  show={album !== undefined}
                  onClose={() => goToPlaylist({})}
                  album={album}
                  albumArtist={albumArtist}
                  tracks={
                    album === undefined
                      ? undefined
                      : getAlbumTracks(allTracks, album, albumArtist)
                  }
                  openedTrackId={trackId}
                  onCloseTrack={() => goToPlaylist({ album, albumArtist })}
                  // an edit can move the track to another album, so the album that is open follows it
                  onTrackSaved={(saved) => {
                    if (!isOnAlbum(saved, album, albumArtist)) {
                      void navigate({
                        to: "/playlists/$playlistId/tracks/$trackId",
                        params: { playlistId, trackId: String(saved.Id) },
                        search: albumSearchOf(saved),
                        resetScroll: false,
                      });
                    }
                  }}
                  renderTrackLink={(track) => (
                    <RouteLink
                      className="block"
                      to="/playlists/$playlistId/tracks/$trackId"
                      params={{ playlistId, trackId: String(track.Id) }}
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
      )}
      {!isLoading && !data && (
        <div className="flex-1 h-full flex items-center justify-center">
          Playlist not found
        </div>
      )}
      {isLoading && <FullScreenLoading />}
    </main>
  );
}
