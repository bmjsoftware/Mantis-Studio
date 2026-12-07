import { describe, expect, it } from "vitest";
import { planScan, parseScan } from "@/components/workspace/canonScan";
import { isSceneBreak, parseInline } from "./inline";
import { computeInsights } from "./insights";
import { splitManuscript } from "./manuscript";
import { cleanPartial, normalizeChars, stripMarkdown } from "./text-clean";
import type { Chapter, Entity, Project } from "./types";
import { mentionedIn, nameForms, overlap } from "./world-context";

const entity = (id: string, name: string, category: Entity["category"], description = "", aliases: string[] = []): Entity => ({
  id,
  project_id: "p",
  name,
  category,
  description,
  aliases,
  created_at: "",
});

describe("manuscript splitting", () => {
  it("splits on chapter headings and drops empty title headings", () => {
    const out = splitManuscript("# My Book\n\nChapter One\n\nIt began.\n\nChapter Two: The Fall\n\nIt fell.");
    expect(out.map((c) => c.title)).toEqual(["Chapter One", "Chapter Two: The Fall"]);
  });
  it("splits a long file with no headings into parts at scene breaks", () => {
    const para = "She walked along the cliff and thought about the light and the long years. ".repeat(10);
    const text = Array.from({ length: 140 }, (_, i) => (i === 70 ? "* * *" : para)).join("\n\n");
    const out = splitManuscript(text);
    expect(out.length).toBeGreaterThan(1);
    expect(out.every((c) => c.title.startsWith("Part "))).toBe(true);
  });
});

describe("inline formatting", () => {
  it("finds italics and bold but leaves maths and snake_case alone", () => {
    const runs = parseInline("She *hated* the **Salt Lantern** and read _Moby Dick_ at 2 * 3 = 6, snake_case stays.");
    expect(runs.filter((r) => r.italic).map((r) => r.text)).toEqual(["hated", "Moby Dick"]);
    expect(runs.filter((r) => r.bold).map((r) => r.text)).toEqual(["Salt Lantern"]);
    expect(runs.map((r) => r.text).join("")).toContain("2 * 3 = 6, snake_case stays.");
  });
  it("recognises scene breaks", () => {
    expect(isSceneBreak("* * *")).toBe(true);
    expect(isSceneBreak("***")).toBe(true);
    expect(isSceneBreak("A *b* c")).toBe(false);
  });
});

describe("AI text clean-up", () => {
  it("removes bold markers, headings and look-alike characters but keeps italics", () => {
    expect(stripMarkdown("## Title\n**Bold** and *italic*")).toBe("Title\nBold and *italic*");
    expect(normalizeChars("twenty‑nine years")).toBe("twenty-nine years");
    expect(cleanPartial("<think>plan</think>Hello")).toBe("Hello");
  });
});

describe("World Bible names", () => {
  it("matches short forms: no article, first name without a title", () => {
    expect(nameForms(entity("1", "Old Agnes Pell", "Character"))).toContain("Agnes");
    expect(nameForms(entity("2", "the brass key", "Item"))).toContain("brass key");
  });
  it("matches whole words only", () => {
    const ents = [entity("1", "Ann", "Character"), entity("2", "Nell", "Character")];
    expect(mentionedIn(ents, "Annabel waved at Nell.").map((e) => e.name)).toEqual(["Nell"]);
  });
  it("treats number words and digits as the same fact", () => {
    expect(overlap("Ivy Marsh is twenty-nine years old.", "Ivy Marsh is 29.")).toBe(1);
    expect(overlap("The lighthouse has 112 steps.", "Ivy Marsh is 29.")).toBe(0);
  });
});

describe("canon scan merging", () => {
  const existing = [
    entity("1", "Ivy Marsh", "Character", "A 29-year-old woman living at the orchard in Hallow Point."),
    entity("2", "the brass key", "Item", "A small brass key with a salt crystal in its bow."),
  ];
  const scan = parseScan(
    JSON.stringify({
      summary: "s",
      entities: [
        { name: "Ivy", category: "Character", description: "A twenty-nine-year-old woman living at the orchard in Hallow Point. She digs at dusk.", aliases: [] },
        { name: "brass key", category: "Item", description: "A small brass key with a salt crystal set into the bow.", aliases: ["the Marsh key"] },
        { name: "Caleb", category: "Character", description: "Ivy's brother.", aliases: [] },
        { name: "Caleb Marsh", category: "Character", description: "Runs the cider press.", aliases: ["Caleb"] },
        { name: "Nowhere", category: "Spaceship", description: "Not a real category.", aliases: [] },
      ],
      facts: ["Ivy Marsh is twenty-nine years old.", "The lighthouse has 112 steps.", "Silas planted the oldest tree.", "Tom drowned.", "Extra fact."],
    }),
  );
  const plan = planScan(scan, existing, "Ivy Marsh is 29.");

  it("merges into existing entries instead of duplicating", () => {
    expect(plan.creates.map((c) => c.name)).toEqual(["Caleb"]);
    expect(plan.merges.find((m) => m.entity.id === "1")?.newFacts).toEqual(["She digs at dusk."]);
    expect(plan.merges.find((m) => m.entity.id === "2")?.newAliases).toEqual(["the Marsh key"]);
  });
  it("skips facts the canon already has and caps new ones at 3", () => {
    expect(plan.facts).not.toContain("Ivy Marsh is twenty-nine years old.");
    expect(plan.facts.length).toBeLessThanOrEqual(3);
  });
  it("ignores unknown categories", () => {
    expect(scan.entities.some((e) => e.name === "Nowhere")).toBe(false);
  });
});

describe("insights", () => {
  const chapter = (i: number, content: string, summary = ""): Chapter => ({
    id: "c" + i,
    project_id: "p",
    position: i,
    title: "Ch " + i,
    content,
    summary,
    word_count: content.split(/\s+/).filter(Boolean).length,
    updated_at: "",
  });
  const project = { id: "p", user_id: "u", title: "T", author: "", genre: "", premise: "", outline: "Chapter 1: a\nChapter 2: b", canon_rules: "", style_guide: "", target_words: 80000, created_at: "", updated_at: "" } as Project;
  const chapters = [
    chapter(1, "Ivy and Tom walked. ".repeat(50), "s"),
    chapter(2, "Ivy alone. ".repeat(60)),
    chapter(3, "Tom returns with Ivy. ".repeat(40)),
    chapter(4, "Ivy. ".repeat(300)),
    chapter(5, "Ivy thinks. ".repeat(50)),
    chapter(6, "Ivy sleeps. ".repeat(50)),
    chapter(7, ""),
  ];
  const ents = [entity("1", "Ivy Marsh", "Character", "Lead character of the whole book."), entity("2", "Tom", "Character", "Brother."), entity("3", "the Old Mill", "Location", "x"), entity("4", "Old Mill", "Location", "")];
  const r = computeInsights(project, chapters, ents);

  it("counts words and drafted chapters", () => {
    expect(r.drafted).toBe(6);
    expect(r.chapterCount).toBe(7);
  });
  it("spots duplicates, vanished characters and missing summaries", () => {
    expect(r.duplicates.map(([a, b]) => `${a.name}/${b.name}`)).toEqual(["the Old Mill/Old Mill"]);
    expect(r.vanished.map((v) => v.entity.name)).toEqual(["Tom"]);
    expect(r.risks[0].text).toContain("have no summary");
    expect(r.next.text).toBe("Scan your chapters");
  });
});
