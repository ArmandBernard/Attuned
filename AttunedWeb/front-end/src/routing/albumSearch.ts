/**
 * The album that is open, for any route that can show one over what it is already showing.
 * An album has no id, so it is identified by its name and album artist.
 */
export interface AlbumSearch {
  album?: string;
  albumArtist?: string;
}

/**
 * Handle handwritten segments with a number album name e.g. "1" by the Beatles.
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
