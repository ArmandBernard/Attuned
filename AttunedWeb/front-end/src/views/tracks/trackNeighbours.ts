import { TrackDto } from "@dtos";

export function getTrackWithNeighbours(
  tracks: TrackDto[] | undefined,
  trackId: number | undefined,
): {
  current: TrackDto | undefined;
  previous: TrackDto | undefined;
  next: TrackDto | undefined;
} {
  const index =
    trackId === undefined
      ? -1
      : (tracks?.findIndex((x) => x.Id === trackId) ?? -1);

  if (!tracks || index < 0) {
    return { current: undefined, previous: undefined, next: undefined };
  }

  return {
    current: tracks[index],
    previous: tracks[index - 1],
    next: tracks[index + 1],
  };
}
