import { BooleanRuleDto, OperatorDto } from "@dtos";
import { SelectField } from "@components/fields/SelectField.tsx";
import { timeSpanToUnitsString } from "@utils/stringFormatters/timeSpanToUnitsString.ts";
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
      <OperatorField rule={rule} onChange={onChange} />{" "}
      {rule.RuleType !== "Boolean" && (
        <>
          <ValueField rule={rule} property="A" onChange={onChange} />
          {isTwoValueRule(rule) && (
            <>
              {" "}
              and <ValueField rule={rule} property="B" onChange={onChange} />
            </>
          )}
        </>
      )}
    </div>
  );
}

const isTwoValueRule = (rule: RuleDto) => {
  const { Operator, RuleType } = rule;

  switch (Operator) {
    case OperatorDto.Between:
      /* timespans are stored as ranges, but have only one value */
      return RuleType !== "TimeSpan";
    case OperatorDto.Is:
    case OperatorDto.Contains:
    case OperatorDto.Starts:
    case OperatorDto.Ends:
    case OperatorDto.Greater:
    case OperatorDto.Less:
      return false;
    default:
      Operator satisfies never;
  }
};

const sentenceFieldDictionary: Record<RuleDto["Field"], string> = {
  ...sentenceCaseDictionary(ruleFieldDictionary),
  iCloudStatus: "iCloud status",
};

type ValueRule = Exclude<RuleDto, BooleanRuleDto>;

function ValueField({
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
      return property === "A" ? timeSpanToUnitsString(rule.ValueA) : undefined;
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
