import { RuleDto } from "@views/playlists/ruleDto.ts";
import { newRuleFactories } from "@views/playlists/newRuleFactories.ts";
import { ruleTypeFieldDictionary } from "@utils/ruleTypeFieldDictionary.ts";
import { getEnumKeys } from "@utils/getEnumKeys.ts";

/**
 * Changes the field of a rule. If the new field is of the same rule type, the rule's
 * operator and values are kept; otherwise a fresh rule of the new type is created.
 */
export function changeRule(
  prevRule: RuleDto,
  newField: RuleDto["Field"],
): RuleDto {
  if (fieldBelongsToRuleType<typeof prevRule>(prevRule.RuleType, newField)) {
    return withField(prevRule, newField);
  }

  // getRuleType gives the type that newField belongs to, which the compiler can't see either
  const create = newRuleFactories[getRuleType(newField)] as (
    field: RuleDto["Field"],
  ) => RuleDto;

  return create(newField);
}

function fieldBelongsToRuleType<TRule extends RuleDto>(
  ruleType: TRule["RuleType"],
  field: RuleDto["Field"],
): field is TRule["Field"] {
  return Object.values(ruleTypeFieldDictionary[ruleType]).includes(field);
}

/**
 * Finds the rule type for a field. TimeSpan rules share their fields with Date rules,
 * so a field is never *inferred* to be a TimeSpan rule.
 */
function getRuleType(field: RuleDto["Field"]): RuleDto["RuleType"] {
  const ruleType = getEnumKeys(ruleTypeFieldDictionary).find((type) =>
    fieldBelongsToRuleType(type, field),
  );

  if (!ruleType) {
    throw new Error(`No rule type found for field ${field}`);
  }

  return ruleType;
}

const withField = <TRule extends RuleDto>(
  rule: TRule,
  field: TRule["Field"],
): TRule => ({ ...rule, Field: field });
