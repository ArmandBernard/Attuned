import {
  ChangeEvent,
  ChangeEventHandler,
  SelectHTMLAttributes,
  useContext,
} from "react";
import { EditingContext } from "@utils/EditingContext.ts";
import { getEnumEntries } from "@utils/getEnumEntries.ts";

/**
 * A change event whose target's value is one of the options, rather than any string
 */
type SelectChangeEvent<T extends string> = Omit<
  ChangeEvent<HTMLSelectElement>,
  "target"
> & {
  target: Omit<HTMLSelectElement, "value"> & { value: T };
};

export function SelectField<T extends string>({
  options,
  className,
  value,
  onChange,
  ...props
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> & {
  value: T | undefined;
  options: readonly T[] | Record<T, string>;
  onChange: (e: SelectChangeEvent<T>) => void;
}) {
  const [editing] = useContext(EditingContext);

  const optionsArray: readonly T[] | readonly [T, string][] = isArray(options)
    ? options
    : getEnumEntries(options);

  if (!editing) {
    // show the label of the value, as the select would
    const label =
      value === undefined || isArray(options) ? value : options[value];

    return <div className={["py-px", className].join(" ")}>{label}</div>;
  }

  return (
    <select
      {...props}
      value={value}
      className={["border border-field-outline px-1 h-6.5", className].join(
        " ",
      )}
      // the DOM says the value is a string. It is one of the options, as those are all that the select has.
      onChange={onChange as unknown as ChangeEventHandler<HTMLSelectElement>}
    >
      {optionsArray.map((option) => {
        if (typeof option === "string") {
          return (
            <option key={option} value={option}>
              {option}
            </option>
          );
        }

        const [value, label] = option;

        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

// Array.isArray doesn't narrow away readonly arrays, so use our own guard
function isArray<T>(options: readonly T[] | object): options is readonly T[] {
  return Array.isArray(options);
}
