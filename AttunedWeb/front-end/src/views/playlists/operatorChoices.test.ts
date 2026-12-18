import { describe, expect, it } from "vitest";
import {
  DateFieldsDto,
  IntFieldsDto,
  OperatorDto,
  SignDto,
  StringFieldsDto,
} from "@dtos";
import {
  changeOperator,
  getOperatorChoice,
  getOperatorChoices,
  OperatorChoice,
} from "@views/playlists/operatorChoices.ts";
import { getOperatorText } from "@utils/displayDictionaries.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { stringRule } from "@views/playlists/testRules.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";
import { UTCDateTime } from "@root/dtos/UTCDateTime.ts";

const { Is, Contains, Starts, Greater, Less, Between } = OperatorDto;
const { Positive, Negative } = SignDto;

const DAY = 24 * 60 * 60 * 1000;
const DATE = "2020-01-01T00:00:00Z" as UTCDateTime;

const choice = (
  RuleType: RuleDto["RuleType"],
  Operator: OperatorDto,
  Sign = Positive,
): OperatorChoice => ({ RuleType, Operator, Sign });

const intRule = (Operator: OperatorDto, ValueB?: number): RuleDto => ({
  RuleType: "Int",
  Field: IntFieldsDto.Bpm,
  Operator,
  Sign: Positive,
  ValueA: 100,
  ValueB,
});

const dateRule = (Operator: OperatorDto = Is): RuleDto => ({
  RuleType: "Date",
  Field: DateFieldsDto.LastPlayed,
  Operator,
  Sign: Positive,
  ValueA: DATE,
  ValueB: undefined,
});

const timeSpanRule = (Sign = Positive): RuleDto => ({
  RuleType: "TimeSpan",
  Field: DateFieldsDto.LastPlayed,
  Operator: Between,
  Sign,
  ValueA: (14 * DAY) as TimeSpan,
});

/** What the dropdown for a rule's operator says for each choice */
const getOptionlabels = (ruleType: RuleDto["RuleType"]) =>
  getOperatorChoices(ruleType).map((x) =>
    getOperatorText(x.RuleType, x.Operator, x.Sign),
  );

