import { describe, expect, it } from "vitest";
import { normTitle, parseOutline } from "./outline";

describe("outline title matching", () => {
  it("matches imported 'Chapter N:' titles to outline titles", () => {
    const outline = parseOutline("Chapter 1: The Last Loaf — Agnes bakes.\nChapter 2: Salt Wind — A storm.\nChapter 3: New Ground — Next.");
    const existing = new Set(["Chapter 1: The Last Loaf", "CHAPTER TWO - Salt Wind!"].map(normTitle));
    expect(outline.filter((p) => !existing.has(normTitle(p.title))).map((p) => p.title)).toEqual(["New Ground"]);
  });
  it("keeps titles that merely start with a chapter-like word", () => {
    expect(normTitle("Chapters of Light")).toBe("chapters of light");
  });
});
