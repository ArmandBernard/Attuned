import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router";
import { TrackDto } from "@dtos";
import { routeTree } from "@root/routing/routeTree.tsx";

const track = (Id: number, Album: string) =>
  ({
    Id,
    Name: `Track ${Id}`,
    Album,
    AlbumArtist: "Band",
    Artist: "Band",
  }) as TrackDto;

const tracks = [track(11, "Other"), track(12, "First"), track(13, "First")];

const playlist = { Id: 5, Name: "Mix", IsSmart: false, Items: [11, 12, 13] };

// every address that the app asks for, by what it is for
const responses = (url: string): unknown => {
  const path = new URL(url).pathname;

  if (path === "/track") return tracks;
  if (path.startsWith("/track/"))
    return tracks.find((x) => `/track/${x.Id}` === path);
  if (path === "/playlist/5") return playlist;

  return [];
};

beforeAll(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: URL | string) => ({
      ok: true,
      json: async () => responses(url.toString()),
    })),
  );
  // jsdom doesn't implement the modal methods
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());

async function renderAt(href: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [href] }),
  });

  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

/** The dialogs about a track, which are the ones with the name of the track as their heading */
const trackDialogs = (name: string) =>
  screen.queryAllByRole("heading", { level: 1, name, hidden: true });

/** The heading of the dialog of an album */
const albumDialog = (name: string) =>
  screen.queryAllByRole("heading", { level: 1, name, hidden: true });

describe.each([
  [
    "a playlist",
    "/playlists/5/tracks/12",
    "/playlists/5/tracks/12?album=First&albumArtist=Band",
  ],
  ["all tracks", "/tracks/12", "/tracks/12?album=First&albumArtist=Band"],
])("a track that is open over %s", (_, withoutAlbum, withAlbum) => {
  it("is shown in a dialog by itself when no album is open", async () => {
    await renderAt(withoutAlbum);

    await waitFor(() => expect(trackDialogs("Track 12")).toHaveLength(1));
    expect(albumDialog("First")).toHaveLength(0);
  });

  it("is shown once, by the album, when an album is open, and not as well by the list", async () => {
    await renderAt(withAlbum);

    await waitFor(() => expect(albumDialog("First")).toHaveLength(1));
    await waitFor(() => expect(trackDialogs("Track 12")).toHaveLength(1));
  });

  it("has an album open over it by itself, with no track dialog, when no track is open", async () => {
    await renderAt(
      withAlbum.replace(/\/tracks\/12/, "").replace(/^\/\?/, "/?"),
    );

    await waitFor(() => expect(albumDialog("First")).toHaveLength(1));
    expect(trackDialogs("Track 12")).toHaveLength(0);
  });
});
