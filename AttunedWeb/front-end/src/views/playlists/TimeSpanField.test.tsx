import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DateFieldsDto, OperatorDto, SignDto, TimeSpanRuleDto } from "@dtos";
import { EditingContext } from "@utils/EditingContext.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";
import { TimeSpanField } from "@views/playlists/TimeSpanField.tsx";

afterEach(cleanup);

const DAY = 86_400_000;

const timeSpanRule = (ms: number): TimeSpanRuleDto => ({
  RuleType: "TimeSpan",
  Field: DateFieldsDto.DateAdded,
  Operator: OperatorDto.Between,
  Sign: SignDto.Positive,
  ValueA: ms as TimeSpan,
});

/** Holds the rule, as the editor does, so that what is emitted comes back as the rule */
function renderField(ms: number) {
  const onChange = vi.fn();

  function Host() {
    const [rule, setRule] = useState(timeSpanRule(ms));

    return (
      <EditingContext.Provider value={[true, () => {}]}>
        <TimeSpanField
          rule={rule}
          onChange={(r) => {
            onChange(r);
            setRule(r);
          }}
        />
      </EditingContext.Provider>
    );
  }

  render(<Host />);

  return {
    onChange,
    count: () => screen.getByRole<HTMLInputElement>("textbox"),
    unit: () => screen.getByRole<HTMLSelectElement>("combobox"),
  };
}

describe("TimeSpanField", () => {
  it("shows a time span in its largest whole unit", () => {
    const { count, unit } = renderField(14 * DAY);

    expect(count().value).toBe("2");
    expect(unit().value).toBe("week");
    expect(unit().selectedOptions[0].text).toBe("weeks");
  });

  it("emits milliseconds, not seconds", () => {
    const { count, onChange } = renderField(DAY);

    fireEvent.change(count(), { target: { value: "3" } });

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ ValueA: 3 * DAY }),
    );
  });

  it("keeps the unit when the number typed is also a whole number of a bigger one", () => {
    const { count, unit } = renderField(DAY);

    fireEvent.change(count(), { target: { value: "7" } });

    expect(count().value).toBe("7");
    expect(unit().value).toBe("day");
  });

  it("can be emptied without emitting anything, and never shows NaN", () => {
    const { count, onChange } = renderField(2 * DAY);

    fireEvent.change(count(), { target: { value: "" } });

    expect(count().value).toBe("");
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(["0", "-1", "1.5", "abc"])("doesn't emit %s", (typed) => {
    const { count, onChange } = renderField(DAY);

    fireEvent.change(count(), { target: { value: typed } });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("converts to the unit chosen, keeping the number", () => {
    const { unit, onChange } = renderField(2 * DAY);

    fireEvent.change(unit(), { target: { value: "week" } });

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ ValueA: 2 * 7 * DAY }),
    );
    expect(unit().value).toBe("week");
  });

  it("starts at days for a time span that isn't a whole number of any unit", () => {
    const { unit } = renderField(90_000);

    expect(unit().value).toBe("day");
  });
});
