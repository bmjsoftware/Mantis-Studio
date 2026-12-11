import { describe, expect, it } from "vitest";
import { dayNumber, deadlinePace, localToday } from "./deadline";

describe("dayNumber", () => {
  it("reads real dates and rejects bad ones", () => {
    expect(dayNumber("2026-12-11")).not.toBeNull();
    expect(dayNumber("2026-02-30")).toBeNull();
    expect(dayNumber("11/12/2026")).toBeNull();
    expect(dayNumber("")).toBeNull();
    expect(dayNumber(null)).toBeNull();
  });
  it("counts whole days across a DST change", () => {
    expect(dayNumber("2026-03-09")! - dayNumber("2026-03-07")!).toBe(2);
  });
});

describe("localToday", () => {
  it("uses the local calendar date", () => {
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});

describe("deadlinePace", () => {
  it("has nothing to say without a date", () => {
    expect(deadlinePace(1000, 80000, null, "2026-12-11").status).toBe("none");
    expect(deadlinePace(1000, 80000, "soon", "2026-12-11").status).toBe("none");
  });
  it("splits the words left over the days left, counting today", () => {
    const p = deadlinePace(20000, 80000, "2026-12-30", "2026-12-11");
    expect(p.daysLeft).toBe(20);
    expect(p.wordsLeft).toBe(60000);
    expect(p.perDay).toBe(3000);
    expect(p.status).toBe("steady");
    expect(p.text).toContain("3,000 words a day");
  });
  it("rounds up so the goal is always enough", () => {
    expect(deadlinePace(0, 1000, "2026-12-13", "2026-12-11").perDay).toBe(334);
  });
  it("flags a pace above the daily goal", () => {
    const p = deadlinePace(0, 80000, "2026-12-30", "2026-12-11", 500);
    expect(p.status).toBe("push");
    expect(p.text).toContain("daily goal of 500");
  });
  it("handles the last day, a passed date and a finished book", () => {
    expect(deadlinePace(79000, 80000, "2026-12-11", "2026-12-11")).toMatchObject({ status: "today", perDay: 1000 });
    expect(deadlinePace(10000, 80000, "2026-12-01", "2026-12-11")).toMatchObject({ status: "overdue", daysLeft: 0 });
    expect(deadlinePace(90000, 80000, "2026-12-01", "2026-12-11")).toMatchObject({ status: "done", wordsLeft: 0 });
  });
});
