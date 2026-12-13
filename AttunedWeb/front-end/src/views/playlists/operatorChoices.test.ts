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
  ValueRule,
} from "@views/playlists/operatorChoices.ts";
import { stringRule } from "@views/playlists/testRules.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";

const { Is, Contains, Starts, Greater, Between } = OperatorDto;
const { Positive, Negative } = SignDto;

const choice = (Operator: OperatorDto, Sign = Positive) => ({ Operator, Sign });

const intRule = (Operator: OperatorDto, ValueB?: number): ValueRule => ({
  RuleType: "Int",
  Field: IntFieldsDto.Bpm,
  Operator,
  Sign: Positive,
  ValueA: 100,
  ValueB,
});

describe("changeOperator", () => {
  it("changes the operator and sign of a string rule, keeping its value", () => {
    const rule = stringRule("jazz") as ValueRule;

    expect(changeOperator(rule, choice(Starts, Negative))).toEqual({
      ...rule,
      Operator: Starts,
      Sign: Negative,
    });
  });

  it("doesn't mutate the passed in rule", () => {
    const rule = stringRule("jazz") as ValueRule;

    changeOperator(rule, choice(Is));

    expect(rule.Operator).toBe(Contains);
  });

  it("gives a range the first value as its second, as a range needs two", () => {
    expect(changeOperator(intRule(Is), choice(Between))).toMatchObject({
      Operator: Between,
      ValueA: 100,
      ValueB: 100,
    });
  });

  it("keeps the second value that a number range has", () => {
    expect(
      changeOperator(intRule(Between, 200), choice(Between)),
    ).toMatchObject({ ValueB: 200 });
  });

  it("removes the second value when it's no longer a range", () => {
    expect(
      changeOperator(intRule(Between, 200), choice(Greater)),
    ).toMatchObject({ Operator: Greater, ValueA: 100, ValueB: undefined });
  });

  it("doesn't give a rule a second value that has none", () => {
    expect(
      changeOperator(stringRule("a") as ValueRule, choice(Is)),
    ).not.toHaveProperty("ValueB");

    const timeSpan: ValueRule = {
      RuleType: "TimeSpan",
      Field: DateFieldsDto.DateAdded,
      Operator: Between,
      Sign: Positive,
      ValueA: 14 as TimeSpan,
    };
    expect(changeOperator(timeSpan, choice(Between))).not.toHaveProperty(
      "ValueB",
    );
  });

  it("can be changed to every choice that the type of rule is offered", () => {
    const rule = stringRule("a", StringFieldsDto.Genre) as ValueRule;

    for (const offered of getOperatorChoices("String")) {
      expect(getOperatorChoice(changeOperator(rule, offered))).toEqual(offered);
    }
  });
});
