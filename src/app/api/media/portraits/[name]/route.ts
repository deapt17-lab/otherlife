import { getRepository } from "@/lib/store";
import { hasPortraitStore } from "@/lib/store/memory";

/** Serves portraits when using the development memory store (Supabase serves its own). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const repo = getRepository();
  if (!(hasPortraitStore(repo)) || !/^[\w.-]+$/.test(name)) return new Response("Not found", { status: 404 });
  const img = await repo.getPortrait(name);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: { "Content-Type": img.contentType, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" },
  });
}
