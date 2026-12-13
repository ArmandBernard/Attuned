import { BooleanRuleDto, OperatorDto, SignDto } from "@dtos";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { operatorDictionary } from "@utils/displayDictionaries.ts";

export type ValueRule = Exclude<RuleDto, BooleanRuleDto>;

/** What a rule says about its field: how it compares it, and whether it is for the comparison or against it */
export interface OperatorChoice {
  Operator: OperatorDto;
  Sign: SignDto;
}

const { Is, Contains, Starts, Ends, Greater, Less, Between } = OperatorDto;

const numberOperators = [Is, Greater, Less, Between];

/** The operators that iTunes can store for each type of rule, as ConjunctionValidator checks them */
const operatorsByRuleType: Record<
  ValueRule["RuleType"],
  readonly OperatorDto[]
> = {
  String: [Is, Contains, Starts, Ends],
  Int: numberOperators,
  Date: numberOperators,
  Rating: numberOperators,
  TimeSpan: [Between], // "in the last" is stored as a range
  Dictionary: [Is],
  Playlist: [Is],
};

/** Each operator that a type of rule can have, with a choice against it too where that reads differently */
export function getOperatorChoices(
  ruleType: ValueRule["RuleType"],
): OperatorChoice[] {
  return operatorsByRuleType[ruleType].flatMap((Operator) => [
    { Operator, Sign: SignDto.Positive },
    ...(operatorDictionary[Operator].negative
      ? [{ Operator, Sign: SignDto.Negative }]
      : []),
  ]);
}

/** The choice that a rule has, which has no sign when the operator reads the same either way */
export const getOperatorChoice = (rule: ValueRule): OperatorChoice => ({
  Operator: rule.Operator,
  Sign: operatorDictionary[rule.Operator].negative
    ? rule.Sign
    : SignDto.Positive,
});

export const isSameChoice = (a: OperatorChoice, b: OperatorChoice) =>
  a.Operator === b.Operator && a.Sign === b.Sign;

/**
 * Changes how a rule compares its field. A range needs a second value, and any other operator doesn't have one, so
 * that is added and removed as the operator changes.
 */
export function changeOperator(
  rule: ValueRule,
  { Operator, Sign }: OperatorChoice,
): ValueRule {
  switch (rule.RuleType) {
    case "Date":
    case "Int":
    case "Rating":
      return withSecondValue(rule, Operator, Sign);
    default:
      return { ...rule, Operator, Sign };
  }
}

function withSecondValue<
  TRule extends {
    Operator: OperatorDto;
    Sign: SignDto;
    ValueA: unknown;
    ValueB: unknown;
  },
>(rule: TRule, Operator: OperatorDto, Sign: SignDto): TRule {
  return {
    ...rule,
    Operator,
    Sign,
    // a range starts as just the first value, which is the same type as the second
    ValueB:
      Operator === OperatorDto.Between
        ? (rule.ValueB ?? rule.ValueA)
        : undefined,
  };
}
