import { Dispatch, FunctionComponent, SetStateAction, useContext } from "react";
import { ConjunctionDto, ConjunctionTypeDto } from "@dtos";
import { Rule } from "./Rule.tsx";
import Button from "@components/Button.tsx";
import { resolveStateAction } from "@utils/resolveStateAction.ts";
import { EditingContext } from "@utils/EditingContext.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { defaultRule } from "@views/playlists/defaultRule.ts";
import { SelectField } from "@components/fields/SelectField.tsx";

const hasRules = (conjunction: ConjunctionDto): boolean =>
  conjunction.Rules.length > 0 || conjunction.SubConjunctions.some(hasRules);

export const Conjunctions: FunctionComponent<{
  conjunction: ConjunctionDto;
  onChange: Dispatch<SetStateAction<ConjunctionDto>>;
  isRoot: boolean;
  onDelete?: () => void;
}> = ({ conjunction, onChange, onDelete, isRoot }) => {
  const [editing] = useContext(EditingContext);

  function handleChangeType(conjunctionType: ConjunctionTypeDto) {
    onChange((prev) => ({
      ...prev,
      Type: conjunctionType,
    }));
  }

  function handleAddRule(buttonIndex: number) {
    onChange((prev) => ({
      ...prev,
      Rules: [
        ...prev.Rules.slice(0, buttonIndex + 1),
        defaultRule,
        ...prev.Rules.slice(buttonIndex + 1),
      ],
    }));
  }

  function handleDeleteRule(buttonIndex: number) {
    const remaining = {
      ...conjunction,
      Rules: conjunction.Rules.filter((_, index) => index !== buttonIndex),
    };

    if (onDelete && !hasRules(remaining)) {
      onDelete();
      return;
    }

    onChange((prev) => ({
      ...prev,
      Rules: prev.Rules.filter((_, index) => index !== buttonIndex),
    }));
  }

  function handleDeleteSubConjunction(index: number) {
    onChange((prev) => ({
      ...prev,
      SubConjunctions: prev.SubConjunctions.filter((_, j) => j !== index),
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
      {!isRoot && (
        <div className="flex gap-2 items-baseline">
          <div className="flex-1">
            <SelectField
              value={conjunction.Type}
              options={ConjunctionTypeDto}
              onChange={(e) => handleChangeType(e.target.value)}
            />
          </div>
          {editing && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => onDelete && onDelete()}
              >
                Delete
              </Button>
            </div>
          )}
        </div>
      )}
      {/* a group's contents are indented under its header. The root has no header, so nothing to indent under */}
      <div className={`flex flex-col gap-2 ${isRoot ? "" : "ml-8"}`}>
        {conjunction.Rules.length > 0 && (
          <ul className="flex flex-col gap-2">
            {conjunction.Rules.map((rule, ruleIndex) => (
              <li
                key={ruleIndex}
                className="border p-2 rounded-md border-text-color flex items-baseline gap-2"
              >
                <Rule
                  rule={rule}
                  onChange={(rule) => handleChangeRule(rule, ruleIndex)}
                />
                {editing && (
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => handleDeleteRule(ruleIndex)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
                {editing && (
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => handleAddRule(ruleIndex)}
                    >
                      Add rule
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {conjunction.SubConjunctions.length > 0 && (
          <ul className="flex flex-col gap-4">
            {conjunction.SubConjunctions.map(
              (subConjunction, conjunctionIndex) => (
                <li key={conjunctionIndex}>
                  <Conjunctions
                    conjunction={subConjunction}
                    isRoot={false}
                    onChange={(action) =>
                      handleChangeSubConjunction(action, conjunctionIndex)
                    }
                    onDelete={() =>
                      handleDeleteSubConjunction(conjunctionIndex)
                    }
                  />
                </li>
              ),
            )}
          </ul>
        )}
        {/* rules are added next to other rules, so with none left there is nothing to add one next to. Other groups
            remove themselves when they run out of rules. */}
        {isRoot && editing && !hasRules(conjunction) && (
          <Button
            className="self-start"
            variant="secondary"
            onClick={() =>
              onChange((prev) => ({ ...prev, Rules: [defaultRule] }))
            }
          >
            Add rule
          </Button>
        )}
        {editing && (
          <Button
            className="self-start"
            variant="secondary"
            onClick={handleAddSubConjunction}
          >
            Add subconjunction
          </Button>
        )}
      </div>
    </div>
  );
};
