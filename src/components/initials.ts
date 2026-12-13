/** Up to two letters of a name: "Ann Berg" gives "AB", "Ann (2)" gives "A", no letters give "?". */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.match(/\p{L}/u)?.[0])
    .filter((letter) => letter !== undefined)
    .slice(0, 2)
    .map((letter) => letter.toUpperCase())
    .join('') || '?';

/** Number of avatar tones. */
export const toneCount = 5;

/** The same key always gives the same tone. */
export function toneOf(key: string) {
  let sum = 0;
  for (const char of key) {
    sum = (sum * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003;
  }
  return sum % toneCount;
}
