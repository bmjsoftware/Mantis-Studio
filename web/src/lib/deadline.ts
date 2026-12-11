/** "Finish by" goal for a book: how many words a day are needed to hit the target on time. */

export type PaceStatus = "none" | "done" | "overdue" | "today" | "steady" | "push";

export interface Pace {
  status: PaceStatus;
  /** Days left including today (0 once the date has passed). */
  daysLeft: number;
  wordsLeft: number;
  /** Words a day needed from today to finish on the deadline. */
  perDay: number;
  /** One plain sentence for the writer. */
  text: string;
}

const DAY = 86_400_000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A YYYY-MM-DD date as a day number (UTC midnight), or null if it isn't a real date. */
export function dayNumber(iso: string | null | undefined): number | null {
  const m = ISO.exec(iso ?? "");
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  return t / DAY;
}

/** Today's date on the writer's own clock, as YYYY-MM-DD. */
export function localToday(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Words a day needed to reach `target` by `deadline` (inclusive), counting from `today`.
 * `dailyGoal` is the writer's usual daily goal; when the deadline needs more than that, the status is "push".
 */
export function deadlinePace(totalWords: number, target: number, deadline: string | null | undefined, today: string, dailyGoal = 0): Pace {
  const wordsLeft = Math.max(0, Math.round(target) - Math.max(0, Math.round(totalWords)));
  const end = dayNumber(deadline);
  const start = dayNumber(today);
  if (end === null || start === null) return { status: "none", daysLeft: 0, wordsLeft, perDay: 0, text: "No finish date set." };
  const daysLeft = Math.max(0, end - start + 1);
  if (wordsLeft === 0) return { status: "done", daysLeft, wordsLeft, perDay: 0, text: "You've reached your target. Nice work." };
  if (daysLeft === 0) {
    return { status: "overdue", daysLeft, wordsLeft, perDay: wordsLeft, text: `The finish date has passed with ${fmt(wordsLeft)} words to go. Pick a new date on the Plan tab.` };
  }
  const perDay = Math.ceil(wordsLeft / daysLeft);
  if (daysLeft === 1) return { status: "today", daysLeft, wordsLeft, perDay, text: `Last day: ${fmt(wordsLeft)} words to go.` };
  const days = `${daysLeft} days left`;
  if (dailyGoal > 0 && perDay > dailyGoal) {
    return { status: "push", daysLeft, wordsLeft, perDay, text: `${fmt(perDay)} words a day to finish on time, more than your daily goal of ${fmt(dailyGoal)}. ${days}.` };
  }
  return { status: "steady", daysLeft, wordsLeft, perDay, text: `${fmt(perDay)} words a day to finish on time. ${days}.` };
}
