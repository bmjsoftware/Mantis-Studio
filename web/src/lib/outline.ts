/** Compare chapter titles without a "Chapter 3:" prefix, case or punctuation, so imported chapters match the outline. */
export function normTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/^\s*(?:#+\s*)?(?:chapter|ch\.?)\s*(?:\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten)\b\s*[:.\-–—]?\s*/i, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Parse "Chapter 3: Title — beat" lines from an outline. */
export function parseOutline(outline: string): { title: string; beat: string }[] {
  const out: { title: string; beat: string }[] = [];
  for (const line of outline.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:#+\s*)?(?:chapter|ch\.?)\s*(\d+)\s*[:.\-–—]\s*(.+)$/i);
    if (!m) continue;
    const [title, ...rest] = m[2].split(/\s+[—–-]\s+/);
    out.push({ title: title.trim().replace(/\*+/g, ""), beat: rest.join(" — ").trim() });
  }
  return out;
}
