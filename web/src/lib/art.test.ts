import { describe, expect, it } from "vitest";
import { castFor, composeScene, fullPrompt, lookText, parseLook } from "./art-styles";

const look = parseLook(
  JSON.stringify({
    world: "1890s Cornish fishing village, granite cottages, oil lamps, wool and oilskins.",
    cast: [
      { name: "Agnes Pell", look: "a woman in her seventies, small and wiry, white hair in a bun, grey wool shawl" },
      { name: "Tom", look: "a boy of ten, freckled, red hair, patched brown jacket" },
      { name: "", look: "dropped" },
    ],
  }),
);

describe("book art visual sheet", () => {
  it("parses the sheet and drops broken entries", () => {
    expect(look?.cast.map((c) => c.name)).toEqual(["Agnes Pell", "Tom"]);
    expect(parseLook("not json")).toBeNull();
  });
  it("finds characters by full or first name", () => {
    expect(castFor(["Agnes", "tom", "Nobody"], look).map((c) => c.name)).toEqual(["Agnes Pell", "Tom"]);
  });
  it("puts each person's look and the period into the prompt, word for word", () => {
    const p = composeScene("An old woman pulls bread from a stone oven at dawn.", ["Agnes Pell"], look);
    expect(p).toBe(
      "An old woman pulls bread from a stone oven at dawn. The person looks like this: a woman in her seventies, small and wiry, white hair in a bun, grey wool shawl. Setting and period: 1890s Cornish fishing village, granite cottages, oil lamps, wool and oilskins.",
    );
    expect(composeScene("Two figures on a quay", ["Agnes Pell", "Tom"], look)).toContain("Person 2 (from left): a boy of ten");
    expect(fullPrompt(p, "Painted")).toContain("no text");
    expect(lookText(look)).toContain("- Tom: a boy of ten");
  });
});

describe("no lettering in pictures", () => {
  it("drops quoted words the image model would garble", () => {
    expect(composeScene("A woman lifts letters to spell “Closed” in the window", [], null)).toBe("A woman lifts letters in the window.");
    expect(composeScene('A shop sign reading "Willow Street Bakery" above the door', [], null)).toBe("A shop sign above the door.");
  });
});
