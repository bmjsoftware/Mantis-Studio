"use server";

import { planFor } from "@/lib/plans";
import { getProfile, requireUser } from "@/lib/supabase/server";
import type { AuthorLens } from "@/data/knowledge-builtin";
import type { KnowledgeHit } from "@/lib/knowledge";

const MAX_BYTES = 4 * 1024 * 1024;

export interface KnowledgeDoc {
  id: string;
  project_id: string | null;
  title: string;
  category: string;
  word_count: number;
  created_at: string;
}

/** Add a reference document (any supported format, or pasted text) to the Knowledge Base. */
export async function addKnowledgeDoc(formData: FormData): Promise<{ error?: string; doc?: KnowledgeDoc }> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Please log in." };
  const profile = await getProfile(user.id, user.email);
  const plan = planFor(profile);
  const { count, error: countError } = await supabase.from("knowledge_docs").select("id", { count: "exact", head: true });
  if (countError) return { error: "Couldn't check your Knowledge Base limit. Please try again." };
  if ((count ?? 0) >= plan.maxKnowledgeDocs) {
    return { error: `The ${plan.name} plan holds ${plan.maxKnowledgeDocs} of your own documents. Delete one or upgrade for more.` };
  }

  const scope = String(formData.get("scope") || "");
  const projectId = scope && scope !== "all" ? scope : null;
  const file = formData.get("file");
  const pasted = String(formData.get("text") || "").trim();
  let text = pasted;
  let title = String(formData.get("title") || "").trim().slice(0, 200);

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return { error: "That file is over 4 MB. Save it as .docx or plain text and try again." };
    const { extractText, IMPORT_EXTENSIONS } = await import("@/lib/extract-text");
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    if (!(IMPORT_EXTENSIONS as readonly string[]).includes(ext)) {
      return { error: "Add a Word, PDF, RTF, OpenDocument, EPUB, HTML, Markdown or text file." };
    }
    try {
      text = await extractText(file);
    } catch {
      return { error: "We couldn't read that file. Try saving it as .docx or plain text." };
    }
    title ||= file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 200);
  }
  text = text.replace(/^#\s+/gm, "").trim();
  if (!text) return { error: "Choose a file or paste some text first." };
  title ||= text.split("\n")[0].slice(0, 80) || "Untitled notes";

  const { chunkText, classifyText } = await import("@/lib/knowledge");
  const chunks = chunkText(text);
  const { data: doc, error } = await supabase
    .from("knowledge_docs")
    .insert({ user_id: user.id, project_id: projectId, title, category: classifyText(text), word_count: text.split(/\s+/).filter(Boolean).length })
    .select("id, project_id, title, category, word_count, created_at")
    .single();
  if (error || !doc) return { error: error?.message ?? "Couldn't save that document." };

  for (let i = 0; i < chunks.length; i += 200) {
    const rows = chunks.slice(i, i + 200).map((content, j) => ({ doc_id: doc.id, user_id: user.id, project_id: projectId, position: i + j, content }));
    const { error: chErr } = await supabase.from("knowledge_chunks").insert(rows);
    if (chErr) {
      const { data: removed, error: removeError } = await supabase.from("knowledge_docs").delete().eq("id", doc.id).select("id").maybeSingle();
      if (removeError || !removed) {
        console.error("Knowledge document chunk save and cleanup failed", { docId: doc.id, chunkError: chErr, cleanupError: removeError });
        return { error: "Saving failed partway through, and MANTIS couldn't remove the incomplete document. Refresh your Knowledge Base; if it remains, delete it manually. Document ID: " + doc.id };
      }
      return { error: "Saving failed partway through. The incomplete document was removed; please try again." };
    }
  }
  return { doc: doc as KnowledgeDoc };
}

export async function deleteKnowledgeDoc(id: string): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "Please log in." };
  try {
    const { data, error } = await supabase.from("knowledge_docs").delete().eq("id", id).select("id").maybeSingle();
    if (error) return { error: error.message };
    if (!data) return { error: "That document could not be found. Refresh the Knowledge Base and try again." };
    return {};
  } catch (e) {
    console.error("Knowledge document delete failed", { docId: id, error: e });
    return { error: "Couldn't delete that document. Please check your connection and retry." };
  }
}

/** Search the writer's documents and/or the built-in library. */
export async function searchKnowledge(projectId: string, query: string, where: "all" | "mine" | "builtin" = "all"): Promise<KnowledgeHit[]> {
  const { supabase, user } = await requireUser();
  if (!user || !query.trim()) return [];
  const { searchBuiltin, searchMine } = await import("@/lib/knowledge");
  const [mine, builtin] = await Promise.all([
    where === "builtin" ? Promise.resolve([]) : searchMine(supabase, projectId, query, 8),
    where === "mine" ? Promise.resolve([]) : Promise.resolve(searchBuiltin(query, 8)),
  ]);
  return [...mine, ...builtin];
}

/** All author style lenses, plus the ones that best fit this book. */
export async function getLenses(projectId: string): Promise<{ all: AuthorLens[]; suggested: (AuthorLens & { why: string[] })[] }> {
  const { supabase, user } = await requireUser();
  if (!user) return { all: [], suggested: [] };
  const [{ AUTHOR_LENSES }, { suggestLenses }] = await Promise.all([import("@/data/knowledge-builtin"), import("@/lib/knowledge")]);
  const [{ data: p }, { data: ch }] = await Promise.all([
    supabase.from("projects").select("genre, premise, style_guide, outline").eq("id", projectId).maybeSingle(),
    supabase.from("chapters").select("content").eq("project_id", projectId).order("position").limit(3),
  ]);
  const bookText = [p?.genre, p?.genre, p?.premise, p?.style_guide, (p?.outline ?? "").slice(0, 3000), ...(ch ?? []).map((c) => c.content.slice(0, 3000))].filter(Boolean).join("\n");
  return { all: AUTHOR_LENSES, suggested: suggestLenses(bookText) };
}
