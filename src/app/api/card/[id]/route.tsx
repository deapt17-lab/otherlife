import { ImageResponse } from "next/og";
import { getRepository } from "@/lib/store";
import { hasPortraitStore } from "@/lib/store/memory";
import { getUniverse } from "@/lib/universes";

async function portraitDataUrl(url: string | null): Promise<string | null> {
  if (url && /\.svg($|\?)/.test(url)) return null; // template placeholder, not a real portrait
  if (!url) return null;
  try {
    const repo = getRepository();
    if (url.startsWith("/api/media/portraits/") && hasPortraitStore(repo)) {
      const img = await repo.getPortrait(decodeURIComponent(url.split("/").pop()!));
      return img ? `data:${img.contentType};base64,${img.data.toString("base64")}` : null;
    }
    if (!/^https:\/\//.test(url)) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    return `data:${res.headers.get("content-type") ?? "image/jpeg"};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch { return null; }
}

/**
 * Public, branded share card (PNG). Contains only the free identity plus the
 * portrait once premium is ready — never the private dossier.
 * ?format=story renders 1080x1920 for Stories/TikTok.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const life = await getRepository().getLife(id);
  if (!life) return new Response("Not found", { status: 404 });
  const u = getUniverse(life.universe_id)!;
  const story = new URL(req.url).searchParams.get("format") === "story";
  const download = new URL(req.url).searchParams.get("download") === "1";
  const width = 1080; const height = story ? 1920 : 1350;
  const id_ = life.free_identity;
  const portrait = life.premium_status === "ready" ? await portraitDataUrl(life.portrait_url) : null;
  const [a, b] = u.palette;
  const initials = id_.characterName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

  return new ImageResponse(
    (
      <div style={{ width, height, display: "flex", flexDirection: "column", background: `radial-gradient(circle at 50% 30%, ${a} 0%, ${b} 45%, #080B14 85%)`, color: "#F5F5F7", padding: 72, fontFamily: "serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, letterSpacing: 10, color: "#B7A1ED" }}>
          <span>OTHERLIFE</span>
          <span>{u.shortName.toUpperCase()}</span>
        </div>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          {portrait ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={portrait} width={story ? 640 : 480} height={story ? 800 : 600} style={{ borderRadius: 32, objectFit: "cover", border: "2px solid rgba(183,161,237,0.5)", marginBottom: 48 }} alt="" />
          ) : (
            <div style={{ display: "flex", width: 260, height: 260, borderRadius: 999, border: "2px solid rgba(183,161,237,0.6)", alignItems: "center", justifyContent: "center", fontSize: 96, letterSpacing: 6, marginBottom: 56, background: "rgba(8,11,20,0.45)" }}>{initials}</div>
          )}
          <div style={{ fontSize: 28, letterSpacing: 8, color: "#B7A1ED", marginBottom: 20 }}>SOMEWHERE, ANOTHER VERSION OF ME EXISTS</div>
          <div style={{ fontSize: 84, lineHeight: 1.05, marginBottom: 24 }}>{id_.characterTitle}</div>
          <div style={{ fontSize: 40, color: "#e6e1f7", marginBottom: 12 }}>{id_.characterName}</div>
          <div style={{ fontSize: 30, color: "#b9b4cc" }}>{`${id_.occupation} · ${id_.location} · ${id_.year}`}</div>
          <div style={{ fontSize: 38, fontStyle: "italic", marginTop: 48, maxWidth: 880, color: "#F5F5F7" }}>{`“${id_.motto}”`}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", fontSize: 30, color: "#B7A1ED", letterSpacing: 2 }}>Who were you in another life? · otherlife</div>
      </div>
    ),
    {
      width, height,
      headers: {
        "Cache-Control": "public, max-age=300",
        ...(download ? { "Content-Disposition": `attachment; filename="otherlife-${life.id.slice(0, 8)}.png"` } : {}),
      },
    },
  );
}
