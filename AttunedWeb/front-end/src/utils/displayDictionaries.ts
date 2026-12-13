import {
  ConjunctionTypeDto,
  iCloudStatusDto,
  LimitUnitsDto,
  LocationDto,
  LoveDto,
  MediaDto,
  OperatorDto,
  SignDto,
  SortFieldDto,
  TrackDto,
} from "@dtos";
import { getEnumEntries } from "@utils/getEnumEntries.ts";
import { fromEnumEntries } from "@utils/fromEnumEntries.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { MediaFilter } from "@views/playlists/isTopLevelShape.ts";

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

export const ruleFieldDictionary: Record<RuleDto["Field"], string> = {
  Album: "album",
  AlbumArtist: "album artist",
  AlbumLove: "album love",
  AlbumRating: "album rating",
  Artist: "artist",
  BitRate: "bit rate",
  Bpm: "beats per minute",
  Category: "category",
  Checked: "checked",
  Comments: "comments",
  Compilation: "compilation",
  Composer: "composer",
  DateAdded: "date added",
  DateModified: "date modified",
  Description: "description",
  DiskNumber: "disc number",
  Duration: "time",
  Genre: "genre",
  Grouping: "grouping",
  HasArtwork: "has artwork",
  Kind: "kind",
  LastPlayed: "last played",
  LastSkipped: "last skipped",
  Location: "location",
  Love: "love",
  MediaKind: "media kind",
  MovementName: "movement name",
  MovementNumber: "movement number",
  Name: "name",
  PlaylistPersistentID: "playlist",
  Plays: "plays",
  Podcast: "podcast",
  Purchased: "purchased",
  Rating: "rating",
  SampleRate: "sample rate",
  Season: "season",
  Show: "show",
  Size: "size",
  Skips: "skips",
  SortAlbum: "sort album",
  SortAlbumArtist: "sort album artist",
  SortArtist: "sort artist",
  SortComposer: "sort composer",
  SortName: "sort name",
  SortShow: "sort show",
  TrackNumber: "track number",
  VideoRating: "video rating",
  Work: "work",
  Year: "year",
  iCloudStatus: "iCloud status",
};

export const loveDictionary: Record<LoveDto, string> = {
  [LoveDto.None]: "none",
  [LoveDto.Loved]: "loved",
  [LoveDto.Disliked]: "disliked",
};

export const mediaFilterDictionary: Record<MediaFilter, string> = {
  music: "music",
  movies: "movies",
  tvShows: "TV shows",
  podcasts: "podcasts",
  audiobooks: "audiobooks",
  allMedia: "all media",
};

export const conjunctionTypeDictionary: Record<ConjunctionTypeDto, string> = {
  [ConjunctionTypeDto.And]: "all",
  [ConjunctionTypeDto.Or]: "any",
};

/**
 * How a rule says its operator, by whether the rule is for what the operator says or against it. Some operators read
 * the same either way, as iTunes only has "is greater than", and those only have a positive.
 */
export const operatorDictionary: Record<
  OperatorDto,
  { positive: string; negative?: string }
> = {
  [OperatorDto.Is]: { positive: "is", negative: "is not" },
  [OperatorDto.Contains]: {
    positive: "contains",
    negative: "does not contain",
  },
  [OperatorDto.Starts]: {
    positive: "starts with",
    negative: "does not start with",
  },
  [OperatorDto.Ends]: { positive: "ends with", negative: "does not end with" },
  [OperatorDto.Greater]: { positive: "is greater than" },
  [OperatorDto.Less]: { positive: "is less than" },
  [OperatorDto.Between]: { positive: "is in the range" },
};

/** The operators that dates say differently to other things that can be compared */
const dateOperatorDictionary: Partial<
  Record<OperatorDto, { positive: string; negative?: string }>
> = {
  [OperatorDto.Greater]: { positive: "is after" },
  [OperatorDto.Less]: { positive: "is before" },
};

export const getOperatorText = (
  ruleType: RuleDto["RuleType"],
  operator: OperatorDto,
  sign: SignDto,
) => {
  if (ruleType === "Boolean") {
    return sign === "Positive" ? "is true" : "is false";
  }

  if (ruleType === "TimeSpan") {
    return sign === SignDto.Negative ? "is not in the last" : "is in the last";
  }

  const { positive, negative } =
    (ruleType === "Date" && dateOperatorDictionary[operator]) ||
    operatorDictionary[operator];

  return sign === SignDto.Negative ? (negative ?? positive) : positive;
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
