import { RuleDto } from "@views/playlists/ruleDto.ts";
import {
  BoolFieldsDto,
  DateFieldsDto,
  DictionaryFieldsDto,
  IntFieldsDto,
  PlaylistFieldsDto,
  RatingFieldsDto,
  StringFieldsDto,
} from "@dtos";

export const ruleTypeFieldDictionary: Record<
  RuleDto["RuleType"],
  Record<string, string>
> = {
  Boolean: BoolFieldsDto,
  Date: DateFieldsDto,
  Dictionary: DictionaryFieldsDto,
  Int: IntFieldsDto,
  Playlist: PlaylistFieldsDto,
  Rating: RatingFieldsDto,
  String: StringFieldsDto,
  TimeSpan: DateFieldsDto,
};
