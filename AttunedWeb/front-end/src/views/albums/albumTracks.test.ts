import { describe, expect, it } from "vitest";
import { TrackDto } from "@dtos";
import {
  albumKey,
  albumSearchOf,
  getAlbumTracks,
  groupByAlbum,
  isOnAlbum,
} from "@views/albums/albumTracks.ts";

const track = (Id: number, Album?: string, AlbumArtist?: string) =>
  ({ Id, Album, AlbumArtist }) as TrackDto;

const tracks = [
  track(1, "Abbey Road", "The Beatles"),
  track(2, "Abbey Road", "The Beatles"),
  track(3, "Abbey Road", "Someone Else"),
  track(4, "Singles"),
  track(5, "Singles", ""),
  track(6),
];

describe("getAlbumTracks", () => {
  it("is every track of the album, from whichever track it was found", () => {
    expect(
      getAlbumTracks(tracks, "Abbey Road", "The Beatles")?.map((x) => x.Id),
    ).toEqual([1, 2]);
  });

  it("is not the tracks of an album with the same name by another album artist", () => {
    expect(
      getAlbumTracks(tracks, "Abbey Road", "Someone Else")?.map((x) => x.Id),
    ).toEqual([3]);
  });

  it("treats no album artist as an empty one, as an address can't tell them apart", () => {
    expect(
      getAlbumTracks(tracks, "Singles", undefined)?.map((x) => x.Id),
    ).toEqual([4, 5]);
    expect(getAlbumTracks(tracks, "Singles", "")?.map((x) => x.Id)).toEqual([
      4, 5,
    ]);
  });

  it("returns an empty array for an album that doesn't exist", () => {
    expect(getAlbumTracks(tracks, "Nope", undefined)).toEqual([]);
  });
  it("returns undefined while there are no tracks", () => {
    expect(getAlbumTracks(undefined, "Abbey Road", undefined)).toBeUndefined();
  });
});

describe("groupByAlbum", () => {
  it("groups by the same key that the album is found by", () => {
    const grouped = groupByAlbum(tracks);

    expect(
      grouped[albumKey("Abbey Road", "The Beatles")]?.map((x) => x.Id),
    ).toEqual([1, 2]);
    expect(grouped[albumKey("Singles", undefined)]?.map((x) => x.Id)).toEqual([
      4, 5,
    ]);
  });
});

describe("isOnAlbum", () => {
  it("is whether the track is on the album that is named", () => {
    expect(
      isOnAlbum(
        track(1, "Abbey Road", "The Beatles"),
        "Abbey Road",
        "The Beatles",
      ),
    ).toBe(true);
    expect(
      isOnAlbum(
        track(1, "Abbey Road", "The Beatles"),
        "Let It Be",
        "The Beatles",
      ),
    ).toBe(false);
    expect(
      isOnAlbum(
        track(1, "Abbey Road", "The Beatles"),
        "Abbey Road",
        "Someone Else",
      ),
    ).toBe(false);
  });

  it("is not the album once the track has none", () => {
    expect(isOnAlbum(track(1), "Abbey Road", undefined)).toBe(false);
  });

  it("takes no album artist as an empty one", () => {
    expect(isOnAlbum(track(1, "Singles", ""), "Singles", undefined)).toBe(true);
  });
});

describe("albumSearchOf", () => {
  it("is the search that opens the album that the passed track is on", () => {
    expect(albumSearchOf(track(1, "Abbey Road", "The Beatles"))).toEqual({
      album: "Abbey Road",
      albumArtist: "The Beatles",
    });
  });

  it("leaves out an empty album artist", () => {
    expect(albumSearchOf(track(1, "Singles", ""))).toEqual({
      album: "Singles",
      albumArtist: undefined,
    });
  });

  it("returns an empty object for a track that is on no album", () => {
    expect(albumSearchOf(track(1))).toEqual({});
    expect(albumSearchOf(track(1, "", "The Beatles"))).toEqual({});
  });
});
