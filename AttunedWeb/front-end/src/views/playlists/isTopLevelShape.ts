import {
  ConjunctionDto,
  ConjunctionTypeDto,
  DictionaryFieldsDto,
  DictionaryRuleDto,
  MediaDto,
  OperatorDto,
  SignDto,
} from "@dtos";
import { SetStateAction } from "react";
import { resolveStateAction } from "@utils/resolveStateAction.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { defaultRule } from "@views/playlists/defaultRule.ts";
import { getEnumKeys } from "@utils/getEnumKeys.ts";

/**
 * What the "Match ..." dropdown in iTunes offers. Each is a set of media kinds, apart from `allMedia`, which doesn't
 * filter by media kind at all.
 */
export const mediaFilters = {
  music: [MediaDto.Music, MediaDto.MusicVideo],
  movies: [MediaDto.Movie],
  tvShows: [MediaDto.TvShow],
  podcasts: [MediaDto.Podcast],
  audiobooks: [MediaDto.Audiobook],
  allMedia: [],
} as const satisfies Record<string, readonly MediaDto[]>;

export type MediaFilter = keyof typeof mediaFilters;

/** A playlist that filters by a set of media kinds that the dropdown doesn't have */
export const CUSTOM_MEDIA_FILTER = "custom";

// A common shape of rules from iTunes that filters by media kind
export type TopLevelMediaKindShape = {
  Type: ConjunctionTypeDto.And;
  SubConjunctions: [TopLevelMediaKindConjunction, ConjunctionDto];
  Rules: [];
};

// A common shape of rules from iTunes that does not filter by media kind
export type TopLevelAllMediaShape = {
  Type: ConjunctionTypeDto.And;
  SubConjunctions: [ConjunctionDto];
  Rules: [];
};

export type TopLevelShape = TopLevelMediaKindShape | TopLevelAllMediaShape;

type TopLevelMediaKindConjunction = {
  Type: ConjunctionTypeDto.Or;
  SubConjunctions: [];
  Rules: MediaKindRule[];
};

type MediaKindRule = Omit<DictionaryRuleDto, "Field"> & {
  Field: DictionaryFieldsDto.MediaKind;
};

export function getMediaFilter(shape: TopLevelShape): MediaFilter | "custom" {
  if (!isTopLevelMediaKindShape(shape)) {
    return "allMedia";
  }

  const kinds = shape.SubConjunctions[0].Rules.map((rule) => rule.ValueA);

  const match = getEnumKeys(mediaFilters).find(
    (filter) =>
      filter !== "allMedia" && sameValues(mediaFilters[filter], kinds),
  );

  return match ?? CUSTOM_MEDIA_FILTER;
}

export function isTopLevelMediaKindShape(
  root: ConjunctionDto,
): root is TopLevelMediaKindShape {
  return (
    root.Type === ConjunctionTypeDto.And &&
    root.Rules.length === 0 &&
    root.SubConjunctions.length === 2 &&
    isMediaGroup(root.SubConjunctions.at(0))
  );
}

export function isTopLevelAllMediaShape(
  root: ConjunctionDto,
): root is TopLevelAllMediaShape {
  return (
    root.Type === ConjunctionTypeDto.And &&
    root.Rules.length === 0 &&
    root.SubConjunctions.length === 1
  );
}

export function isTopLevelShape(root: ConjunctionDto): root is TopLevelShape {
  return isTopLevelMediaKindShape(root) || isTopLevelAllMediaShape(root);
}

/** The group of rules that the dialog calls "the following rules" */
export function getRulesGroup(shape: TopLevelShape): ConjunctionDto {
  return shape.SubConjunctions.length === 2
    ? shape.SubConjunctions[1]
    : shape.SubConjunctions[0];
}

function isMediaGroup(group: ConjunctionDto | undefined): boolean {
  return (
    group !== undefined &&
    group.SubConjunctions.length === 0 &&
    group.Rules.length > 0 &&
    group.Rules.every(isMediaKindRule) &&
    group.Type === ConjunctionTypeDto.Or
  );
}

function isMediaKindRule(rule: RuleDto): rule is MediaKindRule {
  return (
    rule.RuleType === "Dictionary" &&
    rule.Field === DictionaryFieldsDto.MediaKind &&
    rule.Operator === OperatorDto.Is &&
    rule.Sign === SignDto.Positive
  );
}

function sameValues(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((x) => b.includes(x));
}

const mediaGroup = (
  filter: Exclude<MediaFilter, "allMedia">,
): ConjunctionDto => ({
  Type: ConjunctionTypeDto.Or,
  SubConjunctions: [],
  Rules: mediaFilters[filter].map((kind): RuleDto => ({
    RuleType: "Dictionary",
    Field: DictionaryFieldsDto.MediaKind,
    Operator: OperatorDto.Is,
    Sign: SignDto.Positive,
    ValueA: kind,
  })),
});

/**
 * Edit the group that the dialog calls "the following rules", leaving the rest of the rules as they are. The rules are
 * returned as they were if they aren't in the shape that the dialog shows.
 */
export function updateRulesGroup(
  root: ConjunctionDto,
  action: SetStateAction<ConjunctionDto>,
): ConjunctionDto {
  if (isTopLevelMediaKindShape(root)) {
    return {
      ...root,
      SubConjunctions: [
        root.SubConjunctions[0],
        resolveStateAction(action, root.SubConjunctions[1]),
      ],
    };
  }

  if (isTopLevelAllMediaShape(root)) {
    return {
      ...root,
      SubConjunctions: [resolveStateAction(action, root.SubConjunctions[0])],
    };
  }

  return root;
}

export function setMediaFilter(
  root: ConjunctionDto,
  filter: MediaFilter,
): ConjunctionDto {
  if (!isTopLevelShape(root)) {
    return root;
  }

  const rulesGroup = getRulesGroup(root);

  return {
    ...root,
    SubConjunctions:
      filter === "allMedia" ? [rulesGroup] : [mediaGroup(filter), rulesGroup],
  };
}

/** Rules for a playlist that didn't have any: music, matching the default rule */
export const newSmartRules = (): ConjunctionDto => ({
  Type: ConjunctionTypeDto.And,
  SubConjunctions: [
    mediaGroup("music"),
    {
      Type: ConjunctionTypeDto.And,
      SubConjunctions: [],
      Rules: [defaultRule],
    },
  ],
  Rules: [],
});
