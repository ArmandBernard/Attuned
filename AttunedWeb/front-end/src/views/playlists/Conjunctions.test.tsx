import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { ConjunctionDto, ConjunctionTypeDto } from "@dtos";
import { Conjunctions } from "@views/playlists/Conjunctions.tsx";
import { EditingContext } from "@utils/EditingContext.ts";
import { group, stringRule } from "@views/playlists/testRules.ts";

afterEach(cleanup);

const { And, Or } = ConjunctionTypeDto;

/** The rules, kept in state as in the dialog, so that changes to them show */
function Harness({ initial }: { initial: ConjunctionDto }) {
  const [conjunction, setConjunction] = useState(initial);

  return (
    <Conjunctions
      conjunction={conjunction}
      onChange={setConjunction}
      isRoot={true}
    />
  );
}

function renderRules(initial: ConjunctionDto, editing = true) {
  return render(
    <EditingContext.Provider value={[editing, () => {}]}>
      <Harness initial={initial} />
    </EditingContext.Provider>,
  );
}

const rules = (...values: string[]) => values.map((value) => stringRule(value));

/** The value of each of the rules, in the order that they are shown, which is how rules are told apart */
const values = () =>
  screen.queryAllByRole<HTMLInputElement>("textbox").map((x) => x.value);

const button = (name: string, index = 0) =>
  screen.getAllByRole("button", { name })[index];

const buttons = (name: string) => screen.queryAllByRole("button", { name });

/** The buttons of the row of the rule that has the value */
const row = (value: string) =>
  within(
    screen
      .getAllByRole<HTMLInputElement>("textbox")
      .find((x) => x.value === value)!
      .closest("li")!,
  );

/** The dropdown for the type of a group that is within another. The root doesn't have one. */
const typeSelects = () =>
  screen
    .queryAllByRole<HTMLSelectElement>("combobox")
    .filter((select) => Array.from(select.options).some((o) => o.value === Or));

/** The buttons in the line of a group that is within another */
const header = (select: HTMLSelectElement) =>
  within(select.parentElement!.parentElement!);

