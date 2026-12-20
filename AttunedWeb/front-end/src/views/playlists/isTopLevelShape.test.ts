import { describe, expect, it } from "vitest";
import {
  ConjunctionDto,
  ConjunctionTypeDto,
  DictionaryFieldsDto,
  MediaDto,
  OperatorDto,
  SignDto,
} from "@dtos";
import {
  CUSTOM_MEDIA_FILTER,
  getMediaFilter,
  getRulesGroup,
  isTopLevelAllMediaShape,
  isTopLevelMediaKindShape,
  isTopLevelShape,
  MediaFilter,
  mediaFilters,
  newSmartRules,
  setMediaFilter,
  TopLevelShape,
  updateRulesGroup,
} from "@views/playlists/isTopLevelShape.ts";
import { defaultRule } from "@views/playlists/defaultRule.ts";
import {
  group,
  mediaGroup,
  mediaKindRule,
  stringRule,
  topLevel,
} from "@views/playlists/testRules.ts";

const { And, Or } = ConjunctionTypeDto;

const rulesGroup = () => group(And, [stringRule("a"), stringRule("b")]);

const asShape = (root: ConjunctionDto): TopLevelShape => {
  if (!isTopLevelShape(root)) {
    throw new Error("Not a top level shape");
  }

  return root;
};

describe("mediaFilters", () => {
  // These are what a rule stores, which have to be the values that iTunes uses
  it("uses the values that iTunes has for media kinds", () => {
    expect(mediaFilters).toEqual({
      music: ["Music", "Music Video"],
      movies: ["Movie"],
      tvShows: ["TV Show"],
      podcasts: ["Podcast"],
      audiobooks: ["Audiobook"],
      allMedia: [],
    });
  });
});

