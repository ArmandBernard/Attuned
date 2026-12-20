import {
  ConjunctionDto,
  ConjunctionTypeDto,
  DictionaryFieldsDto,
  MediaDto,
  OperatorDto,
  SignDto,
  StringFieldsDto,
} from "@dtos";
import { RuleDto } from "@views/playlists/ruleDto.ts";

// Builders for the rules and groups that tests need

export const stringRule = (
  value = "",
  field: StringFieldsDto = StringFieldsDto.Artist,
): RuleDto => ({
  RuleType: "String",
  Field: field,
  Operator: OperatorDto.Contains,
  Sign: SignDto.Positive,
  ValueA: value,
});

export const mediaKindRule = (kind: MediaDto): RuleDto => ({
  RuleType: "Dictionary",
  Field: DictionaryFieldsDto.MediaKind,
  Operator: OperatorDto.Is,
  Sign: SignDto.Positive,
  ValueA: kind,
});

export const group = (
  type: ConjunctionTypeDto,
  rules: RuleDto[] = [],
  subConjunctions: ConjunctionDto[] = [],
): ConjunctionDto => ({
  Type: type,
  Rules: rules,
  SubConjunctions: subConjunctions,
});

/** The group that iTunes writes for "Match music": an OR of the media kinds */
export const mediaGroup = (...kinds: MediaDto[]): ConjunctionDto =>
  group(ConjunctionTypeDto.Or, kinds.map(mediaKindRule));

/**
 * The rules as iTunes writes them: an AND of the group of media kinds, if there is one, and the group of rules.
 * Without media kinds, it is the shape for "all media".
 */
export const topLevel = (
  mediaKinds: MediaDto[] | undefined,
  rulesGroup: ConjunctionDto,
): ConjunctionDto =>
  group(
    ConjunctionTypeDto.And,
    [],
    mediaKinds ? [mediaGroup(...mediaKinds), rulesGroup] : [rulesGroup],
  );
