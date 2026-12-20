/**
 * The album that is open, for any route that can show one over what it is already showing.
 *
 * An album has no id, so it is identified by its name and album artist. They are in the search params rather than the
 * path, as a path param can't be left out when a value is missing, and as a track's id would change which album the
 * address means if that track was edited to be on another album. It also leaves $trackId free to be the track that is
 * open inside the album.
 */
export interface AlbumSearch {
  album?: string;
  albumArtist?: string;
}

/**
 * The router reads a search param that looks like a number as one, so an address typed by hand with an album that is
 * called "1984" has a number. Links that the router makes quote it, but both are the name of the album.
 */
const asText = (value: unknown): string | undefined =>
  typeof value === "string"
    ? value
    : typeof value === "number"
      ? String(value)
      : undefined;

export function validateAlbumSearch(
  search: Record<string, unknown>,
): AlbumSearch {
  return {
    album: asText(search.album),
    albumArtist: asText(search.albumArtist),
  };
}