describe("isTopLevelMediaKindShape", () => {
  it("accepts an AND of a group of media kinds and a group of rules", () => {
    const root = topLevel([MediaDto.Music, MediaDto.MusicVideo], rulesGroup());

    expect(isTopLevelMediaKindShape(root)).toBe(true);
  });

  it("rejects a root that is not an AND", () => {
    const root = { ...topLevel([MediaDto.Music], rulesGroup()), Type: Or };

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it("rejects a root with rules of its own", () => {
    const root = {
      ...topLevel([MediaDto.Music], rulesGroup()),
      Rules: [stringRule()],
    };

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it("rejects more than two groups, as the others would be lost", () => {
    const root = group(
      And,
      [],
      [mediaGroup(MediaDto.Music), rulesGroup(), rulesGroup()],
    );

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it("rejects a media group that is not an OR", () => {
    const root = group(
      And,
      [],
      [
        group(And, [
          mediaKindRule(MediaDto.Music),
          mediaKindRule(MediaDto.Movie),
        ]),
        rulesGroup(),
      ],
    );

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it("rejects a first group that has other rules than media kinds", () => {
    const root = group(
      And,
      [],
      [
        group(Or, [mediaKindRule(MediaDto.Music), stringRule("a")]),
        rulesGroup(),
      ],
    );

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it("rejects a first group with groups of its own", () => {
    const root = group(
      And,
      [],
      [
        group(Or, [mediaKindRule(MediaDto.Music)], [rulesGroup()]),
        rulesGroup(),
      ],
    );

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it("rejects a first group with no rules", () => {
    const root = group(And, [], [group(Or), rulesGroup()]);

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });

  it.each([
    ["a different field", { Field: DictionaryFieldsDto.Location }],
    ["a different operator", { Operator: OperatorDto.Contains }],
    ["a negative sign", { Sign: SignDto.Negative }],
  ])("rejects a media kind rule with %s", (_, change) => {
    const rule = { ...mediaKindRule(MediaDto.Music), ...change } as ReturnType<
      typeof mediaKindRule
    >;
    const root = group(And, [], [group(Or, [rule]), rulesGroup()]);

    expect(isTopLevelMediaKindShape(root)).toBe(false);
  });
});

describe("isTopLevelAllMediaShape", () => {
  it("accepts an AND of a single group", () => {
    expect(isTopLevelAllMediaShape(topLevel(undefined, rulesGroup()))).toBe(
      true,
    );
  });

  it("rejects a root with rules of its own", () => {
    const root = {
      ...topLevel(undefined, rulesGroup()),
      Rules: [stringRule()],
    };

    expect(isTopLevelAllMediaShape(root)).toBe(false);
  });

  it("rejects a root that is not an AND", () => {
    const root = { ...topLevel(undefined, rulesGroup()), Type: Or };

    expect(isTopLevelAllMediaShape(root)).toBe(false);
  });

  it("rejects a root with no groups, or more than one", () => {
    expect(isTopLevelAllMediaShape(group(And))).toBe(false);
    expect(
      isTopLevelAllMediaShape(group(And, [], [rulesGroup(), rulesGroup()])),
    ).toBe(false);
  });
});

describe("isTopLevelShape", () => {
  it("accepts both shapes", () => {
    expect(isTopLevelShape(topLevel([MediaDto.Music], rulesGroup()))).toBe(
      true,
    );
    expect(isTopLevelShape(topLevel(undefined, rulesGroup()))).toBe(true);
  });

  it("rejects rules that are neither", () => {
    expect(isTopLevelShape(group(Or, [stringRule()]))).toBe(false);
    expect(isTopLevelShape(group(And, [stringRule()]))).toBe(false);
  });
});

describe("getRulesGroup", () => {
  it("gives the group after the media kinds", () => {
    const rules = rulesGroup();

    expect(getRulesGroup(asShape(topLevel([MediaDto.Music], rules)))).toBe(
      rules,
    );
  });

  it("gives the only group when there are no media kinds", () => {
    const rules = rulesGroup();

    expect(getRulesGroup(asShape(topLevel(undefined, rules)))).toBe(rules);
  });
});

describe("getMediaFilter", () => {
  it.each([
    ["music", [MediaDto.Music, MediaDto.MusicVideo]],
    ["music", [MediaDto.MusicVideo, MediaDto.Music]],
    ["movies", [MediaDto.Movie]],
    ["tvShows", [MediaDto.TvShow]],
    ["podcasts", [MediaDto.Podcast]],
    ["audiobooks", [MediaDto.Audiobook]],
  ])("recognises %s from %j", (expected, kinds) => {
    const shape = asShape(topLevel(kinds, rulesGroup()));

    expect(getMediaFilter(shape)).toBe(expected);
  });

  it("gives all media when there is no group of media kinds", () => {
    expect(getMediaFilter(asShape(topLevel(undefined, rulesGroup())))).toBe(
      "allMedia",
    );
  });

  it.each([
    [
      "a combination that iTunes doesn't offer",
      [MediaDto.Music, MediaDto.Podcast],
    ],
    ["only some of a filter's kinds", [MediaDto.Music]],
    ["more than a filter's kinds", [MediaDto.Movie, MediaDto.TvShow]],
  ])("gives custom for %s", (_, kinds) => {
    const shape = asShape(topLevel(kinds, rulesGroup()));

    expect(getMediaFilter(shape)).toBe(CUSTOM_MEDIA_FILTER);
  });
});

describe("setMediaFilter", () => {
  const filters = Object.keys(mediaFilters) as MediaFilter[];

  it.each(filters)("can change to %s and back to be read as it", (filter) => {
    const root = topLevel([MediaDto.Music, MediaDto.MusicVideo], rulesGroup());

    const changed = setMediaFilter(root, filter);

    expect(getMediaFilter(asShape(changed))).toBe(filter);
  });

  it.each(filters)("can change from all media to %s", (filter) => {
    const root = topLevel(undefined, rulesGroup());

    const changed = setMediaFilter(root, filter);

    expect(getMediaFilter(asShape(changed))).toBe(filter);
  });

  it("writes the media kinds as an OR in front of the rules", () => {
    const rules = rulesGroup();

    const changed = setMediaFilter(topLevel(undefined, rules), "music");

    expect(changed).toEqual({
      Type: And,
      Rules: [],
      SubConjunctions: [mediaGroup(MediaDto.Music, MediaDto.MusicVideo), rules],
    });
  });

  it("removes the group of media kinds for all media", () => {
    const rules = rulesGroup();

    const changed = setMediaFilter(
      topLevel([MediaDto.Movie], rules),
      "allMedia",
    );

    expect(changed).toEqual(topLevel(undefined, rules));
  });

  it("keeps the group of rules as it was", () => {
    const rules = rulesGroup();

    const changed = asShape(
      setMediaFilter(topLevel([MediaDto.Movie], rules), "podcasts"),
    );

    expect(getRulesGroup(changed)).toBe(rules);
  });

  it("does nothing to rules that aren't in a shape that has a media filter", () => {
    const root = group(Or, [stringRule()]);

    expect(setMediaFilter(root, "music")).toBe(root);
  });
});

describe("updateRulesGroup", () => {
  it.each([
    ["with media kinds", [MediaDto.Music]],
    ["for all media", undefined],
  ])("changes the group of rules %s", (_, kinds) => {
    const root = topLevel(kinds, rulesGroup());

    const changed = asShape(
      updateRulesGroup(root, (rules) => ({ ...rules, Type: Or })),
    );

    expect(getRulesGroup(changed).Type).toBe(Or);
    expect(getRulesGroup(changed).Rules).toEqual(rulesGroup().Rules);
  });

  it("leaves the media kinds and the root as they were", () => {
    const root = topLevel([MediaDto.Movie], rulesGroup());

    const changed = updateRulesGroup(root, (rules) => ({
      ...rules,
      Type: Or,
    }));

    expect(changed.Type).toBe(And);
    expect(changed.Rules).toEqual([]);
    expect(changed.SubConjunctions[0]).toBe(root.SubConjunctions[0]);
    expect(changed.SubConjunctions).toHaveLength(2);
  });

  it("accepts a new group instead of a function", () => {
    const replacement = group(Or, [stringRule("new")]);

    const changed = asShape(
      updateRulesGroup(topLevel([MediaDto.Music], rulesGroup()), replacement),
    );

    expect(getRulesGroup(changed)).toBe(replacement);
  });

  it("gives the function the current group", () => {
    const rules = rulesGroup();
    let received: ConjunctionDto | undefined;

    updateRulesGroup(topLevel([MediaDto.Music], rules), (current) => {
      received = current;
      return current;
    });

    expect(received).toBe(rules);
  });

  it("does nothing to rules that aren't in a shape with a group of rules", () => {
    const root = group(And, [stringRule()]);

    expect(updateRulesGroup(root, group(Or))).toBe(root);
  });
});

describe("newSmartRules", () => {
  it("matches music, with the default rule", () => {
    const rules = newSmartRules();

    expect(isTopLevelMediaKindShape(rules)).toBe(true);

    const shape = asShape(rules);
    expect(getMediaFilter(shape)).toBe("music");
    expect(getRulesGroup(shape)).toEqual(group(And, [defaultRule]));
  });

  it("makes new rules each time, so that they aren't shared", () => {
    expect(newSmartRules()).not.toBe(newSmartRules());
  });
});
