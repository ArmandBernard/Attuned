import { ComponentProps } from "react";
import { createLink } from "@tanstack/react-router";

// createLink keeps Link's generics, so `to` and `params` stay type-checked.
// When disabled, still shows and is focusable.
const RouteIconButton = createLink(function ({
  className,
  disabled,
  ...props
}: ComponentProps<"a"> & { disabled?: boolean }) {
  return (
    <a
      {...props}
      role={disabled ? "link" : props.role}
      aria-disabled={disabled}
      // With no href a disabled link is not focusable, so focus would be lost
      tabIndex={disabled ? 0 : props.tabIndex}
      className={
        "cursor-pointer aria-disabled:cursor-default aria-disabled:opacity-50 hover:bg-hover aria-disabled:hover:bg-transparent h-8 w-8 p-1 rounded-full flex justify-center items-center fill-text-color " +
        (className ?? "")
      }
    />
  );
});

export default RouteIconButton;
