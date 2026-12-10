/** Art styles for covers and illustrations (shared by the browser and the server). */
export const ART_STYLES: Record<string, string> = {
  Painted: "rich digital oil painting, dramatic lighting, painterly brushwork, professional book cover illustration",
  Watercolor: "delicate watercolor illustration, soft washes, textured paper, professional book art",
  Photographic: "cinematic photograph, shallow depth of field, moody natural light, award-winning photography",
  Minimal: "minimalist graphic design, bold simple shapes, limited color palette, flat vector art, striking negative space",
  "Picture book": "warm children's picture book illustration, gentle colors, soft shading, charming and expressive, storybook art",
  "Dark fantasy": "dark fantasy concept art, atmospheric, ominous, intricate detail, epic scale",
  Romance: "romantic soft-focus illustration, warm golden tones, elegant and dreamy",
  "Sci-fi": "science fiction concept art, sleek, luminous, vast scale, cinematic",
  Vintage: "vintage mid-century book cover illustration, screen-print texture, retro palette",
};

// Never let the model paint lettering: titles are typeset by MANTIS.
const NO_TEXT = "no text, no letters, no words, no title, no typography, no watermark, no signature";

export function fullPrompt(prompt: string, style?: string): string {
  const s = style && ART_STYLES[style] ? `, ${ART_STYLES[style]}` : "";
  return `${prompt.trim().slice(0, 2400)}${s}, ${NO_TEXT}`;
}

/** A book's visual sheet: its period and place, and each character's fixed look. Writers can edit it. */
export interface ArtLook {
  world: string;
  cast: { name: string; look: string }[];
}

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Read the AI's visual sheet, dropping anything malformed. */
export function parseLook(raw: string): ArtLook | null {
  try {
    const j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { world?: unknown; cast?: unknown };
    const cast = (Array.isArray(j.cast) ? j.cast : [])
      .map((x: { name?: unknown; look?: unknown }) => ({ name: str(x?.name, 80), look: str(x?.look, 400) }))
      .filter((x) => x.name && x.look)
      .slice(0, 8);
    const world = str(j.world, 400);
    return world || cast.length ? { world, cast } : null;
  } catch {
    return null;
  }
}

/** The sheet as plain text for the AI. */
export const lookText = (look: ArtLook | null | undefined) =>
  look ? [look.world && `Setting and period: ${look.world}`, ...look.cast.map((c) => `- ${c.name}: ${c.look}`)].filter(Boolean).join("\n") : "";

/** Find the sheet entries for names the AI gave: exact, or by first name ("Agnes" for "Agnes Pell"). */
export function castFor(names: unknown, look: ArtLook | null | undefined): ArtLook["cast"] {
  if (!look || !Array.isArray(names)) return [];
  const out: ArtLook["cast"] = [];
  for (const n of names) {
    const want = String(n).toLowerCase().replace(/^the\s+/, "").trim();
    if (!want) continue;
    const hit =
      look.cast.find((c) => c.name.toLowerCase() === want) ??
      look.cast.find((c) => c.name.toLowerCase().split(/\s+/).includes(want.split(/\s+/)[0]) || want.split(/\s+/).includes(c.name.toLowerCase().split(/\s+/)[0]));
    if (hit && !out.includes(hit)) out.push(hit);
  }
  return out;
}

/**
 * The picture prompt: the scene first (what the image model weighs most), then every person's fixed
 * look word for word, then the book's period and place, so pictures match the story and each other.
 */
export function composeScene(scene: string, names: unknown, look: ArtLook | null | undefined): string {
  const people = castFor(names, look);
  // Image models garble lettering, so drop any quoted words ("a sign reading “Closed”").
  const parts = [scene.replace(/\s*(?:reading|that reads|saying|to spell|spelling)?\s*["“][^"”]{1,60}["”]/gi, "").trim().replace(/[.\s]+$/, "")];
  if (people.length === 1) parts.push(`The person looks like this: ${people[0].look.replace(/[.\s]+$/, "")}`);
  else people.forEach((p, i) => parts.push(`Person ${i + 1} (from left): ${p.look.replace(/[.\s]+$/, "")}`));
  if (look?.world) parts.push(`Setting and period: ${look.world.replace(/[.\s]+$/, "")}`);
  return parts.join(". ") + ".";
}
