import { useState } from "react";
import { TextField } from "@components/fields/TextField.tsx";
import { SelectField } from "@components/fields/SelectField.tsx";
import { TimeSpanRuleDto } from "@dtos";
import {
  getTimeSpanUnits,
  TimeSpanUnit,
  timeSpanUnits,
} from "@utils/stringFormatters/timeSpanToUnitsString.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";

type UnitName = TimeSpanUnit["name"];

const day = timeSpanUnits.find((x) => x.name === "day")!;

/** The number being typed, which can be empty or half written, and the unit it is in */
interface Draft {
  count: string;
  unit: UnitName;
}

export function TimeSpanField({
  rule,
  onChange,
}: {
  rule: TimeSpanRuleDto;
  onChange: (rule: TimeSpanRuleDto) => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(rule.ValueA));

  const draftTimeSpan = toTimeSpan(draft);

  // Fix a desynced draft caused by a new value being passed in
  if (draftTimeSpan !== undefined && draftTimeSpan !== rule.ValueA) {
    setDraft(toDraft(rule.ValueA));
  }

  function change(next: Draft) {
    // always update the text
    setDraft(next);

    const timeSpan = toTimeSpan(next);

    // only onChange if valid timeSpan
    if (timeSpan !== undefined) {
      onChange({ ...rule, ValueA: timeSpan });
    }
  }

  return (
    <>
      <TextField
        className="inline max-w-16"
        inputMode="numeric"
        value={draft.count}
        onChange={(e) => change({ ...draft, count: e.target.value.trim() })}
        onBlur={() => {
          // reset invalid values
          if (toTimeSpan(draft) === undefined) {
            setDraft(toDraft(rule.ValueA));
          }
        }}
      />{" "}
      <SelectField
        className="inline"
        value={draft.unit}
        options={{
          day: "days",
          week: "weeks",
          month: "months",
        }}
        onChange={(e) => change({ ...draft, unit: e.target.value })}
      />
    </>
  );
}

const unitByName = (name: UnitName) =>
  timeSpanUnits.find((x) => x.name === name) ?? day;

function toTimeSpan({ count, unit }: Draft): TimeSpan | undefined {
  // iTunes only stores a whole number of units, and at least one
  if (!/^\d+$/.test(count) || Number(count) < 1) {
    return undefined;
  }

  return (Number(count) * unitByName(unit).seconds * 1000) as TimeSpan;
}

function toDraft(timeSpan: TimeSpan): Draft {
  const unit = getTimeSpanUnits(timeSpan) ?? day;

  return {
    count: String(timeSpan / (unit.seconds * 1000)),
    unit: unit.name,
  };
}
