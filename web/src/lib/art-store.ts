import "server-only";
import { createHash } from "node:crypto";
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
