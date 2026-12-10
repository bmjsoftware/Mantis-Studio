import { describe, expect, it } from "vitest";
import { isSubstitution } from "./fix-guard";

describe("auto-fix guard", () => {
  it("allows swapping a wrong word", () => {
    expect(isSubstitution("Ivy was thirty-one that spring", "Ivy was twenty-nine that spring")).toBe(true);
    expect(isSubstitution("down to Port Ellery", "down to Hallow Point")).toBe(true);
  });
  it("never applies a fix that adds detail", () => {
    expect(isSubstitution("the last ferry of September,", "the last ferry of September, the 20th,")).toBe(false);
    expect(isSubstitution("She left.", "She left for the mainland on a Tuesday.")).toBe(false);
  });
  it("never applies deletions, rewrites or no-ops", () => {
    expect(isSubstitution("She left, angry and alone.", "She left.")).toBe(false);
    expect(isSubstitution("He opened the old door slowly", "The wind slammed every shutter in the house")).toBe(false);
    expect(isSubstitution("same text", "same text")).toBe(false);
  });
});
