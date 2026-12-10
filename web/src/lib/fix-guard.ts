/**
 * Guards for automatic continuity fixes. MANTIS may change a writer's text on its own only when the
 * fix swaps a few words for others (a wrong age, a misspelt name). Anything that adds detail, such as
 * a date or a new clause, is only suggested, because the AI must never put new facts into a book.
 */
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

export function isSubstitution(quote: string, fix: string): boolean {
  const a = words(quote);
  const b = words(fix);
  if (!a.length || !b.length || b.length > a.length + 1) return false;
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const removed = a.length - p - s;
  const added = b.length - p - s;
  return removed >= 1 && removed <= 3 && added >= 1 && added <= removed + 1;
}
