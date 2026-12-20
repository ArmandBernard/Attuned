import { describe, expect, it } from "vitest";
import { TrackDto } from "@dtos";
import { getTrackWithNeighbours } from "@views/tracks/trackNeighbours.ts";

const tracks = [1, 2, 3].map((Id) => ({ Id }) as TrackDto);

describe("getTrackWithNeighbours", () => {
  it("is the track and the ones either side of it", () => {
    const { current, previous, next } = getTrackWithNeighbours(tracks, 2);

    expect([previous?.Id, current?.Id, next?.Id]).toEqual([1, 2, 3]);
  });

  it("has no previous track at the start of the list", () => {
    const { current, previous, next } = getTrackWithNeighbours(tracks, 1);

    expect([previous?.Id, current?.Id, next?.Id]).toEqual([undefined, 1, 2]);
  });

  it("has no next track at the end of the list", () => {
    const { current, previous, next } = getTrackWithNeighbours(tracks, 3);

    expect([previous?.Id, current?.Id, next?.Id]).toEqual([2, 3, undefined]);
  });

  it("is a track on its own in a list of one", () => {
    const { current, previous, next } = getTrackWithNeighbours([tracks[0]], 1);

    expect([previous, current?.Id, next]).toEqual([undefined, 1, undefined]);
  });

  it("is nothing for a track that is not in the list, or no track, or no list", () => {
    const nothing = {
      current: undefined,
      previous: undefined,
      next: undefined,
    };

    expect(getTrackWithNeighbours(tracks, 9)).toEqual(nothing);
    expect(getTrackWithNeighbours(tracks, undefined)).toEqual(nothing);
    expect(getTrackWithNeighbours(undefined, 1)).toEqual(nothing);
  });

  it("follows the order of the list that it is given, not the ids", () => {
    const reversed = tracks.toReversed();

    const { previous, next } = getTrackWithNeighbours(reversed, 2);

    expect([previous?.Id, next?.Id]).toEqual([3, 1]);
  });
});
