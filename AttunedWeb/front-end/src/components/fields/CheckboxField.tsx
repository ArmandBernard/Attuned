import { InputHTMLAttributes, useContext } from "react";
import { EditingContext } from "@utils/EditingContext.ts";

export function CheckboxField(props: InputHTMLAttributes<HTMLInputElement>) {
  const [editing] = useContext(EditingContext);

  return (
    <input
      type="checkbox"
      disabled={!editing}
      {...props}
      className={["accent-primary", props.className].join(" ")}
    />
  );
}
