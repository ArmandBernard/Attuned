import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SelectField } from "@components/fields/SelectField.tsx";
import { EditingContext } from "@utils/EditingContext.ts";

afterEach(cleanup);

const options = { tvShows: "TV shows", music: "music" };

function renderField(
  editing: boolean,
  props: Partial<Parameters<typeof SelectField<string>>[0]> = {},
) {
  return render(
    <EditingContext.Provider value={[editing, () => {}]}>
      <SelectField
        value="tvShows"
        options={options}
        onChange={vi.fn()}
        {...props}
      />
    </EditingContext.Provider>,
  );
}

describe("SelectField when not editing", () => {
  it("shows the label of the value, not the value", () => {
    renderField(false);

    expect(screen.getByText("TV shows")).toBeTruthy();
    expect(screen.queryByText("tvShows")).toBeNull();
  });

  it("is not a select", () => {
    renderField(false);

    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("shows the value when the options are a list of values", () => {
    renderField(false, { value: "b", options: ["a", "b"] });

    expect(screen.getByText("b")).toBeTruthy();
  });

  it("shows nothing when there is no value", () => {
    const { container } = renderField(false, { value: undefined });

    expect(container.textContent).toBe("");
  });

  it("shows nothing for a value that isn't an option", () => {
    const { container } = renderField(false, { value: "nope" });

    expect(container.textContent).toBe("");
  });
});

describe("SelectField when editing", () => {
  it("offers the labels of the options", () => {
    renderField(true);

    const labels = screen.getAllByRole("option").map((o) => o.textContent);
    expect(labels).toEqual(["TV shows", "music"]);
  });

  it("uses the values as the values of the options", () => {
    renderField(true);

    const values = screen
      .getAllByRole<HTMLOptionElement>("option")
      .map((o) => o.value);
    expect(values).toEqual(["tvShows", "music"]);
  });

  it("selects the value", () => {
    renderField(true, { value: "music" });

    expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("music");
  });

  it("offers a list of values as both the values and the labels", () => {
    renderField(true, { value: "b", options: ["a", "b"] });

    const items = screen.getAllByRole<HTMLOptionElement>("option");
    expect(items.map((o) => o.value)).toEqual(["a", "b"]);
    expect(items.map((o) => o.textContent)).toEqual(["a", "b"]);
  });

  it("tells you the value that was chosen", () => {
    // read while handling the event, as the select goes back to its value afterwards, until the value is changed
    const chosen: string[] = [];
    renderField(true, { onChange: (e) => chosen.push(e.target.value) });

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "music" },
    });

    expect(chosen).toEqual(["music"]);
  });
});
