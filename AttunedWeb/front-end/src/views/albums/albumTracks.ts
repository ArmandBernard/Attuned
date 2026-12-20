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
