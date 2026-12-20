import { Dispatch, memo, ReactNode, SetStateAction, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { TrackDto } from "@dtos";
import { GetCellElement } from "./GetCellElement.ts";
import { CellComponent } from "./cells/CellComponent.ts";
import {
  sentenceCaseDictionary,
  trackFieldDictionary,
} from "@utils/displayDictionaries.ts";
import { FieldCellTypeDictionary } from "./FieldTypeDictionary.ts";
import { CellTypes } from "./CellTypes.ts";
import ChevronUpIcon from "@components/icons/ChevronUpIcon.tsx";
import ChevronDownIcon from "@components/icons/ChevronDownIcon.tsx";
import { TextCell } from "@views/tracks/cells/TextCell.tsx";

const sentenceTrackFieldDictionary =
  sentenceCaseDictionary(trackFieldDictionary);

interface SortOrder {
  field: keyof TrackDto;
  direction: "ascending" | "descending";
}

export interface TracksGridProps {
  tracks: TrackDto[] | undefined;
  sortOrder: SortOrder | undefined;
  setSortOrder: Dispatch<SetStateAction<SortOrder | undefined>>;
  /**
   * The link to open a track, which depends on the route that the grid is on, and so is for that route to say. It is
   * given the classes that it needs to fit in its cell.
   */
  renderTrackLink: (track: TrackDto, className: string) => ReactNode;
  /** The same for the link to open the album of a track, which is only called for a track that has an album */
  renderAlbumLink: (track: TrackDto, className: string) => ReactNode;
}

/** For a link to fit in a cell, and cut off what does not */
const LINK_CLASS_NAME = "max-w-full truncate";

const RightAlignedFields: Record<CellTypes, boolean> = {
  date: false,
  loved: false,
  none: false,
  number: true,
  rating: false,
  size: true,
  string: false,
  time: true,
};

// Rows are virtualized, so heights and column widths need to be fixed to
// avoid shifting.
const ROW_HEIGHT = 28;
const HEADER_HEIGHT = 32;
// The columns to show, in order, with their width as a CSS grid track size.
const columnWidths = {
  Name: "minmax(200px, 2fr)",
  Artist: "minmax(150px, 1fr)",
  Album: "minmax(150px, 1.5fr)",
  TotalTime: "4rem",
  Rating: "7.25rem",
  Loved: "4rem",
  Genre: "minmax(50px, 1fr)",
  PlayCount: "5rem",
  DateAdded: "11rem",
} as const satisfies Partial<Record<keyof TrackDto, string>>;

const fieldsToShow = Object.keys(columnWidths) as (keyof typeof columnWidths)[];

const gridTemplateColumns = Object.values(columnWidths).join(" ");

const TrackRow = memo(function TrackRow({
  track,
  index,
  start,
  renderTrackLink,
  renderAlbumLink,
}: {
  track: TrackDto;
  index: number;
  start: number;
  renderTrackLink: TracksGridProps["renderTrackLink"];
  renderAlbumLink: TracksGridProps["renderAlbumLink"];
}) {
  return (
    <tr
      aria-rowindex={index + 2} // 1-based, after the header row
      className={
        "absolute left-0 top-0 w-full grid items-center " +
        (index % 2 === 1 ? "[&>td]:bg-alternating-row bg-alternating-row" : "")
      }
      style={{
        gridTemplateColumns,
        height: ROW_HEIGHT,
        transform: `translateY(${start}px)`,
      }}
    >
      {fieldsToShow.map((field) => {
        if (field === "Name") {
          return (
            <TextCell
              key={field}
              value={renderTrackLink(track, LINK_CLASS_NAME)}
            />
          );
        }
        // a track with no album has none to open, so that is shown as it is for any other field
        if (field === "Album" && track.Album) {
          return (
            <TextCell
              key={field}
              value={renderAlbumLink(track, LINK_CLASS_NAME)}
            />
          );
        }

        const Cell = GetCellElement(field) as CellComponent<unknown>;
        return <Cell key={field} value={track[field]} />;
      })}
    </tr>
  );
});

export function TracksGrid({
  tracks,
  sortOrder,
  setSortOrder,
  renderTrackLink,
  renderAlbumLink,
}: TracksGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Safe as we don't pass these values to memoized components
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: tracks?.length ?? 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    getItemKey: (index) => tracks?.[index]?.Id ?? index,
    // the header is above the rows inside the same scroll element
    scrollMargin: HEADER_HEIGHT,
    overscan: 20, // good balance of not too much flashing when rapidly scrolling and not too many items loaded at once.
  });

  const setSortFieldOrToggleSortDirection = (clickedField: keyof TrackDto) =>
    setSortOrder((value) => ({
      field: clickedField,
      direction:
        value && value.field === clickedField
          ? value.direction === "ascending"
            ? "descending"
            : "ascending"
          : "ascending",
    }));

  return (
    <div ref={scrollRef} className="h-full overflow-scroll">
      <table
        aria-label="Tracks"
        aria-rowcount={(tracks?.length ?? 0) + 1}
        className="grid min-w-[80rem]"
      >
        <thead className="sticky top-0 z-10 grid">
          <tr
            className="grid"
            style={{ gridTemplateColumns, height: HEADER_HEIGHT }}
          >
            {fieldsToShow.map((field) => (
              <th
                className="border border-divider flex bg-background box-border"
                aria-sort={
                  sortOrder && sortOrder.field === field
                    ? sortOrder.direction
                    : undefined
                }
                key={field}
              >
                <button
                  aria-label={`sort by ${trackFieldDictionary[field]}`}
                  className="flex flex-1 items-center pl-2 gap-2"
                  onClick={() => setSortFieldOrToggleSortDirection(field)}
                >
                  <span
                    className={[
                      "flex flex-1",
                      RightAlignedFields[FieldCellTypeDictionary[field]] &&
                        "justify-end",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {sentenceTrackFieldDictionary[field]}
                  </span>
                  <span
                    className="fill-text-color h-6 w-6 py-1 px-1"
                    aria-hidden
                  >
                    {sortOrder &&
                      sortOrder.field === field &&
                      (sortOrder.direction === "ascending" ? (
                        <ChevronUpIcon />
                      ) : (
                        <ChevronDownIcon />
                      ))}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          className="grid relative"
          style={{
            height:
              virtualizer.getTotalSize() - virtualizer.options.scrollMargin,
          }}
        >
          {tracks &&
            virtualizer
              .getVirtualItems()
              .map((item) => (
                <TrackRow
                  key={item.key}
                  track={tracks[item.index]}
                  index={item.index}
                  start={item.start - virtualizer.options.scrollMargin}
                  renderTrackLink={renderTrackLink}
                  renderAlbumLink={renderAlbumLink}
                />
              ))}
        </tbody>
      </table>
    </div>
  );
}