describe("getOperatorChoices", () => {
  it("offers correct string rule operators", () => {
    expect(getOptionlabels("String")).toEqual([
      "is",
      "is not",
      "contains",
      "does not contain",
      "starts with",
      "does not start with",
      "ends with",
      "does not end with",
    ]);
  });

  it.each(["Int", "Rating"] as const)(
    "offers a %s rule number operators",
    (type) => {
      expect(getOptionlabels(type)).toEqual([
        "is",
        "is not",
        "is greater than",
        "is less than",
        "is in the range",
      ]);
    },
  );

  it("offers correct dictionary and playlist rules operators", () => {
    expect(getOptionlabels("Dictionary")).toEqual(["is", "is not"]);
    expect(getOptionlabels("Playlist")).toEqual(["is", "is not"]);
  });

  it("offers correct boolean rule operators", () => {
    expect(getOptionlabels("Boolean")).toEqual(["is true", "is false"]);
  });

  describe("for the fields that are dates or time spans", () => {
    const dateOperators = [
      "is",
      "is not",
      "is after",
      "is before",
      "is in the range",
    ];

    const timeSpanOperators = ["is in the last", "is not in the last"];

    it("offers date rules both date and timespan operators", () => {
      expect(getOptionlabels("Date")).toEqual([
        ...dateOperators,
        ...timeSpanOperators,
      ]);
    });

    // in iTunes both are in the same dropdown, and choosing one makes the rule that type
    it("offers timespan rules both date and timespan operators", () => {
      expect(getOptionlabels("TimeSpan")).toEqual([
        ...dateOperators,
        ...timeSpanOperators,
      ]);
    });

    it("offers ruletype, operator and sign that are all correctly matched", () => {
      expect(
        getOperatorChoices("Date").map((x) => [x.RuleType, x.Operator, x.Sign]),
      ).toEqual([
        ["Date", Is, Positive],
        ["Date", Is, Negative],
        ["Date", Greater, Positive],
        ["Date", Less, Positive],
        ["Date", Between, Positive],
        ["TimeSpan", Between, Positive],
        ["TimeSpan", Between, Negative],
      ]);
    });
  });

  it("never offers the same choice twice", () => {
    for (const type of ["String", "Int", "Dictionary", "Date"] as const) {
      const keys = getOperatorChoices(type).map(
        (x) => `${x.RuleType}:${x.Operator}:${x.Sign}`,
      );

      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe("getOperatorChoice", () => {
  it("is the type, operator and sign of the rule", () => {
    const rule: RuleDto = {
      RuleType: "String",
      Field: StringFieldsDto.Artist,
      Operator: Starts,
      Sign: Negative,
      ValueA: "a",
    };

    expect(getOperatorChoice(rule)).toEqual(choice("String", Starts, Negative));
  });

  it("has no sign against an operator that reads the same either way", () => {
    expect(getOperatorChoice({ ...intRule(Greater), Sign: Negative })).toEqual(
      choice("Int", Greater, Positive),
    );
  });

  it("keeps the sign of a time span rule, which can be against 'in the last'", () => {
    expect(getOperatorChoice(timeSpanRule(Negative))).toEqual(
      choice("TimeSpan", Between, Negative),
    );
  });
});

describe("changeOperator", () => {
  it("changes the operator and sign of a string rule, keeping its value", () => {
    const rule = stringRule("jazz");

    expect(changeOperator(rule, choice("String", Starts, Negative))).toEqual({
      ...rule,
      Operator: Starts,
      Sign: Negative,
    });
  });

  it("doesn't mutate the passed in rule", () => {
    const rule = stringRule("jazz");

    changeOperator(rule, choice("String", Is));

    expect(rule.Operator).toBe(Contains);
  });

  it("gives a range the first value as its second, as a range needs two", () => {
    expect(changeOperator(intRule(Is), choice("Int", Between))).toMatchObject({
      Operator: Between,
      ValueA: 100,
      ValueB: 100,
    });
  });

  it("keeps the second value that a number range has", () => {
    expect(
      changeOperator(intRule(Between, 200), choice("Int", Between)),
    ).toMatchObject({ ValueB: 200 });
  });

  it("removes the second value when it's no longer a range", () => {
    expect(
      changeOperator(intRule(Between, 200), choice("Int", Greater)),
    ).toMatchObject({ Operator: Greater, ValueA: 100, ValueB: undefined });
  });

  it("doesn't give a rule a second value that has none", () => {
    expect(
      changeOperator(stringRule("a"), choice("String", Is)),
    ).not.toHaveProperty("ValueB");

    expect(
      changeOperator(timeSpanRule(), choice("TimeSpan", Between, Negative)),
    ).not.toHaveProperty("ValueB");
  });

  it("can be changed to every choice that the type of rule is offered", () => {
    const rule = stringRule("a", StringFieldsDto.Genre);

    for (const offered of getOperatorChoices("String")) {
      expect(getOperatorChoice(changeOperator(rule, offered))).toEqual(offered);
    }
  });

  describe("between a date and a time span", () => {
    it("can switch to a timespan from a date", () => {
      const changed = changeOperator(
        dateRule(Greater),
        choice("TimeSpan", Between),
      );

      expect(changed).toMatchObject({
        RuleType: "TimeSpan",
        Field: DateFieldsDto.LastPlayed,
        Operator: Between,
        Sign: Positive,
      });
      expect(changed).not.toHaveProperty("ValueB");
    });

    it("starts the time span at a day, as 0 can't be stored by iTunes", () => {
      expect(
        changeOperator(dateRule(), choice("TimeSpan", Between)),
      ).toMatchObject({ ValueA: DAY });
    });

    it("can switch to a date from a timespan", () => {
      expect(
        changeOperator(timeSpanRule(), choice("Date", Greater)),
      ).toMatchObject({
        RuleType: "Date",
        Field: DateFieldsDto.LastPlayed,
        Operator: Greater,
        Sign: Positive,
        ValueB: undefined,
      });
    });

    it("doesn't keep the value of the original type", () => {
      const changed = changeOperator(timeSpanRule(), choice("Date", Is));

      expect(changed).not.toMatchObject({ ValueA: 14 * DAY });
    });

    it("only changes the operator when the type of rule is the same", () => {
      const rule = timeSpanRule();

      expect(
        changeOperator(rule, choice("TimeSpan", Between, Negative)),
      ).toEqual({ ...rule, Sign: Negative });
      expect(changeOperator(dateRule(), choice("Date", Less))).toMatchObject({
        RuleType: "Date",
        ValueA: DATE,
      });
    });
  });
});
