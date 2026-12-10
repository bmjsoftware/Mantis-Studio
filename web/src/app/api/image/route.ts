import { NextResponse } from "next/server";
import { clampSpec, ImageError } from "@/lib/images";
import { requireUser } from "@/lib/supabase/server";

export const maxDuration = 60;

/**
 * Book art for signed-in writers.
 *   ?id=<book_images id>                    a saved cover or illustration (owner only, via RLS)
 *   ?prompt=…&seed=…&width=…&height=…       a preview that isn't saved yet
 * Same settings always give the same picture, so responses are cached by the browser.
 */
export async function GET(req: Request) {
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const q = new URL(req.url).searchParams;

  // Daily picture cap per writer, so the free image allowance lasts for everyone.
  const capGuard = async () => {
    const [{ getProfile, createAdminClient }, { planFor }, { DAILY_PICTURES, countToday, usedToday }] = await Promise.all([
      import("@/lib/supabase/server"),
      import("@/lib/plans"),
      import("@/lib/quota"),
    ]);
    const profile = await getProfile(user.id, user.email);
    if (profile.is_admin) return;
    const admin = createAdminClient();
    const cap = DAILY_PICTURES[planFor(profile).id];
    if ((await usedToday(admin, user.id, "art")) >= cap) {
      throw new ImageError(`Daily art limit reached (${cap} new pictures a day on your plan). It resets at midnight UTC; pictures you've already made still open.`, 429);
    }
    await countToday(admin, user.id, "art");
  };

  let spec;
  const id = q.get("id");
  if (id) {
    // Saved art: owner check through RLS, then served from storage (painted only once).
    const { data } = await supabase.from("book_images").select("id, user_id, prompt, seed, width, height").eq("id", id).maybeSingle();
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    try {
      const { savedImage } = await import("@/lib/art-store");
      const { bytes, type } = await savedImage(data, capGuard);
      return new NextResponse(bytes, { headers: { "Content-Type": type, "Cache-Control": "private, max-age=31536000, immutable" } });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Image failed." }, { status: e instanceof ImageError ? e.status : 502 });
    }
  } else {
    spec = clampSpec({ prompt: q.get("prompt") ?? "", seed: Number(q.get("seed")), width: Number(q.get("width")), height: Number(q.get("height")) });
    if (!spec.prompt.trim()) return NextResponse.json({ error: "Missing prompt" }, { status: 400 });
  }

  try {
    // Previews are stored too, so the one the writer picks is exactly the cover they keep.
    const { imageFor } = await import("@/lib/art-store");
    const { bytes, type } = await imageFor(user.id, spec, capGuard);
    return new NextResponse(bytes, {
      headers: { "Content-Type": type, "Cache-Control": "private, max-age=31536000, immutable" },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Image failed." }, { status: e instanceof ImageError ? e.status : 502 });
  }
}

/**
 * Delete stored pictures the writer no longer uses: { specs: [{ prompt, seed, width, height }] }.
 * Only the writer's own folder is touched, and a picture still saved as a cover or illustration is kept.
 */
export async function DELETE(req: Request) {
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const specs = (Array.isArray(body?.specs) ? body.specs : []).slice(0, 12).map((s: Record<string, unknown>) =>
    clampSpec({ prompt: String(s?.prompt ?? ""), seed: Number(s?.seed), width: Number(s?.width), height: Number(s?.height) }),
  );
  const unused = [];
  for (const s of specs.filter((s: { prompt: string }) => s.prompt.trim())) {
    const { count } = await supabase
      .from("book_images")
      .select("id", { count: "exact", head: true })
      .eq("prompt", s.prompt)
      .eq("seed", s.seed)
      .eq("width", s.width)
      .eq("height", s.height);
    if (!count) unused.push(s);
  }
  const { forgetImages } = await import("@/lib/art-store");
  await forgetImages(user.id, unused);
  return NextResponse.json({ deleted: unused.length });
}
