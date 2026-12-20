import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TrackDto } from "@dtos";
import { EditingContext } from "@utils/EditingContext.ts";
import { setReadonlyMode } from "@utils/useIsReadonlyMode.ts";
import { TrackDetailsContents } from "@views/track-details/TrackDetailsContents.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

beforeEach(() => setReadonlyMode(false));

const track = { Id: 7, Name: "Come Together", Album: "Abbey Road" } as TrackDto;

function renderContents(onSaved: (track: TrackDto) => void) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <EditingContext.Provider value={[true, () => {}]}>
        <TrackDetailsContents track={track} onSaved={onSaved} />
      </EditingContext.Provider>
    </QueryClientProvider>,
  );
}

describe("TrackDetailsContents", () => {
  it("tells what the track is once an edit to it has been saved", async () => {
    const saved = { ...track, Album: "Let It Be" } as TrackDto;
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => saved,
    }));
    vi.stubGlobal("fetch", fetchMock);
    const onSaved = vi.fn();
    renderContents(onSaved);

    fireEvent.change(screen.getByDisplayValue("Abbey Road"), {
      target: { value: "Let It Be" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      JSON.parse(
        (fetchMock.mock.calls[0] as unknown as [unknown, RequestInit])[1]
          .body as string,
      ),
    ).toEqual({
      Album: "Let It Be",
    });
  });

  it("says nothing when the edit is cancelled", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onSaved = vi.fn();
    renderContents(onSaved);

    fireEvent.change(screen.getByDisplayValue("Abbey Road"), {
      target: { value: "Let It Be" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onSaved).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
