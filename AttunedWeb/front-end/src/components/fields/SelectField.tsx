import { SelectHTMLAttributes, useContext } from "react";
import { EditingContext } from "@utils/EditingContext.ts";

export function SelectField({
  options,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  options: readonly string[];
}) {
  const [editing] = useContext(EditingContext);

  if (!editing) {
    return <div className={["py-px", className].join(" ")}>{props.value}</div>;
  }

  return (
    <select {...props} className={["border", className].join(" ")}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
