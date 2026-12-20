import { DictionaryFieldsDto } from "@dtos";
import {
  iCloudStatusDictionary,
  locationDictionary,
  loveDictionary,
  mediaDictionary,
} from "@utils/displayDictionaries.ts";

export const DICTIONARY_OPTIONS: Record<
  DictionaryFieldsDto,
  Record<string, string>
> = {
  [DictionaryFieldsDto.MediaKind]: mediaDictionary,
  [DictionaryFieldsDto.Location]: locationDictionary,
  [DictionaryFieldsDto.iCloudStatus]: iCloudStatusDictionary,
  [DictionaryFieldsDto.Love]: loveDictionary,
  [DictionaryFieldsDto.AlbumLove]: loveDictionary,
};
