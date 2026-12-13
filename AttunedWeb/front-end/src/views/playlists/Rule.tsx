import { BooleanRuleDto, OperatorDto } from "@dtos";
import { SelectField } from "@components/fields/SelectField.tsx";
import { timeSpanToTimeString } from "@utils/stringFormatters/timeSpanToTimeString.ts";
import { Rating } from "@root/dtos/Rating.ts";
import { RatingField } from "@components/fields/RatingField.tsx";
import { TextField } from "@components/fields/TextField.tsx";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import {
  ruleFieldDictionary,
  sentenceCaseDictionary,
} from "@utils/displayDictionaries.ts";
import { DICTIONARY_OPTIONS } from "@views/playlists/dictionaryOptions.ts";
import { changeRule } from "@views/playlists/changeRule.ts";
import { ValueRule } from "@views/playlists/operatorChoices.ts";
import { OperatorField } from "@views/playlists/OperatorField.tsx";

export function Rule({
  rule,
  onChange,
}: {
  rule: RuleDto;
  onChange: (rule: RuleDto) => void;
}) {
  return (
    <div className="flex-1">
      <SelectField
        className="inline"
        value={rule.Field}
        options={sentenceFieldDictionary}
        onChange={(e) => onChange(changeRule(rule, e.target.value))}
      />{" "}
      {rule.RuleType === "Boolean" ? (
        BooleanRuleText(rule)
      ) : (
        <ValueRuleContents rule={rule} onChange={onChange} />
      )}
    </div>
  );
}

const BooleanRuleText = (rule: BooleanRuleDto) =>
  rule.Sign === "Positive" ? "is true" : "is false";

const isTwoValueOperator = (operator: OperatorDto) => {
  switch (operator) {
    case OperatorDto.Between:
      return true;
    case OperatorDto.Is:
    case OperatorDto.Contains:
    case OperatorDto.Starts:
    case OperatorDto.Ends:
    case OperatorDto.Greater:
    case OperatorDto.Less:
      return false;
    default:
      operator satisfies never;
  }
};

function ValueRuleContents({
  rule,
  onChange,
}: {
  rule: ValueRule;
  onChange: (rule: ValueRule) => void;
}) {
  return (
    <>
      <OperatorField rule={rule} onChange={onChange} />{" "}
      <ValueEditor rule={rule} property="A" onChange={onChange} />
      {isTwoValueOperator(rule.Operator) && (
        <>
          {" "}
          and <ValueEditor rule={rule} property="B" onChange={onChange} />
        </>
      )}
    </>
  );
}

const sentenceFieldDictionary: Record<RuleDto["Field"], string> = {
  ...sentenceCaseDictionary(ruleFieldDictionary),
  iCloudStatus: "iCloud status",
};

function ValueEditor({
  rule,
  property,
  onChange,
}: {
  rule: ValueRule;
  property: "A" | "B";
  onChange: (rule: ValueRule) => void;
}) {
  switch (rule.RuleType) {
    case "Date": {
      const value = property === "A" ? rule.ValueA : rule.ValueB;
      return value && new Date(value).toLocaleDateString();
    }
    case "TimeSpan":
      return property === "A" ? timeSpanToTimeString(rule.ValueA) : undefined;
    case "Rating": {
      const value = property === "A" ? rule.ValueA : rule.ValueB;
      return (
        <RatingField
          value={value as Rating}
          onChange={(rating) =>
            onChange({
              ...rule,
              ...(property === "A" ? { ValueA: rating } : { ValueB: rating }),
            })
          }
        />
      );
    }
    case "Int":
      return (
        <TextField
          className="inline max-w-32"
          value={(property === "A" ? rule.ValueA : rule.ValueB)?.toFixed(0)}
          onChange={(e) => {
            if (property === "A") {
              onChange({
                ...rule,
                ValueA: e.target.value as unknown as number,
              });
            } else {
              onChange({
                ...rule,
                ValueA: e.target.value as unknown as number,
              });
            }
          }}
        />
      );
    case "Dictionary":
      return property === "A" ? (
        <SelectField
          className="inline"
          value={rule.ValueA}
          inputMode="numeric"
          options={DICTIONARY_OPTIONS[rule.Field]}
          onChange={(e) => onChange({ ...rule, ValueA: e.target.value })}
        />
      ) : undefined;
    case "Playlist":
    case "String":
      return property === "A" ? (
        <TextField
          className="inline"
          value={rule.ValueA}
          onChange={(e) => onChange({ ...rule, ValueA: e.target.value })}
        />
      ) : undefined;
    default:
      rule satisfies never;
  }
}
