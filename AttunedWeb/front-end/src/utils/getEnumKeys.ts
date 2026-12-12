/**
 * Like `Object.entries`, but preserves the key and value types of a
 * `Record<K, V>` (e.g. an enum-keyed object) instead of widening keys to `string`.
 */
export function getEnumKeys<K extends PropertyKey, V>(
  record: Record<K, V>,
): K[] {
  return Object.keys(record) as K[];
}
