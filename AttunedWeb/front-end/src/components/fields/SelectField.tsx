import {
  ChangeEvent,
  ChangeEventHandler,
  SelectHTMLAttributes,
  useContext,
} from "react";
import { EditingContext } from "@utils/EditingContext.ts";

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
  options: readonly T[];
  onChange: (e: SelectChangeEvent<T>) => void;
}) {
  const [editing] = useContext(EditingContext);

  if (!editing) {
    return <div className={["py-0.5", className].join(" ")}>{value}</div>;
  }

  return (
    <select
      {...props}
      value={value}
      className={["border py-px", className].join(" ")}
      // the DOM says the value is a string. It is one of the options, as those are all that the select has.
      onChange={onChange as unknown as ChangeEventHandler<HTMLSelectElement>}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
