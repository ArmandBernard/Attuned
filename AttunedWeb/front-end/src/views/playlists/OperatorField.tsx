import {
  changeOperator,
  getOperatorChoice,
  getOperatorChoices,
  isSameChoice,
  OperatorChoice,
} from "@views/playlists/operatorChoices.ts";
import { getOperatorText } from "@utils/displayDictionaries.ts";
import { SelectField } from "@components/fields/SelectField.tsx";
import { RuleDto } from "@views/playlists/ruleDto.ts";

const choiceKey = ({ RuleType, Operator, Sign }: OperatorChoice) =>
  `${RuleType}:${Operator}:${Sign}`;

const choiceText = ({ RuleType, Operator, Sign }: OperatorChoice) =>
  getOperatorText(RuleType, Operator, Sign);

/** How the rule compares its field, which can be changed to any that the type of rule can have */
export function OperatorField({
  rule,
  onChange,
}: {
  rule: RuleDto;
  onChange: (rule: RuleDto) => void;
}) {
  const current = getOperatorChoice(rule);
  const choices = getOperatorChoices(rule.RuleType);
  // an operator that iTunes wrote but that isn't offered is kept, rather than shown as another
  const offered = choices.some((choice) => isSameChoice(choice, current))
    ? choices
    : [current, ...choices];

  if (offered.length < 2) {
    return choiceText(current);
  }

  return (
    <SelectField
      className="inline"
      value={choiceKey(current)}
      options={Object.fromEntries(
        offered.map((choice) => [choiceKey(choice), choiceText(choice)]),
      )}
      onChange={(e) => {
        const chosen = offered.find((x) => choiceKey(x) === e.target.value);

        if (chosen) {
          onChange(changeOperator(rule, chosen));
        }
      }}
    />
  );
}
