import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TrackDto } from "@dtos";
import { AlbumDetails } from "@views/albums/AlbumDetails.tsx";

// the dialog opens on the router and the track on a query, neither of which this is about
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useNavigate: () => vi.fn(),
}));

// React only warns once about the keys of a component, so this is watched for every test and not only the one that is
// about it, or a test that came first would use the warning up
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const keyWarnings = () =>
  error.mock.calls.filter((call: unknown[]) =>
    call.join(" ").includes('unique "key"'),
  );

// jsdom doesn't implement the modal methods
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

const track = (
  Id: number,
  DiscNumber: number | undefined,
  TrackNumber: number,
) =>
  ({
    Id,
    Name: `Track ${Id}`,
    DiscNumber,
    TrackNumber,
    Artist: "A",
  }) as TrackDto;

function renderAlbum(tracks: TrackDto[]) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AlbumDetails
        show
        onClose={() => {}}
        album="Album"
        albumArtist="A"
        tracks={tracks}
        openedTrackId={undefined}
        renderTrackLink={(t) => <a href={`#${t.Id}`}>{t.Name}</a>}
      />
    </QueryClientProvider>,
  );
}

describe("AlbumDetails", () => {
  it("lists the tracks by disc, each with the link that it is given, and a key for each", () => {
    renderAlbum([
      track(1, 1, 1),
      track(2, 1, 2),
      track(3, 2, 1),
      track(4, undefined, 1),
    ]);

    expect(screen.getByText("Disc 1")).toBeTruthy();
    expect(screen.getByText("Disc 2")).toBeTruthy();
    expect(
      screen.getAllByRole("link", { hidden: true }).map((a) => a.textContent),
    ).toEqual(["Track 1", "Track 2", "Track 3", "Track 4"]);
    expect(keyWarnings()).toEqual([]);
  });
});
