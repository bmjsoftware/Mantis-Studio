"use client";
import { Replace, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { countWords, type Chapter, type Entity } from "@/lib/types";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Find and replace across the book (the original MANTIS had it per chapter). Every chapter it
 * changes gets a "Before find & replace" copy in History first, so nothing is lost.
 */
export default function FindReplace({
  chapters,
  activeId,
  userId,
  setChapters,
  entities,
  setEntities,
  canApply,
  onClose,
}: {
  chapters: Chapter[];
  activeId: string | null;
  userId: string;
  setChapters: React.Dispatch<React.SetStateAction<Chapter[]>>;
  entities: Entity[];
  setEntities: React.Dispatch<React.SetStateAction<Entity[]>>;
  canApply: boolean;
  onClose: () => void;
}) {
  const supabase = createClient();
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(true);
  const [scope, setScope] = useState<"chapter" | "book">("book");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [inWorld, setInWorld] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pattern = useMemo(() => {
    if (!find) return null;
    const body = escapeRe(find);
    return new RegExp(wholeWord ? `(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])` : body, `gu${matchCase ? "" : "i"}`);
  }, [find, matchCase, wholeWord]);

  const ordered = [...chapters].sort((a, b) => a.position - b.position);
  const inScope = scope === "book" ? ordered : ordered.filter((c) => c.id === activeId);
  const hits = pattern
    ? inScope.map((c) => ({ c, count: (c.content.match(pattern) ?? []).length + (c.title.match(pattern) ?? []).length })).filter((h) => h.count > 0)
    : [];
  const total = hits.reduce((a, h) => a + h.count, 0);
  // World Bible entries that mention the term too (renaming a character should rename their entry).
  const test = (s: string) => !!pattern && new RegExp(pattern.source, pattern.flags.replace("g", "")).test(s);
  const worldHits = pattern ? entities.filter((e) => test(e.name) || e.aliases.some(test) || test(e.description)) : [];

  async function apply() {
    if (!pattern || (!hits.length && !(inWorld && worldHits.length)) || busy || !canApply) return;
    setBusy(true);
    setDone("");

    const updated: Chapter[] = [];
    const skipped: string[] = [];
    let replacedMatches = 0;
    const countMatches = (value: string) => (value.match(new RegExp(pattern.source, pattern.flags)) ?? []).length;

    try {
      for (const { c } of hits) {
        const chapterMatches = countMatches(c.content) + countMatches(c.title);
        if (!chapterMatches) continue;

        // Never overwrite newer autosaved content from another tab/device. Also require a
        // recoverable version to be stored before changing a chapter.
        const { error: versionError } = await supabase.from("chapter_versions").insert({
          chapter_id: c.id,
          project_id: c.project_id,
          user_id: userId,
          title: c.title,
          content: c.content,
          word_count: c.word_count,
          reason: "Before find & replace",
        });
        if (versionError) {
          skipped.push(`${c.title || "Untitled"} (couldn't create a history copy)`);
          continue;
        }

        const content = c.content.replace(new RegExp(pattern.source, pattern.flags), () => replace);
        const title = c.title.replace(new RegExp(pattern.source, pattern.flags), () => replace);
        const word_count = countWords(content);
        const updated_at = new Date().toISOString();
        const { data, error } = await supabase
          .from("chapters")
          .update({ content, title, word_count, updated_at })
          .eq("id", c.id)
          .eq("updated_at", c.updated_at)
          .select("id")
          .maybeSingle();

        if (error || !data) {
          skipped.push(`${c.title || "Untitled"} (${error ? "save failed" : "changed elsewhere; reload before replacing"} )`);
          continue;
        }
        updated.push({ ...c, content, title, word_count, updated_at });
        replacedMatches += chapterMatches;
      }

      setChapters((prev) => prev.map((c) => updated.find((u) => u.id === c.id) ?? c));

      const renamed: Entity[] = [];
      const worldSkipped: string[] = [];
      if (inWorld) {
        for (const e of worldHits) {
          const next = {
            name: e.name.replace(new RegExp(pattern.source, pattern.flags), () => replace).trim() || e.name,
            aliases: e.aliases.map((a) => a.replace(new RegExp(pattern.source, pattern.flags), () => replace).trim()).filter(Boolean),
            description: e.description.replace(new RegExp(pattern.source, pattern.flags), () => replace),
          };
          const { data, error } = await supabase.from("entities").update(next).eq("id", e.id).select("id").maybeSingle();
          if (!error && data) renamed.push({ ...e, ...next });
          else worldSkipped.push(e.name);
        }
        setEntities((prev) => prev.map((e) => renamed.find((r) => r.id === e.id) ?? e));
      }

      const world = renamed.length ? `${renamed.length} World Bible ${renamed.length === 1 ? "entry" : "entries"} updated` : "";
      const parts = [
        updated.length
          ? `Replaced ${replacedMatches} ${replacedMatches === 1 ? "match" : "matches"} in ${updated.length} ${updated.length === 1 ? "chapter" : "chapters"}`
          : "",
        world,
        skipped.length ? `${skipped.length} chapter ${skipped.length === 1 ? "was" : "were"} skipped: ${skipped.join(", ")}` : "",
        worldSkipped.length ? `${worldSkipped.length} World Bible ${worldSkipped.length === 1 ? "entry was" : "entries were"} not updated` : "",
      ].filter(Boolean);
      setDone(parts.length ? `${parts.join(". ")}. Successfully changed chapters have a copy in History.` : "Nothing was changed. Check your connection and try again.");
    } catch (error) {
      console.error("Find and replace failed", error);
      setDone("Find and replace stopped because of a connection error. Some earlier chapters may already have been updated; review the results and try again.");
      setChapters((prev) => prev.map((chapter) => updated.find((u) => u.id === chapter.id) ?? chapter));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh]" onClick={onClose}>
      <div role="dialog" aria-label="Find and replace" className="card w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-semibold">
            <Replace size={16} className="text-accent" /> Find and replace
          </p>
          <button onClick={onClose} className="btn-quiet h-8 w-8 p-0" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="fr-find">
              Find
            </label>
            <input id="fr-find" className="input" value={find} onChange={(e) => (setFind(e.target.value), setDone(""))} autoFocus placeholder="e.g. Mara" />
          </div>
          <div>
            <label className="label" htmlFor="fr-replace">
              Replace with
            </label>
            <input id="fr-replace" className="input" value={replace} onChange={(e) => (setReplace(e.target.value), setDone(""))} placeholder="e.g. Maren" />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} /> Whole words
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} /> Match case
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="radio" name="fr-scope" checked={scope === "book"} onChange={() => setScope("book")} /> Whole book
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="radio" name="fr-scope" checked={scope === "chapter"} onChange={() => setScope("chapter")} /> This chapter
            </label>
          </div>
          {worldHits.length > 0 && !done && (
            <label className="flex cursor-pointer items-start gap-1.5 text-sm text-muted">
              <input type="checkbox" className="mt-1" checked={inWorld} onChange={(e) => setInWorld(e.target.checked)} />
              <span>
                Also update {worldHits.length === 1 ? "the World Bible entry" : `${worldHits.length} World Bible entries`}: {worldHits.slice(0, 3).map((e) => e.name).join(", ")}
                {worldHits.length > 3 ? "…" : ""}
              </span>
            </label>
          )}
          {find && !done && (
            <p className="text-sm text-muted" aria-live="polite">
              {total ? `${total} ${total === 1 ? "match" : "matches"} in ${hits.map((h) => h.c.title || "Untitled").slice(0, 5).join(", ")}${hits.length > 5 ? ` and ${hits.length - 5} more` : ""}.` : worldHits.length ? "Not in any chapter." : "No matches."}
            </p>
          )}
          {!canApply && <p className="text-xs text-muted" role="status">Save or resolve the current chapter's pending changes before replacing text across the book.</p>}
          {done && <p className="rounded-lg border border-accent/30 bg-accent-soft px-3 py-2 text-sm text-accent">{done}</p>}
          <div className="flex justify-end gap-2">
            <button onClick={onClose} className="btn-ghost">
              {done ? "Close" : "Cancel"}
            </button>
            <button onClick={apply} disabled={(!total && !(inWorld && worldHits.length)) || busy || !canApply} className="btn-primary">
              {busy ? "Replacing…" : `Replace ${total || ""}`.trim()}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
