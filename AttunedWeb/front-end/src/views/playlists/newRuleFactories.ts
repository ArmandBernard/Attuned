import { OperatorDto, SignDto } from "@dtos";
import { UTCDateTime } from "@root/dtos/UTCDateTime.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { DICTIONARY_OPTIONS } from "@views/playlists/dictionaryOptions.ts";

const DAY = 24 * 60 * 60 * 1000;

type RuleType = RuleDto["RuleType"];
type RuleOfType<K extends RuleType> = Extract<RuleDto, { RuleType: K }>;

/** A new rule of each type, with sensible starting values for the given field */
export const newRuleFactories: {
  [K in RuleType]: (field: RuleOfType<K>["Field"]) => RuleOfType<K>;
} = {
  Boolean: (field) => ({
    RuleType: "Boolean",
    Field: field,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
  }),
  Date: (field) => ({
    RuleType: "Date",
    Field: field,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
    ValueA: new Date().toISOString() as UTCDateTime,
    ValueB: undefined,
  }),
  Dictionary: (field) => ({
    RuleType: "Dictionary",
    Field: field,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
    ValueA: Object.keys(DICTIONARY_OPTIONS[field])[0] ?? "",
  }),
  Int: (field) => ({
    RuleType: "Int",
    Field: field,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
    ValueA: 0,
    ValueB: undefined,
  }),
  Playlist: (field) => ({
    RuleType: "Playlist",
    Field: field,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
    ValueA: "",
  }),
  Rating: (field) => ({
    RuleType: "Rating",
    Field: field,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
    ValueA: 0,
    ValueB: undefined,
  }),
  String: (field) => ({
    RuleType: "String",
    Field: field,
    Operator: OperatorDto.Contains,
    Sign: SignDto.Positive,
    ValueA: "",
  }),
  TimeSpan: (field) => ({
    RuleType: "TimeSpan",
    Field: field,
    Operator: OperatorDto.Between,
    Sign: SignDto.Positive,
    ValueA: DAY as TimeSpan,
  }),
};
