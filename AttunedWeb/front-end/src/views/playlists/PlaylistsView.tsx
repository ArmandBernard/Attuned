import { useRouteQuery } from "@utils/useRouteQuery.ts";
import {
  PlaylistDetailsDto,
  PlaylistDto,
  PlaylistPatchDto,
  TrackDto,
} from "@dtos";
import { FunctionComponent, ReactNode, useMemo, useState } from "react";
import { getDurationString } from "@utils/stringFormatters/getDurationString.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";
import { PlaylistDetails } from "@views/playlists/PlaylistDetails.tsx";
import { TracksGrid, TracksGridProps } from "@views/tracks/TracksGrid";
import LinkButton from "@components/LinkButton.tsx";
import { useRouteMutation } from "@utils/useRouteMutation.ts";
import { useQueryClient } from "@tanstack/react-query";
import { TextField } from "@components/fields/TextField.tsx";
import Button from "@components/Button.tsx";
import EditIcon from "@components/icons/EditIcon.tsx";
import IconButton from "@components/IconButton.tsx";
import { EditingContext } from "@utils/EditingContext.ts";
import { ErrorAlert } from "@components/ErrorAlert.tsx";

interface SortOrder {
  field: keyof TrackDto;
  direction: "ascending" | "descending";
}

export const PlaylistsView: FunctionComponent<{
  title: string;
  playlist: PlaylistDto | undefined;
  /** The link to open a track, and the link to open its album, which are for the route that this is on to say */
  renderTrackLink: TracksGridProps["renderTrackLink"];
  renderAlbumLink: TracksGridProps["renderAlbumLink"];
  /**
   * Dialogs for the route that this is on to show over the tracks, such as the one of the track that is open. They are
   * given the tracks in the order that they are shown, and every track, and not only those of this playlist, as a dialog
   * can be about something that is not in it, such as the rest of an album.
   */
  renderDialogs: (tracks: {
    visibleTracks: TrackDto[] | undefined;
    allTracks: TrackDto[] | undefined;
  }) => ReactNode;
}> = ({ playlist, title, renderTrackLink, renderAlbumLink, renderDialogs }) => {
  const [showPlaylistDetails, setShowPlaylistDetails] =
    useState<boolean>(false);
  const [sortOrder, setSortOrder] = useState<SortOrder | undefined>();

  const { data: playlistDetails, isFetching: isFetchingPlaylistDetails } =
    useRouteQuery<PlaylistDetailsDto, { id: number }>({
      url: "playlist/{id}",
      enabled: playlist !== undefined,
      parameters: {
        id: playlist?.Id as number,
      },
    });

  const { data: tracks, isFetching: isFetchingTracks } = useRouteQuery<
    TrackDto[]
  >({
    url: "track",
  });

  const isFetching = isFetchingPlaylistDetails || isFetchingTracks;

  const itemSet = useMemo(
    () => new Set(playlistDetails?.Items),
    [playlistDetails?.Items],
  );

  let filtered: TrackDto[] | undefined;

  if (playlist === undefined) {
    filtered = tracks;
  } else {
    filtered = tracks?.filter((x) => itemSet.has(x.Id));
  }

  const sorted = useMemo(
    () =>
      sortOrder
        ? filtered?.toSorted((a, b) => sortComparer(a, b, sortOrder))
        : filtered,
    [filtered, sortOrder],
  );

  return (
    <div className="p-4 h-full flex flex-col gap-2">
      {playlistDetails && (
        <PlaylistDetails
          playlist={playlistDetails}
          show={showPlaylistDetails}
          onClose={() => setShowPlaylistDetails(false)}
        />
      )}
      <div>
        <NameEditor currentName={title} id={playlist?.Id} />{" "}
        {isFetching && <span aria-hidden>Loading...</span>}
      </div>
      {filtered && (
        <div className="flex gap-4">
          <span>
            {filtered.length} tracks •{" "}
            {getDurationString(
              filtered
                .map((x) => x.TotalTime)
                .reduce((agg, curr) => agg + (curr ?? 0), 0) as TimeSpan,
            )}
          </span>
          {playlist?.IsSmart && (
            <LinkButton
              className="inline-block"
              onClick={() => setShowPlaylistDetails(true)}
            >
              View rules
            </LinkButton>
          )}
        </div>
      )}
      <div className="flex-1 min-h-0" aria-busy={isFetching} aria-live="polite">
        <TracksGrid
          tracks={sorted}
          sortOrder={sortOrder}
          setSortOrder={(field) => setSortOrder(field)}
          renderTrackLink={renderTrackLink}
          renderAlbumLink={renderAlbumLink}
        />
      </div>
      {renderDialogs({ visibleTracks: sorted, allTracks: tracks })}
    </div>
  );
};

function NameEditor({
  id,
  currentName,
}: {
  id: number | undefined;
  currentName: string | undefined;
}) {
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState<string>(currentName ?? "");

  const queryClient = useQueryClient();

  const {
    mutateAsync: patchPlaylist,
    isPending: patchPlaylistIsPending,
    error: patchPlaylistError,
    reset: resetPatch,
  } = useRouteMutation<PlaylistDetailsDto, { id: number }, PlaylistPatchDto>({
    url: "playlist/{id}",
    method: "PATCH",
  });

  async function handleSave() {
    if (id !== undefined) {
      await patchPlaylist({
        body: { Name: newName },
        parameters: {
          id: id,
        },
      });
    }
    setEditing(false);
    await queryClient.invalidateQueries({ queryKey: ["playlist/{id}"] });
    await queryClient.invalidateQueries({ queryKey: ["playlist"] });
  }

  function handleCancel() {
    setEditing(false);
    resetPatch();
    setNewName(currentName ?? "");
  }

  return editing ? (
    <div className="inline-flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <EditingContext value={[true, () => {}]}>
          <TextField
            className="text-2xl h-auto field-sizing-content"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Button
            variant="secondary"
            disabled={patchPlaylistIsPending}
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={patchPlaylistIsPending}
            onClick={handleSave}
          >
            Save
          </Button>
        </EditingContext>
      </div>
      <ErrorAlert error={patchPlaylistError} />
    </div>
  ) : (
    <div className="inline-flex items-center gap-2">
      <h1 className="text-2xl inline-block">{currentName}</h1>
      {id !== undefined && (
        <IconButton
          aria-label="Edit"
          title="Edit"
          onClick={() => setEditing(true)}
        >
          <EditIcon />
        </IconButton>
      )}
    </div>
  );
}

const sortComparer = (
  trackA: TrackDto,
  trackB: TrackDto,
  order: SortOrder,
): number => {
  let swap: number;

  const propertyA = trackA[order.field];

  const propertyB = trackB[order.field];

  if (propertyA === undefined && propertyB === undefined) {
    swap = 0;
  } else if (propertyA === undefined) {
    swap = -1;
  } else if (propertyB === undefined) {
    swap = 1;
  } else if (typeof propertyA === "string" && typeof propertyB === "string") {
    swap = propertyA.localeCompare(propertyB);
  } else {
    swap = propertyA > propertyB ? 1 : propertyA < propertyB ? -1 : 0;
  }

  return order.direction === "ascending" ? swap : -1 * swap;
};
