import { InputHTMLAttributes, useContext } from "react";
import { EditingContext } from "@utils/EditingContext.ts";

export function TextField(props: InputHTMLAttributes<HTMLInputElement>) {
  const [editing] = useContext(EditingContext);

  if (!editing) {
    return <div className={"py-px " + props.className}>{props.value}</div>;
  }

  return (
    <input
      {...props}
      className={"border border-field-outline px-1 h-6.5 " + props.className}
    />
  );
}
