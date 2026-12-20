import { useContext } from "react";
import { EditingContext } from "@utils/EditingContext.ts";
import { ReadonlyLove } from "@components/ReadonlyLove.tsx";
import { getLoveLabel } from "@utils/stringFormatters/getLoveLabel.ts";

type Love = boolean | null | undefined;

/**
 * As in iTunes, each click goes to the next of loved, disliked (a heart with a line through it) and neither. Null is
 * what a patch uses to clear it, so it is what neither is changed to.
 */
const next = (value: Love): boolean | null => {
  switch (value) {
    case true:
      return false;
    case false:
      return null;
    default:
      return true;
  }
};

/**
 * A button that cycles through the three states, rather than a checkbox, which only has two. It is named by its state
 * so that it is read as "Love: loved", and a change is announced as the focus stays on it.
 */
export function LoveField({
  value,
  onChange,
  className,
  label = "Love",
}: {
  value: Love;
  onChange: (value: boolean | null) => void;
  className?: string;
  label?: string;
}) {
  const [editing] = useContext(EditingContext);

  if (!editing) {
    return (
      <ReadonlyLove value={value} className={["h-5", className].join(" ")} />
    );
  }

  const state = getLoveLabel(value);

  return (
    <span className={["align-middle", className].join(" ")}>
      <button
        type="button"
        className="flex cursor-pointer rounded-full p-0 hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
        title={state}
        aria-label={`${label}: ${state}`}
        onClick={() => onChange(next(value))}
      >
        <ReadonlyLove
          className={
            "w-5 h-5 " + (state === "not loved" ? "text-primary" : "text-love")
          }
          value={value}
        />
      </button>
      <span role="status" className="sr-only">
        {state}
      </span>
    </span>
  );
}
