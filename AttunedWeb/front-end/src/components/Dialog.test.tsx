import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Dialog } from "@components/Dialog.tsx";

afterEach(cleanup);

// jsdom doesn't implement the modal methods, so they open and close the dialog as a browser does
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

// the dialog is not in the accessibility tree until it's open, and the role is found by name
const dialog = (name: string) =>
  screen.getByRole("dialog", { name, hidden: true });

function renderNested() {
  const onOuterClose = vi.fn();
  const onInnerClose = vi.fn();

  render(
    <Dialog className="" show={true} onClose={onOuterClose} aria-label="outer">
      <Dialog
        className=""
        show={true}
        onClose={onInnerClose}
        aria-label="inner"
      />
    </Dialog>,
  );

  return { onOuterClose, onInnerClose };
}

describe("Dialog", () => {
  it("calls onClose when it is closed", () => {
    const onClose = vi.fn();
    render(
      <Dialog className="" show={true} onClose={onClose} aria-label="only" />,
    );

    fireEvent(dialog("only"), new Event("close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("doesn't close the dialog around it when one inside it closes", () => {
    const { onOuterClose, onInnerClose } = renderNested();

    fireEvent(dialog("inner"), new Event("close"));

    expect(onInnerClose).toHaveBeenCalledTimes(1);
    expect(onOuterClose).not.toHaveBeenCalled();
  });

  it("still closes the outer dialog when it is closed itself", () => {
    const { onOuterClose, onInnerClose } = renderNested();

    fireEvent(dialog("outer"), new Event("close"));

    expect(onOuterClose).toHaveBeenCalledTimes(1);
    expect(onInnerClose).not.toHaveBeenCalled();
  });

  it("doesn't close on a click inside a dialog within it, when closing on background click", () => {
    const onOuterClose = vi.fn();
    render(
      <Dialog
        className=""
        show={true}
        closeOnBackgroundClick
        onClose={onOuterClose}
        aria-label="outer"
      >
        <Dialog
          className=""
          show={true}
          onClose={() => {}}
          aria-label="inner"
        />
      </Dialog>,
    );

    fireEvent.click(dialog("inner"));

    expect(onOuterClose).not.toHaveBeenCalled();
  });

  it("doesn't pass its own props on to the dialog element", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <Dialog
        className=""
        show={true}
        closeOnBackgroundClick
        onClose={() => {}}
        aria-label="only"
      />,
    );

    expect(dialog("only").hasAttribute("closeonbackgroundclick")).toBe(false);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
