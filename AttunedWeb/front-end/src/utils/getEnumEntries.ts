/**
 * Like `Object.entries`, but preserves the key and value types of a
 * `Record<K, V>` (e.g. an enum-keyed object) instead of widening keys to `string`.
 */
export function getEnumEntries<K extends PropertyKey, V>(
  record: Record<K, V>,
): [K, V][] {
  return Object.entries(record) as [K, V][];
}
