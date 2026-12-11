import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { clampSpec, renderImage, type ImageSpec } from "./images";
import { createAdminClient } from "./supabase/server";

const BUCKET = "book-art";

/**
 * Picture bytes for a writer, painted once and then kept in Supabase Storage under a fingerprint
 * of its settings (prompt + seed + size). A preview the writer picks and the saved cover are the
 * same file, page views and exports never repaint, and nothing is paid for twice.
 * The caller must already have checked the writer may see this picture.
 */
/** Where a picture is stored: the writer's own folder, named by a fingerprint of its settings. */
export function artPath(userId: string, raw: Partial<ImageSpec>): string {
  const spec = clampSpec(raw);
  const key = createHash("sha256").update(`${spec.prompt}\n${spec.seed}\n${spec.width}x${spec.height}`).digest("hex").slice(0, 40);
  return `${userId}/${key}`;
}

/** Delete stored pictures from the writer's own folder (unchosen cover options, deleted or redrawn art). */
export async function forgetImages(userId: string, specs: Partial<ImageSpec>[]) {
  if (!specs.length) return;
  const { error } = await createAdminClient().storage.from(BUCKET).remove(specs.map((s) => artPath(userId, s)));
  if (error) console.error("Deleting book art failed", error.message);
}

/** The same picture listed twice (same settings) only needs deleting once. */
export function uniqueSpecs<T extends Partial<ImageSpec>>(userId: string, specs: T[]): T[] {
  const seen = new Set<string>();
  return specs.filter((s) => {
    const p = artPath(userId, s);
    if (seen.has(p)) return false;
    seen.add(p);
    return true;
  });
}

type ImageRow = { prompt: string; seed: number; width: number; height: number };

/**
 * Delete stored pictures nothing uses any more. `db` is the writer's own client, so the check only
 * sees their saved covers and illustrations; a picture still saved in another book is kept.
 */
export async function forgetUnused(db: SupabaseClient, userId: string, specs: Partial<ImageSpec>[]) {
  const unused: ImageSpec[] = [];
  for (const s of uniqueSpecs(userId, specs.map((x) => clampSpec(x))).filter((s) => s.prompt.trim())) {
    const { count } = await db
      .from("book_images")
      .select("id", { count: "exact", head: true })
      .eq("prompt", s.prompt)
      .eq("seed", s.seed)
      .eq("width", s.width)
      .eq("height", s.height);
    if (!count) unused.push(s);
  }
  await forgetImages(userId, unused);
  return unused.length;
}

/** The saved pictures of one book, read before the book is deleted. */
export async function imagesOfProject(db: SupabaseClient, projectId: string): Promise<ImageRow[]> {
  const { data } = await db.from("book_images").select("prompt, seed, width, height").eq("project_id", projectId);
  return (data ?? []) as ImageRow[];
}

/** Delete everything in the writer's folder (used when the account is deleted). */
export async function forgetFolder(userId: string) {
  const bucket = createAdminClient().storage.from(BUCKET);
  for (let round = 0; round < 50; round++) {
    const { data, error } = await bucket.list(userId, { limit: 1000 });
    if (error || !data?.length) return;
    const { error: rmError } = await bucket.remove(data.map((f) => `${userId}/${f.name}`));
    if (rmError) {
      console.error("Deleting book art folder failed", rmError.message);
      return;
    }
  }
}

export async function imageFor(userId: string, raw: Partial<ImageSpec>, beforePainting?: () => Promise<void>) {
  const spec = clampSpec(raw);
  const path = artPath(userId, spec);
  const admin = createAdminClient();
  const { data } = await admin.storage.from(BUCKET).download(path);
  if (data) return { bytes: await data.arrayBuffer(), type: data.type || "image/png" };
  await beforePainting?.(); // daily cap: only new pictures count, stored ones are free to show again
  const rendered = await renderImage(spec);
  const save = () => admin.storage.from(BUCKET).upload(path, rendered.bytes, { contentType: rendered.type, upsert: true });
  let { error } = await save();
  if (error && /bucket.*not.*found|not found/i.test(error.message)) {
    // First picture ever: create the private bucket, then save.
    await admin.storage.createBucket(BUCKET, { public: false, fileSizeLimit: "10MB" });
    ({ error } = await save());
  }
  if (error) console.error("Saving book art failed", error.message);
  return rendered;
}

/** A saved cover or illustration (row from book_images). */
export const savedImage = (img: { user_id: string; prompt: string; seed: number; width: number; height: number }, beforePainting?: () => Promise<void>) =>
  imageFor(img.user_id, img, beforePainting);
