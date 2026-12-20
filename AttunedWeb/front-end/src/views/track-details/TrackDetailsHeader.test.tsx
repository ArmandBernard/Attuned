import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { TrackDto } from "@dtos";
import { TrackDetailsHeader } from "@views/track-details/TrackDetailsHeader.tsx";

afterEach(cleanup);

const track = (Id: number) => ({ Id, Name: `Track ${Id}` }) as TrackDto;

async function renderHeader(previousTrack?: TrackDto, nextTrack?: TrackDto) {
  const rootRoute = createRootRoute();
  const trackRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/tracks/$trackId",
    component: () => (
      <TrackDetailsHeader
        track={track(5)}
        previousTrack={previousTrack}
        nextTrack={nextTrack}
        onClose={() => {}}
        editing={false}
        setEditing={() => {}}
      />
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([trackRoute]),
    history: createMemoryHistory({ initialEntries: ["/tracks/5"] }),
  });

  render(<RouterProvider router={router} />);

  return {
    previous: await screen.findByLabelText("Previous track"),
    next: await screen.findByLabelText("Next track"),
  };
}

describe("TrackDetailsHeader", () => {
  it("links to the previous and next tracks", async () => {
    const { previous, next } = await renderHeader(track(4), track(6));

    expect(previous.getAttribute("href")).toBe("/tracks/4");
    expect(next.getAttribute("href")).toBe("/tracks/6");
    expect(previous.getAttribute("aria-disabled")).not.toBe("true");
    expect(next.getAttribute("aria-disabled")).not.toBe("true");
  });

  it("keeps the previous button, but disabled, on the first track", async () => {
    const { previous, next } = await renderHeader(undefined, track(6));

    expect(previous.getAttribute("aria-disabled")).toBe("true");
    expect(previous.getAttribute("href")).toBeNull();
    expect(next.getAttribute("aria-disabled")).not.toBe("true");
  });

  it("keeps the next button, but disabled, on the last track", async () => {
    const { previous, next } = await renderHeader(track(4), undefined);

    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(next.getAttribute("href")).toBeNull();
    expect(previous.getAttribute("aria-disabled")).not.toBe("true");
  });

  it("can be tabbed to when disabled, and is still a link, so that focus is not lost", async () => {
    const { previous } = await renderHeader(undefined, track(6));

    previous.focus();

    expect(document.activeElement).toBe(previous);
    expect(previous.getAttribute("role")).toBe("link");
    expect(previous.getAttribute("tabindex")).toBe("0");
  });
});
