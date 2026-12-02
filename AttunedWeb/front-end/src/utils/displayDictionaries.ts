import {
  iCloudStatusDto,
  LimitUnitsDto,
  LocationDto,
  LoveDto,
  MediaDto,
  SortFieldDto,
  TrackDto,
} from "@dtos";
import { getEnumEntries } from "@utils/getEnumEntries.ts";
import { fromEnumEntries } from "@utils/fromEnumEntries.ts";

export const trackFieldDictionary: Record<keyof TrackDto, string> = {
  Album: "album",
  AlbumArtist: "album artist",
  Artist: "artist",
  BitRate: "bit rate",
  Bpm: "beats per minute",
  Composer: "composer",
  DateAdded: "date added",
  DateModified: "date modified",
  DiscCount: "disc count",
  DiscNumber: "disc number",
  Genre: "genre",
  Id: "id",
  Location: "location",
  Loved: "loved",
  Media: "media",
  Name: "name",
  PlayCount: "plays",
  PlayDate: "last played",
  Rating: "rating",
  SampleRate: "sample rate",
  Size: "size",
  SkipCount: "skips",
  TotalTime: "time",
  TrackCount: "track count",
  TrackNumber: "track number",
  Year: "year",
};

export const sortFieldDictionary: Record<SortFieldDto, string> = {
  Album: "album",
  Artist: "artist",
  DateAdded: "date added",
  Genre: "genre",
  LastPlayed: "last played",
  Name: "name",
  PlayCount: "play count",
  Random: "random",
  Rating: "rating",
};

export const limitUnitsDictionary: Record<LimitUnitsDto, string> = {
  GB: "GB",
  Hours: "hours",
  Items: "items",
  MB: "MB",
  Minutes: "minutes",
};

export const mediaDictionary: Record<MediaDto, string> = {
  [MediaDto.Music]: "music",
  [MediaDto.Movie]: "movie",
  [MediaDto.Podcast]: "podcast",
  [MediaDto.Audiobook]: "audiobook",
  [MediaDto.MusicVideo]: "music video",
  [MediaDto.TvShow]: "TV show",
  [MediaDto.HomeVideo]: "home video",
  [MediaDto.iTunesExtras]: "iTunes extras",
  [MediaDto.VoiceMemo]: "voice memo",
  [MediaDto.iTunesU]: "iTunes U",
  [MediaDto.Book]: "book",
  [MediaDto.BookOrAudiobook]: "book or audiobook",
  [MediaDto.UndesiredMusic]: "undesired music",
  [MediaDto.UndesiredOther]: "undesired other",
};

export const locationDictionary: Record<LocationDto, string> = {
  [LocationDto.Computer]: "computer",
  [LocationDto.iCloud]: "iCloud",
};

export const iCloudStatusDictionary: Record<iCloudStatusDto, string> = {
  [iCloudStatusDto.Purchased]: "purchased",
  [iCloudStatusDto.Matched]: "matched",
  [iCloudStatusDto.Uploaded]: "uploaded",
  [iCloudStatusDto.Ineligible]: "ineligible",
  [iCloudStatusDto.LocalOnly]: "local only",
  [iCloudStatusDto.Duplicate]: "duplicate",
};

export const loveDictionary: Record<LoveDto, string> = {
  [LoveDto.None]: "none",
  [LoveDto.Loved]: "loved",
  [LoveDto.Disliked]: "disliked",
};

export function sentenceCaseDictionary<T extends PropertyKey>(
  dictionary: Record<T, string>,
): Record<T, string> {
  return fromEnumEntries(
    getEnumEntries(dictionary).map(([k, v]) => [
      k,
      // matches first unicode character
      v.replace(/^\p{L}/u, (first) => first.toLocaleUpperCase()),
    ]),
  );
}

export function lowerCaseDictionary<T extends PropertyKey>(
  dictionary: Record<T, string>,
): Record<T, string> {
  return fromEnumEntries(
    getEnumEntries(dictionary).map(([k, v]) => [k, v.toLocaleLowerCase()]),
  );
}
