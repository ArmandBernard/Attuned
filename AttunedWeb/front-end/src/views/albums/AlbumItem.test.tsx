import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { TrackDto } from "@dtos";
import { AlbumItem } from "@views/albums/AlbumItem.tsx";

// a link needs a router, which is not what this is about, so it is an anchor that says where it goes
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  Link: ({
    to,
    search,
    children,
    className,
  }: {
    to: string;
    search: object;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a className={className} href={`${to}?${JSON.stringify(search)}`}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

const items = [{ Id: 3 }] as TrackDto[];

describe("AlbumItem", () => {
  it("is one link to the album, with no other control inside it", () => {
    render(
      <AlbumItem album="Abbey Road" albumArtist="The Beatles" items={items} />,
    );

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe(
      '/albums?{"album":"Abbey Road","albumArtist":"The Beatles"}',
    );
    expect(links[0].querySelector("button")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("names the album and its artist in the link", () => {
    render(
      <AlbumItem album="Abbey Road" albumArtist="The Beatles" items={items} />,
    );

    expect(screen.getByRole("link").textContent).toContain("Abbey Road");
    expect(screen.getByRole("link").textContent).toContain("The Beatles");
  });

  it("calls an album with no name unknown", () => {
    render(
      <AlbumItem album={undefined} albumArtist={undefined} items={items} />,
    );

    expect(screen.getByRole("link").textContent).toContain("Unknown album");
  });
});
