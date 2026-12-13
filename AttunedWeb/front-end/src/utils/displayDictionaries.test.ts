import { describe, expect, it } from "vitest";
import { ConjunctionTypeDto, OperatorDto, SignDto } from "@dtos";
import {
  conjunctionTypeDictionary,
  getOperatorText,
  lowerCaseDictionary,
  mediaFilterDictionary,
  ruleFieldDictionary,
  sentenceCaseDictionary,
} from "@utils/displayDictionaries.ts";
import { mediaFilters } from "@views/playlists/isTopLevelShape.ts";
import { fromEnumEntries } from "@utils/fromEnumEntries.ts";
import { getEnumEntries } from "@utils/getEnumEntries.ts";
import { getEnumKeys } from "@utils/getEnumKeys.ts";

describe("sentenceCaseDictionary", () => {
  it("capitalises the first letter of each value, leaving the rest", () => {
    const result = sentenceCaseDictionary({
      a: "album artist",
      b: "TV show",
    });

    expect(result).toEqual({
      a: "Album artist",
      b: "TV show",
    });
  });

  it("capitalises letters that aren't in English", () => {
    expect(sentenceCaseDictionary({ a: "élan", b: "ärger" })).toEqual({
      a: "Élan",
      b: "Ärger",
    });
  });

  it("leaves values that don't start with a letter", () => {
    expect(sentenceCaseDictionary({ a: "3d", b: " space", c: "" })).toEqual({
      a: "3d",
      b: " space",
      c: "",
    });
  });

  it("doesn't change the dictionary it is given", () => {
    const dictionary = { a: "album" };

    sentenceCaseDictionary(dictionary);

    expect(dictionary).toEqual({ a: "album" });
  });
});

describe("lowerCaseDictionary", () => {
  it("lower cases each value", () => {
    expect(lowerCaseDictionary({ a: "TV Show", b: "Music" })).toEqual({
      a: "tv show",
      b: "music",
    });
  });
});

describe("ruleFieldDictionary", () => {
  it("has a label for every field", () => {
    for (const [field, label] of getEnumEntries(ruleFieldDictionary)) {
      expect(label, field).not.toBe("");
    }
  });
});

describe("mediaFilterDictionary", () => {
  it("has a label for every media filter, including all media", () => {
    expect(getEnumKeys(mediaFilterDictionary).sort()).toEqual(
      getEnumKeys(mediaFilters).sort(),
    );
    expect(mediaFilterDictionary.allMedia).toBe("all media");
  });
});

describe("conjunctionTypeDictionary", () => {
  it("says all for AND and any for OR", () => {
    expect(conjunctionTypeDictionary[ConjunctionTypeDto.And]).toBe("all");
    expect(conjunctionTypeDictionary[ConjunctionTypeDto.Or]).toBe("any");
  });
});

describe("getEnumEntries, getEnumKeys and fromEnumEntries", () => {
  const record = { a: 1, b: 2 } as const;

  it("gives the entries and keys of a record", () => {
    expect(getEnumEntries(record)).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
    expect(getEnumKeys(record)).toEqual(["a", "b"]);
  });

  it("makes a record from entries, as the inverse of getEnumEntries", () => {
    expect(fromEnumEntries(getEnumEntries(record))).toEqual(record);
  });

  it("accepts any iterable of entries", () => {
    expect(fromEnumEntries(new Map([["x", true]]))).toEqual({ x: true });
  });
});

describe("getOperatorText", () => {
  it("says in the last for a time span rule", () => {
    expect(
      getOperatorText("TimeSpan", OperatorDto.Between, SignDto.Positive),
    ).toBe("is in the last");
    expect(
      getOperatorText("TimeSpan", OperatorDto.Between, SignDto.Negative),
    ).toBe("is not in the last");
  });

  it("says after and before for a date rule", () => {
    expect(getOperatorText("Date", OperatorDto.Greater, SignDto.Positive)).toBe(
      "is after",
    );
    expect(getOperatorText("Date", OperatorDto.Less, SignDto.Positive)).toBe(
      "is before",
    );
  });

  it("says greater and less than for a number rule", () => {
    expect(getOperatorText("Int", OperatorDto.Greater, SignDto.Positive)).toBe(
      "is greater than",
    );
  });
});
