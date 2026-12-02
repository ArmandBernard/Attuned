import {
  BooleanRuleDto,
  DictionaryFieldsDto,
  OperatorDto,
  SignDto,
} from "@dtos";
import { SelectField } from "@components/fields/SelectField.tsx";
import { timeSpanToTimeString } from "@utils/stringFormatters/timeSpanToTimeString.ts";
import { Rating } from "@root/dtos/Rating.ts";
import { RatingField } from "@components/fields/RatingField.tsx";
import { TextField } from "@components/fields/TextField.tsx";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import {
  iCloudStatusDictionary,
  locationDictionary,
  loveDictionary,
  mediaDictionary,
  ruleFieldDictionary,
  sentenceCaseDictionary,
} from "@utils/displayDictionaries.ts";

type ValueRule = Exclude<RuleDto, BooleanRuleDto>;

export function Rule({
  rule,
  onChange,
}: {
  rule: RuleDto;
  onChange: (rule: RuleDto) => void;
}) {
  return (
    <div className="flex-1">
      {sentenceFieldDictionary[rule.Field]}{" "}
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

function ValueRuleContents({
  rule,
  onChange,
}: {
  rule: ValueRule;
  onChange: (rule: ValueRule) => void;
}) {
  return (
    <>
      {GetValueRuleOperatorText(rule.Operator, rule.Sign)}{" "}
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

const GetValueRuleOperatorText = (operator: OperatorDto, sign: SignDto) => {
  switch (operator) {
    case OperatorDto.Is:
      return sign === SignDto.Positive ? "is" : "is not";
    case OperatorDto.Contains:
      return sign === SignDto.Positive ? "contains" : "does not contain";
    case OperatorDto.Starts:
      return sign === SignDto.Positive ? "starts with" : "does not start with";
    case OperatorDto.Ends:
      return sign === SignDto.Positive ? "ends with" : "does not end with";
    case OperatorDto.Greater:
      return "is greater than";
    case OperatorDto.Less:
      return "is less than";
    case OperatorDto.Between:
      return "is in the range";
    default:
      operator satisfies never;
  }
};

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

const DICTIONARY_OPTIONS: Record<
  DictionaryFieldsDto,
  Record<string, string>
> = {
  [DictionaryFieldsDto.MediaKind]: mediaDictionary,
  [DictionaryFieldsDto.Location]: locationDictionary,
  [DictionaryFieldsDto.iCloudStatus]: iCloudStatusDictionary,
  [DictionaryFieldsDto.Love]: loveDictionary,
  [DictionaryFieldsDto.AlbumLove]: loveDictionary,
};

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
      return (property === "A" ? rule.ValueA : rule.ValueB)?.toFixed(0);
    case "Dictionary":
      return property === "A" ? (
        <SelectField
          className="inline"
          value={rule.ValueA}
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
