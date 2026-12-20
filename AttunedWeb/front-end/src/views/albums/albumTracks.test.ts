import { describe, expect, it } from "vitest";
import { TrackDto } from "@dtos";
import {
  albumKey,
  getAlbumTracks,
  groupByAlbum,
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

  it("is nothing for an album that there isn't, and undefined while there are no tracks", () => {
    expect(getAlbumTracks(tracks, "Nope", undefined)).toEqual([]);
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
