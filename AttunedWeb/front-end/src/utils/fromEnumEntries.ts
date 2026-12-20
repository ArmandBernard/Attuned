/**
 * Like `Object.fromEntries`, but preserves the key and value types, returning
 * a `Record<K, V>` instead of `{ [k: string]: V }`.
 *
 * Note: this assumes `entries` covers every member of `K`; it can't be checked.
 */
export function fromEnumEntries<K extends PropertyKey, V>(
  entries: Iterable<readonly [K, V]>,
): Record<K, V> {
  return Object.fromEntries(entries) as Record<K, V>;
}
