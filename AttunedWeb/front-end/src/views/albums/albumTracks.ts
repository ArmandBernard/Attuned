import { TrackDto } from "@dtos";

/** What an album is identified by. Nothing is the same as an empty name, as it's left out of an address */
export const albumKey = (
  album: string | undefined,
  albumArtist: string | undefined,
): string => JSON.stringify([album ?? "", albumArtist ?? ""]);

/** The tracks of each album, by albumKey, in the order that the tracks are in */
export const groupByAlbum = (tracks: TrackDto[]) =>
  Object.groupBy(tracks, (track) => albumKey(track.Album, track.AlbumArtist));

/** The tracks that are on the album, whichever of them the album was found from */
export const getAlbumTracks = (
  tracks: TrackDto[] | undefined,
  album: string,
  albumArtist: string | undefined,
): TrackDto[] | undefined =>
  tracks?.filter(
    (track) =>
      albumKey(track.Album, track.AlbumArtist) === albumKey(album, albumArtist),
  );

/** Whether the track is on the album, which an edit to the track can change */
export const isOnAlbum = (
  track: TrackDto,
  album: string | undefined,
  albumArtist: string | undefined,
): boolean =>
  albumKey(track.Album, track.AlbumArtist) === albumKey(album, albumArtist);

/**
 * The search that opens the album that a track is on. A track on no album has none to open, so it's left out, and an
 * empty album artist is left out as an address can't tell it from none.
 */
export const albumSearchOf = (
  track: TrackDto,
): { album?: string; albumArtist?: string } =>
  track.Album
    ? { album: track.Album, albumArtist: track.AlbumArtist || undefined }
    : {};
