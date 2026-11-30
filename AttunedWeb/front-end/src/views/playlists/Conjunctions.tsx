import { Dispatch, FunctionComponent, SetStateAction, useContext } from "react";
import { ConjunctionDto, ConjunctionTypeDto } from "@dtos";
import { Rule } from "./Rule.tsx";
import Button from "@components/Button.tsx";
import { resolveStateAction } from "@utils/resolveStateAction.ts";
import { EditingContext } from "@utils/EditingContext.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { defaultRule } from "@views/playlists/defaultRule.ts";

const hasRules = (conjunction: ConjunctionDto): boolean =>
  conjunction.Rules.length > 0 || conjunction.SubConjunctions.some(hasRules);

export const Conjunctions: FunctionComponent<{
  conjunction: ConjunctionDto;
  onChange: Dispatch<SetStateAction<ConjunctionDto>>;
  isRoot?: boolean;
}> = ({ conjunction, onChange, isRoot = true }) => {
  const [editing] = useContext(EditingContext);

  // iTunes nests the rules in groups, so only offer a button next to rules, or on the root when there are none yet
  const canAddRule =
    conjunction.Rules.length > 0 || (isRoot && !hasRules(conjunction));

  function handleAddRule() {
    onChange((prev) => ({
      ...prev,
      Rules: [...prev.Rules, defaultRule],
    }));
  }

  function handleAddSubConjunction() {
    onChange((prev) => ({
      ...prev,
      SubConjunctions: [
        ...prev.SubConjunctions,
        {
          Type: ConjunctionTypeDto.And,
          SubConjunctions: [],
          Rules: [defaultRule],
        },
      ],
    }));
  }

  function handleChangeRule(rule: RuleDto, index: number) {
    onChange((prev) => ({
      ...prev,
      Rules: prev.Rules.map((r, i) => (i === index ? rule : r)),
    }));
  }

  function handleChangeSubConjunction(
    action: SetStateAction<ConjunctionDto>,
    index: number,
  ) {
    onChange((prev) => ({
      ...prev,
      SubConjunctions: prev.SubConjunctions.map((c, j) =>
        j === index ? resolveStateAction(action, c) : c,
      ),
    }));
  }

  return (
    <div className="flex flex-col gap-2">
      {conjunction.Rules.length > 0 && (
        <>
          {conjunction.Type}
          <div className="flex flex-col gap-2">
            <ul className="flex flex-col gap-2">
              {conjunction.Rules.map((x, i) => (
                <li
                  key={i}
                  className="ml-8 border p-2 rounded-md border-text-color"
                >
                  <Rule
                    rule={x}
                    onChange={(rule) => handleChangeRule(rule, i)}
                  />
                </li>
              ))}
            </ul>

            {editing && canAddRule && (
              <Button
                className="ml-8"
                variant="secondary"
                onClick={handleAddRule}
              >
                Add rule
              </Button>
            )}
          </div>
        </>
      )}

      <ul className="flex flex-col gap-4">
        {conjunction.SubConjunctions.map((subConjunction, conjunctionIndex) => (
          <li key={conjunctionIndex} className={`${!isRoot ? "ml-8" : ""}`}>
            <Conjunctions
              conjunction={subConjunction}
              isRoot={false}
              onChange={(action) =>
                handleChangeSubConjunction(action, conjunctionIndex)
              }
            />
          </li>
        ))}
      </ul>
      {editing && canAddRule && (
        <Button
          className="ml-8"
          variant="secondary"
          onClick={handleAddSubConjunction}
        >
          Add subconjunction
        </Button>
      )}
    </div>
  );
};
