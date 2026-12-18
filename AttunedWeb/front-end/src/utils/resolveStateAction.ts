import { SetStateAction } from "react";

/**
 * Work out the value that a state action (a new value, or a function from the old value to a new one) gives
 */
export function resolveStateAction<T extends object>(
  actionOrValue: SetStateAction<T>,
  previous: T,
): T {
  return typeof actionOrValue === "function"
    ? actionOrValue(previous)
    : actionOrValue;
}
