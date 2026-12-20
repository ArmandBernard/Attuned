import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EditingContext } from "@utils/EditingContext.ts";
import { LoveField } from "@components/fields/LoveField.tsx";

afterEach(cleanup);

type Love = boolean | null | undefined;

/** Holds the value, as the editor does, so that what is emitted comes back as the value */
function renderField(initial: Love, editing = true) {
  const onChange = vi.fn();

  function Host() {
    const [value, setValue] = useState<Love>(initial);

    return (
      <EditingContext.Provider value={[editing, () => {}]}>
        <LoveField
          value={value}
          onChange={(v) => {
            onChange(v);
            setValue(v);
          }}
        />
      </EditingContext.Provider>
    );
  }

  render(<Host />);

  return { onChange };
}

const button = () => screen.getByRole("button");

describe("LoveField", () => {
  it("goes from not loved to loved to disliked and back to not loved", () => {
    const { onChange } = renderField(undefined);

    fireEvent.click(button());
    fireEvent.click(button());
    fireEvent.click(button());

    expect(onChange.mock.calls.map(([v]) => v)).toEqual([true, false, null]);
  });

  it.each([
    [undefined, true],
    [null, true],
    [true, false],
    [false, null],
  ] as const)("changes %s to %s when clicked", (from, to) => {
    const { onChange } = renderField(from);

    fireEvent.click(button());

    expect(onChange).toHaveBeenCalledWith(to);
  });

  it("is named by what it is now, so a screen reader says it", () => {
    renderField(undefined);

    expect(button().getAttribute("aria-label")).toBe("Love: not loved");

    fireEvent.click(button());
    expect(button().getAttribute("aria-label")).toBe("Love: loved");

    fireEvent.click(button());
    expect(button().getAttribute("aria-label")).toBe("Love: disliked");
  });

  it("announces the change", () => {
    renderField(true);

    fireEvent.click(button());

    expect(screen.getByRole("status").textContent).toBe("disliked");
  });

  it("is a button, which keyboards can use, and not a checkbox", () => {
    renderField(undefined);

    expect(button().getAttribute("type")).toBe("button");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("can't be changed when not editing", () => {
    renderField(true, false);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
