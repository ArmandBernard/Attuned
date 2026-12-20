import { OperatorDto, SignDto } from "@dtos";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { operatorDictionary } from "@utils/displayDictionaries.ts";
import { newRuleFactories } from "@views/playlists/newRuleFactories.ts";

type RuleType = RuleDto["RuleType"];

export interface OperatorChoice {
  RuleType: RuleType;
  Operator: OperatorDto;
  Sign: SignDto;
}

const { Is, Contains, Starts, Ends, Greater, Less, Between } = OperatorDto;

const numberOperators = [Is, Greater, Less, Between];

/** The operators that iTunes can store for each type of rule, as ConjunctionValidator checks them */
const operatorsByRuleType: Record<RuleType, readonly OperatorDto[]> = {
  String: [Is, Contains, Starts, Ends],
  Int: numberOperators,
  Date: numberOperators,
  Rating: numberOperators,
  TimeSpan: [Between],
  Dictionary: [Is],
  Boolean: [Is],
  Playlist: [Is],
};

const compatibleRuleTypes = [["Date", "TimeSpan"]] as const;

const ruleTypesLike = (ruleType: RuleType): readonly RuleType[] =>
  compatibleRuleTypes.find((types) =>
    (types as readonly RuleType[]).includes(ruleType),
  ) ?? [ruleType];

/** Whether the operator reads differently when the rule is against it, so there is a choice for that too */
const hasNegative = (ruleType: RuleType, operator: OperatorDto) =>
  ruleType === "TimeSpan" || !!operatorDictionary[operator].negative;

/** Which operators can be used against a given ruletype. Includes compatible ruletypes */
export function getOperatorChoices(ruleType: RuleType): OperatorChoice[] {
  return ruleTypesLike(ruleType).flatMap((type) =>
    operatorsByRuleType[type].flatMap((Operator) => [
      { RuleType: type, Operator, Sign: SignDto.Positive },
      ...(hasNegative(type, Operator)
        ? [{ RuleType: type, Operator, Sign: SignDto.Negative }]
        : []),
    ]),
  );
}

/** The choice that a rule has, which has no sign when the operator reads the same either way */
export const getOperatorChoice = (rule: RuleDto): OperatorChoice => ({
  RuleType: rule.RuleType,
  Operator: rule.Operator,
  Sign: hasNegative(rule.RuleType, rule.Operator)
    ? rule.Sign
    : SignDto.Positive,
});

export const isSameChoice = (a: OperatorChoice, b: OperatorChoice) =>
  a.RuleType === b.RuleType && a.Operator === b.Operator && a.Sign === b.Sign;

/** Get a new rule with a change of operator. The RuleType can only be changed if those types are interchangeable. */
export function changeOperator(rule: RuleDto, choice: OperatorChoice): RuleDto {
  const { Operator, Sign } = choice;

  if (rule.RuleType === "Date" && choice.RuleType === "TimeSpan") {
    return { ...newRuleFactories.TimeSpan(rule.Field), Operator, Sign };
  }

  if (rule.RuleType === "TimeSpan" && choice.RuleType === "Date") {
    return withSecondValue(newRuleFactories.Date(rule.Field), Operator, Sign);
  }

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
