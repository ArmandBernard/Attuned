import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DateFieldsDto, IntFieldsDto, OperatorDto, SignDto } from "@dtos";
import { Rule } from "@views/playlists/Rule.tsx";
import { EditingContext } from "@utils/EditingContext.ts";
import { RuleDto } from "@views/playlists/ruleDto.ts";
import { stringRule } from "@views/playlists/testRules.ts";
import { TimeSpan } from "@root/dtos/TimeSpan.ts";

afterEach(cleanup);

function renderRule(rule: RuleDto, editing = true) {
  const onChange = vi.fn();

  const result = render(
    <EditingContext.Provider value={[editing, () => {}]}>
      <Rule rule={rule} onChange={onChange} />
    </EditingContext.Provider>,
  );

  return { ...result, onChange };
}

/** The dropdowns of the rule, which are the field, then the operator if it can be changed */
const dropdowns = () => screen.queryAllByRole<HTMLSelectElement>("combobox");

const labels = (select: HTMLSelectElement) =>
  Array.from(select.options).map((o) => o.text);

describe("Rule operator", () => {
  it("is a dropdown of how a string rule can compare, when editing", () => {
    renderRule(stringRule("jazz"));

    const [, operator] = dropdowns();
    expect(labels(operator)).toEqual([
      "is",
      "is not",
      "contains",
      "does not contain",
      "starts with",
      "does not start with",
      "ends with",
      "does not end with",
    ]);
    expect(operator.selectedOptions[0].text).toBe("contains");
  });

  it("shows the sign of the rule in what is selected", () => {
    renderRule({ ...stringRule("jazz"), Sign: SignDto.Negative });

    expect(dropdowns()[1].selectedOptions[0].text).toBe("does not contain");
  });

  it("changes the operator and sign of the rule when another is chosen", () => {
    const { onChange } = renderRule(stringRule("jazz"));

    fireEvent.change(dropdowns()[1], {
      target: { value: `String:${OperatorDto.Starts}:${SignDto.Negative}` },
    });

    expect(onChange).toHaveBeenCalledWith({
      ...stringRule("jazz"),
      Operator: OperatorDto.Starts,
      Sign: SignDto.Negative,
    });
  });

  it("is only text when not editing", () => {
    renderRule({ ...stringRule("jazz"), Sign: SignDto.Negative }, false);

    expect(dropdowns()).toHaveLength(0);
    expect(screen.getByText("does not contain")).toBeTruthy();
  });

  it("gives a number rule a range with two values when chosen", () => {
    const { onChange } = renderRule({
      RuleType: "Int",
      Field: IntFieldsDto.Bpm,
      Operator: OperatorDto.Is,
      Sign: SignDto.Positive,
      ValueA: 100,
      ValueB: undefined,
    });

    fireEvent.change(dropdowns()[1], {
      target: { value: `Int:${OperatorDto.Between}:${SignDto.Positive}` },
    });

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        Operator: OperatorDto.Between,
        ValueA: 100,
        ValueB: 100,
      }),
    );
  });

  it("lets a time span rule be changed to a date rule, and says in the last", () => {
    renderRule({
      RuleType: "TimeSpan",
      Field: DateFieldsDto.DateAdded,
      Operator: OperatorDto.Between,
      Sign: SignDto.Positive,
      ValueA: (14 * 86_400_000) as TimeSpan,
    });

    const operator = dropdowns()[1];
    expect(operator.selectedOptions[0].text).toBe("is in the last");
    expect(labels(operator)).toContain("is after");
    expect(screen.getByDisplayValue("2")).toBeTruthy();
    expect(screen.getByDisplayValue("weeks")).toBeTruthy();
    expect(screen.queryByText(/ and /)).toBeNull();
  });

  it("changes a date rule to a time span rule when in the last is chosen", () => {
    const { onChange } = renderRule({
      RuleType: "Date",
      Field: DateFieldsDto.DateAdded,
      Operator: OperatorDto.Greater,
      Sign: SignDto.Positive,
      ValueA: "2020-01-01T00:00:00Z" as never,
      ValueB: undefined,
    });

    fireEvent.change(dropdowns()[1], {
      target: { value: `TimeSpan:${OperatorDto.Between}:${SignDto.Negative}` },
    });

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        RuleType: "TimeSpan",
        Field: DateFieldsDto.DateAdded,
        Sign: SignDto.Negative,
      }),
    );
  });

  it("is a dropdown for a boolean rule, which is true or false", () => {
    renderRule({
      RuleType: "Boolean",
      Field: "HasArtwork" as never,
      Operator: OperatorDto.Is,
      Sign: SignDto.Positive,
    });

    expect(dropdowns()[1].selectedOptions[0].text).toBe("is true");
    expect(labels(dropdowns()[1])).toEqual(["is true", "is false"]);
  });

  it("keeps an operator that iTunes wrote but that isn't offered", () => {
    renderRule({
      RuleType: "Dictionary",
      Field: "Love" as never,
      // iTunes can store these as a range, but the dialog only offers is and is not
      Operator: OperatorDto.Between,
      Sign: SignDto.Positive,
      ValueA: "Loved",
    });

    const operator = dropdowns()[1];
    expect(operator.selectedOptions[0].text).toBe("is in the range");
    expect(labels(operator)).toEqual(["is in the range", "is", "is not"]);
  });
});
