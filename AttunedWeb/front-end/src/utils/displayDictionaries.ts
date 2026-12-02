import { SortFieldDto, TrackDto } from "@dtos";
import { getEnumEntries } from "@utils/getEnumEntries.ts";
import { fromEnumEntries } from "@utils/fromEnumEntries.ts";

export const trackFieldDictionary: Record<keyof TrackDto, string> = {
  Album: "Album",
  AlbumArtist: "Album Artist",
  Artist: "Artist",
  BitRate: "Bit Rate",
  Bpm: "Beats Per Minute",
  Composer: "Composer",
  DateAdded: "Date Added",
  DateModified: "Date Modified",
  DiscCount: "Disc Count",
  DiscNumber: "Disc Number",
  Genre: "Genre",
  Id: "Id",
  Location: "Location",
  Loved: "Loved",
  Media: "Media",
  Name: "Name",
  PlayCount: "Plays",
  PlayDate: "Last Played",
  Rating: "Rating",
  SampleRate: "Sample Rate",
  Size: "Size",
  SkipCount: "Skips",
  TotalTime: "Time",
  TrackCount: "Track Count",
  TrackNumber: "Track Number",
  Year: "Year",
};

export const sortFieldDictionary: Record<SortFieldDto, string> = {
  Album: "Album",
  Artist: "Artist",
  DateAdded: "Date Added",
  Genre: "Genre",
  LastPlayed: "Last Played",
  Name: "Name",
  PlayCount: "Play Count",
  Random: "Random",
  Rating: "Rating",
};

export function lowerCaseDictionary<T extends PropertyKey>(
  dictionary: Record<T, string>,
): Record<T, string> {
  return fromEnumEntries(
    getEnumEntries(dictionary).map(([k, v]) => [k, v.toLocaleLowerCase()]),
  );
}
