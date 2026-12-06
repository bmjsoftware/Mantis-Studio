/**
 * Manuscript inline formatting: *italic* (or _italic_) and **bold**, the way writers type them in
 * plain text. Exports turn these into real italics and bold; the editor shows them as typed.
 */
export interface Run {
  text: string;
  italic?: boolean;
  bold?: boolean;
}

const PATTERN = /\*\*(?=\S)([^*\n]+?)(?<=\S)\*\*|\*(?=\S)([^*\n]+?)(?<=\S)\*|(?<![\p{L}\p{N}_])_(?=\S)([^_\n]+?)(?<=\S)_(?![\p{L}\p{N}_])/gu;

export function parseInline(text: string): Run[] {
  const runs: Run[] = [];
  let last = 0;
  for (const m of text.matchAll(PATTERN)) {
    if (m.index! > last) runs.push({ text: text.slice(last, m.index) });
    if (m[1] !== undefined) runs.push({ text: m[1], bold: true });
    else runs.push({ text: m[2] ?? m[3], italic: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) runs.push({ text: text.slice(last) });
  return runs.length ? runs : [{ text }];
}

/** A line that marks a scene break: "***", "* * *", "#" or "~~~". */
export const isSceneBreak = (line: string) => /^\s*((\*\s*){3,}|#|~{3,})\s*$/.test(line);
