import { TrackDto } from "@dtos";
import { CoverArt } from "@components/CoverArt.tsx";
import { Link } from "@tanstack/react-router";

interface AlbumItemProps {
  album: string | undefined;
  albumArtist: string | undefined;
  items: TrackDto[];
}

export function AlbumItem({ album, albumArtist, items }: AlbumItemProps) {
  const firstTrack = items.length > 0 ? items[0] : undefined;

  return (
    <Link
      className="flex flex-col w-48 cursor-pointer"
      to="/albums"
      search={{ album, albumArtist: albumArtist }}
      resetScroll={false}
    >
      <CoverArt
        trackId={firstTrack?.Id}
        sizeClassName="w-48 h-48"
        maxSizeClassName="max-w-48 max-h-48"
      />
      {/* the whole item is the link, so this is not another control inside it */}
      <span className="truncate text-left">{album || "Unknown album"}</span>
      {albumArtist && <div className="text-sm truncate">{albumArtist}</div>}
    </Link>
  );
}
