import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "@root/routing/routeTree.tsx";
import { validateAlbumSearch } from "@root/routing/albumSearch.ts";

async function load(href: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [href] }),
  });

  await router.load();

  return router;
}

/** The last route that matched, which is the one that the address is for */
const leaf = (router: Awaited<ReturnType<typeof load>>) =>
  router.state.matches.at(-1)!;

describe("an album open over a list of tracks", () => {
  it("is in the search of a playlist", async () => {
    const router = await load(
      "/playlists/5?album=Abbey%20Road&albumArtist=The%20Beatles",
    );

    expect(leaf(router).routeId).toBe("/playlists/$playlistId");
    expect(leaf(router).params).toEqual({ playlistId: "5" });
    expect(leaf(router).search).toEqual({
      album: "Abbey Road",
      albumArtist: "The Beatles",
    });
  });

  it("is kept when a track of the album is open over a playlist", async () => {
    const router = await load("/playlists/5/tracks/12?album=Abbey%20Road");

    expect(leaf(router).routeId).toBe("/playlists/$playlistId/tracks/$trackId");
    expect(leaf(router).params).toEqual({ playlistId: "5", trackId: "12" });
    expect(leaf(router).search).toMatchObject({ album: "Abbey Road" });
  });

  it("is in the search of all tracks", async () => {
    const router = await load("/?album=Abbey%20Road");

    expect(leaf(router).routeId).toBe("/allTracks/");
    expect(leaf(router).search).toMatchObject({ album: "Abbey Road" });
  });

  it("is kept when a track of the album is open over all tracks", async () => {
    const router = await load(
      "/tracks/12?album=Abbey%20Road&albumArtist=The%20Beatles",
    );

    expect(leaf(router).routeId).toBe("/allTracks/tracks/$trackId");
    expect(leaf(router).params).toEqual({ trackId: "12" });
    expect(leaf(router).search).toEqual({
      album: "Abbey Road",
      albumArtist: "The Beatles",
    });
  });

  it("is not open without an album in the search, and a track is not mistaken for one", async () => {
    const router = await load("/playlists/5/tracks/12");

    expect(leaf(router).routeId).toBe("/playlists/$playlistId/tracks/$trackId");
    expect(leaf(router).search).toEqual({
      album: undefined,
      albumArtist: undefined,
    });
  });

  it("can be an album with no album artist", async () => {
    const router = await load("/?album=Singles");

    expect(leaf(router).search).toEqual({
      album: "Singles",
      albumArtist: undefined,
    });
  });

  it("is still the albums page that has the albums, with its tracks under it", async () => {
    const router = await load("/albums/12?album=Abbey%20Road");

    expect(leaf(router).routeId).toBe("/albums/$trackId");
    expect(leaf(router).search).toMatchObject({ album: "Abbey Road" });
  });

  // 1984, 21 and 1989 are albums, and the router reads those as numbers when they are typed into an address
  it.each(["1984", "21", "1989"])(
    "can be an album that is called %s",
    async (name) => {
      const typed = await load(`/?album=${name}`);
      expect(leaf(typed).search).toMatchObject({ album: name });

      // as a link that the router makes, which quotes it
      const router = await load("/");
      const href = router.buildLocation({
        to: "/",
        search: { album: name },
      }).href;
      const followed = await load(href);

      expect(leaf(followed).search).toMatchObject({ album: name });
    },
  );

  it("builds links to the album over each list, and to a track in it", async () => {
    const router = await load("/");
    const search = { album: "Abbey Road", albumArtist: "The Beatles" };

    const hrefs = [
      router.buildLocation({
        to: "/playlists/$playlistId",
        params: { playlistId: "5" },
        search,
      }).href,
      router.buildLocation({
        to: "/playlists/$playlistId/tracks/$trackId",
        params: { playlistId: "5", trackId: "12" },
        search,
      }).href,
      router.buildLocation({ to: "/", search }).href,
      router.buildLocation({
        to: "/tracks/$trackId",
        params: { trackId: "12" },
        search,
      }).href,
    ];

    expect(hrefs).toEqual([
      "/playlists/5?album=Abbey+Road&albumArtist=The+Beatles",
      "/playlists/5/tracks/12?album=Abbey+Road&albumArtist=The+Beatles",
      "/?album=Abbey+Road&albumArtist=The+Beatles",
      "/tracks/12?album=Abbey+Road&albumArtist=The+Beatles",
    ]);
  });
});

describe("validateAlbumSearch", () => {
  it("leaves out anything that is not a name", () => {
    expect(
      validateAlbumSearch({ album: { x: 1 }, albumArtist: ["a"] }),
    ).toEqual({
      album: undefined,
      albumArtist: undefined,
    });
  });
});

describe("a track under a playlist at its old address", () => {
  it("goes to where it is now, and keeps the album that is open", async () => {
    const router = await load(
      "/playlists/5/12?album=Abbey%20Road&albumArtist=The%20Beatles",
    );

    expect(router.state.location.pathname).toBe("/playlists/5/tracks/12");
    expect(leaf(router).routeId).toBe("/playlists/$playlistId/tracks/$trackId");
    expect(leaf(router).params).toEqual({ playlistId: "5", trackId: "12" });
    expect(leaf(router).search).toEqual({
      album: "Abbey Road",
      albumArtist: "The Beatles",
    });
  });

  it("replaces the old address in the history, so back doesn't go to it again", async () => {
    const router = await load("/playlists/5/12");

    expect(router.history.location.pathname).toBe("/playlists/5/tracks/12");
    expect(router.history.length).toBe(1);
  });

  it("is not a track when it is not an id", async () => {
    const router = await load("/playlists/5/albums");

    expect(router.state.location.pathname).toBe("/playlists/5/albums");
    expect(router.state.matches.some((m) => m.status === "notFound")).toBe(
      true,
    );
  });
});