describe("Conjunctions when not editing", () => {
  it("shows the rules, with nothing to change them", () => {
    renderRules(group(And, rules("a", "b")), false);

    expect(screen.getByText("a")).toBeTruthy();
    expect(screen.getByText("b")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
  });

  it("shows the type of a group within another as text", () => {
    renderRules(group(And, [], [group(Or, rules("a"))]), false);

    expect(screen.getByText("Or")).toBeTruthy();
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  });
});

describe("Conjunctions rules", () => {
  it("has a delete and add button for each rule when editing", () => {
    renderRules(group(And, rules("a", "b")));

    expect(buttons("Delete")).toHaveLength(2);
    expect(buttons("Add rule")).toHaveLength(2);
  });

  it("has no type for the root, as the header has it", () => {
    renderRules(group(And, rules("a")));

    expect(typeSelects()).toHaveLength(0);
  });

  it("changes a rule", () => {
    renderRules(group(And, rules("a", "b")));

    fireEvent.change(screen.getAllByRole("textbox")[1], {
      target: { value: "changed" },
    });

    expect(values()).toEqual(["a", "changed"]);
  });

  it("adds a rule after the one whose button is pressed", () => {
    renderRules(group(And, rules("a", "b")));

    fireEvent.click(row("a").getByRole("button", { name: "Add rule" }));

    expect(values()).toEqual(["a", "", "b"]);
  });

  it("adds a rule at the end from the last rule", () => {
    renderRules(group(And, rules("a", "b")));

    fireEvent.click(row("b").getByRole("button", { name: "Add rule" }));

    expect(values()).toEqual(["a", "b", ""]);
  });

  it("deletes the rule whose button is pressed", () => {
    renderRules(group(And, rules("a", "b", "c")));

    fireEvent.click(row("b").getByRole("button", { name: "Delete" }));

    expect(values()).toEqual(["a", "c"]);
  });
});

describe("Conjunctions with no rules left", () => {
  // Without a rule there is no row to add one next to
  it("offers to add a rule when the last rule is deleted", () => {
    renderRules(group(And, rules("a")));

    fireEvent.click(button("Delete"));

    expect(values()).toEqual([]);
    expect(buttons("Add rule")).toHaveLength(1);
  });

  it("adds a rule from that button, which then goes", () => {
    renderRules(group(And));

    fireEvent.click(button("Add rule"));

    expect(values()).toEqual([""]);
    expect(buttons("Add rule")).toHaveLength(1);
    expect(buttons("Delete")).toHaveLength(1);
  });

  it("doesn't offer it when there are rules", () => {
    renderRules(group(And, rules("a")));

    // the one on the row of the rule is the only one
    expect(buttons("Add rule")).toHaveLength(1);
    expect(row("a").getByRole("button", { name: "Add rule" })).toBeTruthy();
  });

  it("doesn't offer it when it's in groups that have rules", () => {
    renderRules(group(And, [], [group(And, rules("a"))]));

    expect(buttons("Add rule")).toHaveLength(1);
    expect(row("a").getByRole("button", { name: "Add rule" })).toBeTruthy();
  });

  it("can still add a group when there are no rules", () => {
    renderRules(group(And));

    expect(buttons("Add subconjunction")).toHaveLength(1);
  });

  it("doesn't offer it when not editing", () => {
    renderRules(group(And), false);

    expect(buttons("Add rule")).toHaveLength(0);
  });
});

describe("Conjunctions groups", () => {
  it("shows the type of a group, and lets it be changed", () => {
    renderRules(group(And, rules("a"), [group(And, rules("b"))]));

    const [select] = typeSelects();
    expect(select.value).toBe(And);

    fireEvent.change(select, { target: { value: Or } });

    expect(typeSelects()[0].value).toBe(Or);
    expect(values()).toEqual(["a", "b"]);
  });

  it("adds a group with the default rule", () => {
    renderRules(group(And, rules("a")));

    fireEvent.click(button("Add subconjunction"));

    expect(values()).toEqual(["a", ""]);
    expect(typeSelects()).toHaveLength(1);
  });

  it("adds groups to the end of the groups", () => {
    renderRules(group(And, [], [group(Or, rules("a"))]));

    fireEvent.click(buttons("Add subconjunction").at(-1)!);

    expect(values()).toEqual(["a", ""]);
    expect(typeSelects().map((s) => s.value)).toEqual([Or, And]);
  });

  it("deletes a group with the button in its header", () => {
    renderRules(
      group(And, [], [group(Or, rules("a")), group(And, rules("b"))]),
    );

    fireEvent.click(
      header(typeSelects()[0]).getByRole("button", { name: "Delete" }),
    );

    expect(values()).toEqual(["b"]);
    expect(typeSelects()).toHaveLength(1);
  });

  it("deletes a group when its last rule is deleted", () => {
    renderRules(
      group(And, [], [group(Or, rules("a")), group(And, rules("b"))]),
    );

    fireEvent.click(row("a").getByRole("button", { name: "Delete" }));

    expect(values()).toEqual(["b"]);
    expect(typeSelects()).toHaveLength(1);
  });

  it("keeps a group when a rule other than the last is deleted", () => {
    renderRules(group(And, [], [group(Or, rules("a", "b"))]));

    fireEvent.click(row("a").getByRole("button", { name: "Delete" }));

    expect(values()).toEqual(["b"]);
    expect(typeSelects()).toHaveLength(1);
  });

  it("keeps a group that has groups with rules when its own last rule is deleted", () => {
    renderRules(
      group(And, [], [group(Or, rules("a"), [group(And, rules("b"))])]),
    );

    fireEvent.click(row("a").getByRole("button", { name: "Delete" }));

    expect(values()).toEqual(["b"]);
    expect(typeSelects()).toHaveLength(2);
  });

  it("only deletes the group that the rule is in, not the ones around it", () => {
    renderRules(
      group(And, rules("a"), [group(Or, rules("b"), [group(And, rules("c"))])]),
    );

    fireEvent.click(row("c").getByRole("button", { name: "Delete" }));

    expect(values()).toEqual(["a", "b"]);
    expect(typeSelects()).toHaveLength(1);
  });

  // Groups could only be added to the root, so a group couldn't have a group within it
  it("adds a group within a group", () => {
    renderRules(group(And, [], [group(Or, rules("a"))]));

    // the one within the group comes first, as the root's is after all of its groups
    fireEvent.click(button("Add subconjunction", 0));

    expect(values()).toEqual(["a", ""]);
    expect(typeSelects().map((s) => s.value)).toEqual([Or, And]);

    // and the new group is within the first, not beside it
    const [outer, inner] = typeSelects();
    expect(outer.closest("li")!.contains(inner)).toBe(true);
  });

  it("has an add group button for every group when editing", () => {
    renderRules(
      group(And, [], [group(Or, rules("a")), group(And, rules("b"))]),
    );

    expect(buttons("Add subconjunction")).toHaveLength(3);
  });
});

describe("Conjunctions indentation", () => {
  const indents = (container: HTMLElement) =>
    container.querySelectorAll(".ml-8").length;

  it("doesn't indent the root, which has nothing above it to indent under", () => {
    const { container } = renderRules(group(And, rules("a", "b")));

    expect(indents(container)).toBe(0);
  });

  it("indents the contents of a group once", () => {
    const { container } = renderRules(
      group(And, rules("a"), [group(Or, rules("b", "c"))]),
    );

    expect(indents(container)).toBe(1);
  });

  it("indents each level of groups once", () => {
    const { container } = renderRules(
      group(And, [], [group(Or, rules("a"), [group(And, rules("b"))])]),
    );

    expect(indents(container)).toBe(2);
  });
});
