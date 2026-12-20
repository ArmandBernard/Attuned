import { describe, expect, it } from "vitest";
import {
  BoolFieldsDto,
  DateFieldsDto,
  DictionaryFieldsDto,
  IntFieldsDto,
  OperatorDto,
  PlaylistFieldsDto,
  RatingFieldsDto,
  SignDto,
  StringFieldsDto,
} from "@dtos";
import { changeRule } from "@views/playlists/changeRule.ts";
import { newRuleFactories } from "@views/playlists/newRuleFactories.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { stringRule } from "@views/playlists/testRules.ts";
import { ruleTypeFieldDictionary } from "@utils/ruleTypeFieldDictionary.ts";
import { getEnumKeys } from "@utils/getEnumKeys.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";

describe("changeRule", () => {
  describe("to a field of the same type", () => {
    it("keeps the operator, sign and value", () => {
      const rule: RuleDto = {
        ...stringRule("jazz", StringFieldsDto.Artist),
        Operator: OperatorDto.Starts,
        Sign: SignDto.Negative,
      };

      expect(changeRule(rule, StringFieldsDto.Album)).toEqual({
        ...rule,
        Field: StringFieldsDto.Album,
      });
    });

    it("keeps the values of an int rule", () => {
      const rule: RuleDto = {
        RuleType: "Int",
        Field: IntFieldsDto.Bpm,
        Operator: OperatorDto.Between,
        Sign: SignDto.Positive,
        ValueA: 100,
        ValueB: 140,
      };

      expect(changeRule(rule, IntFieldsDto.Plays)).toEqual({
        ...rule,
        Field: IntFieldsDto.Plays,
      });
    });

    it("doesn't change the rule that it was given", () => {
      const rule = stringRule("jazz", StringFieldsDto.Artist);

      changeRule(rule, StringFieldsDto.Album);

      expect(rule.Field).toBe(StringFieldsDto.Artist);
    });

    it("keeps a time span rule as one when changing to a date field", () => {
      const rule: RuleDto = {
        RuleType: "TimeSpan",
        Field: DateFieldsDto.DateAdded,
        Operator: OperatorDto.Is,
        Sign: SignDto.Positive,
        ValueA: 14 as TimeSpan,
      };

      expect(changeRule(rule, DateFieldsDto.LastPlayed)).toEqual({
        ...rule,
        Field: DateFieldsDto.LastPlayed,
      });
    });
  });

  describe("to a field of another type", () => {
    const rule = {
      ...stringRule("jazz"),
      Operator: OperatorDto.Starts,
      Sign: SignDto.Negative,
    };

    it("makes a new rule of the type of the field, dropping the old values", () => {
      expect(changeRule(rule, IntFieldsDto.Bpm)).toEqual({
        RuleType: "Int",
        Field: IntFieldsDto.Bpm,
        Operator: OperatorDto.Is,
        Sign: SignDto.Positive,
        ValueA: 0,
        ValueB: undefined,
      });
    });

    it("makes a rating rule", () => {
      expect(changeRule(rule, RatingFieldsDto.Rating)).toMatchObject({
        RuleType: "Rating",
        Field: RatingFieldsDto.Rating,
      });
    });

    it("makes a date rule", () => {
      expect(changeRule(rule, DateFieldsDto.DateAdded)).toMatchObject({
        RuleType: "Date",
        Field: DateFieldsDto.DateAdded,
      });
    });

    it("makes a boolean rule", () => {
      const changed = changeRule(rule, BoolFieldsDto.HasArtwork);

      expect(changed).toMatchObject({
        RuleType: "Boolean",
        Field: BoolFieldsDto.HasArtwork,
      });
      expect(changed).not.toHaveProperty("ValueA");
    });

    it("makes a playlist rule", () => {
      expect(
        changeRule(rule, PlaylistFieldsDto.PlaylistPersistentID),
      ).toMatchObject({
        RuleType: "Playlist",
        Field: PlaylistFieldsDto.PlaylistPersistentID,
        ValueA: "",
      });
    });

    it("makes a dictionary rule that has one of the values of the field", () => {
      expect(changeRule(rule, DictionaryFieldsDto.MediaKind)).toMatchObject({
        RuleType: "Dictionary",
        Field: DictionaryFieldsDto.MediaKind,
        ValueA: "Music",
      });
      expect(changeRule(rule, DictionaryFieldsDto.Location)).toMatchObject({
        ValueA: "Computer",
      });
    });

    it("makes a string rule that contains, when coming from another type", () => {
      const intRule: RuleDto = {
        RuleType: "Int",
        Field: IntFieldsDto.Bpm,
        Operator: OperatorDto.Greater,
        Sign: SignDto.Negative,
        ValueA: 5,
        ValueB: undefined,
      };

      expect(changeRule(intRule, StringFieldsDto.Genre)).toEqual({
        RuleType: "String",
        Field: StringFieldsDto.Genre,
        Operator: OperatorDto.Contains,
        Sign: SignDto.Positive,
        ValueA: "",
      });
    });
  });

  describe("for every field", () => {
    // A time span rule has the fields of a date rule, so they are covered by the date rules
    const ruleTypes = getEnumKeys(ruleTypeFieldDictionary).filter(
      (type) => type !== "TimeSpan",
    );
    const cases = ruleTypes.flatMap((type) =>
      Object.values(ruleTypeFieldDictionary[type]).map(
        (field) => [type, field] as const,
      ),
    );

    it.each(cases)("gives a %s rule for the field %s", (type, field) => {
      const changed = changeRule(
        stringRule("a", StringFieldsDto.Artist),
        field as RuleDto["Field"],
      );

      expect(changed.Field).toBe(field);
      expect(changed.RuleType).toBe(type);
    });
  });

  it("throws for a field that has no type of rule", () => {
    expect(() =>
      changeRule(stringRule(), "NotAField" as RuleDto["Field"]),
    ).toThrow("NotAField");
  });
});

describe("newRuleFactories", () => {
  it("has a factory for each type of rule, which makes a rule of that type", () => {
    for (const type of getEnumKeys(ruleTypeFieldDictionary)) {
      const [field] = Object.values(ruleTypeFieldDictionary[type]);
      const factory = newRuleFactories[type] as (
        field: RuleDto["Field"],
      ) => RuleDto;

      expect(factory(field as RuleDto["Field"])).toMatchObject({
        RuleType: type,
        Field: field,
      });
    }
  });

  it("starts a time span rule at a day", () => {
    expect(newRuleFactories.TimeSpan(DateFieldsDto.DateAdded)).toMatchObject({
      RuleType: "TimeSpan",
      ValueA: 24 * 60 * 60 * 1000,
    });
  });

  // iTunes only stores these as a range, and a rule with any other operator is rejected when saved
  it("gives a time span rule the operator that it can be stored with", () => {
    expect(newRuleFactories.TimeSpan(DateFieldsDto.DateAdded).Operator).toBe(
      OperatorDto.Between,
    );
  });

  it("makes a new rule each time", () => {
    expect(newRuleFactories.Int(IntFieldsDto.Bpm)).not.toBe(
      newRuleFactories.Int(IntFieldsDto.Bpm),
    );
  });
});
