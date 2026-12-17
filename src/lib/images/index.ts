import { config } from "../env";
import type { Universe } from "../universes";

export interface PortraitRequest {
  prompt: string;
  universe: Universe;
  title: string;
  name: string;
  /** Optional reference photo as a data URL, only passed with explicit consent. */
  referenceImage?: string;
}
export interface PortraitResult { data: Buffer; contentType: string; model: string; costUsd: number }
export interface ImageProvider { readonly name: string; generatePortrait(req: PortraitRequest): Promise<PortraitResult> }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Generates a stylised SVG "portrait" locally so development costs nothing. */
export class MockImageProvider implements ImageProvider {
  readonly name = "mock";
  async generatePortrait(req: PortraitRequest): Promise<PortraitResult> {
    const [a, b] = req.universe.palette;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 960" width="768" height="960">
<defs>
<radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="#080B14"/></radialGradient>
<radialGradient id="halo" cx="50%" cy="38%" r="30%"><stop offset="0" stop-color="#F5F5F7" stop-opacity="0.55"/><stop offset="1" stop-color="#B7A1ED" stop-opacity="0"/></radialGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#080B14" stop-opacity="0"/><stop offset="1" stop-color="#080B14" stop-opacity="0.95"/></linearGradient>
</defs>
<rect width="768" height="960" fill="url(#g)"/>
<circle cx="384" cy="360" r="260" fill="url(#halo)"/>
<g fill="#080B14" opacity="0.92">
<ellipse cx="384" cy="380" rx="112" ry="138"/>
<path d="M150 960 C170 700 270 600 384 590 C498 600 598 700 618 960 Z"/>
<rect x="344" y="490" width="80" height="120" rx="30"/>
</g>
<rect width="768" height="960" fill="url(#fade)"/>
<text x="384" y="860" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="#F5F5F7" letter-spacing="2">${esc(req.title)}</text>
<text x="384" y="904" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="18" fill="#B7A1ED" letter-spacing="6">${esc(req.name.toUpperCase())}</text>
<text x="384" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="64" fill="#F5F5F7" opacity="0.18">${esc(req.universe.glyph)}</text>
</svg>`;
    return { data: Buffer.from(svg), contentType: "image/svg+xml", model: "mock-svg", costUsd: 0 };
  }
}

/** fal.ai synchronous endpoint. Uses a reference-image model when a consented photo is supplied. */
export class FalImageProvider implements ImageProvider {
  readonly name = "fal";
  constructor(private readonly key: string, private readonly model: string, private readonly referenceModel: string, private readonly cost: number) {
    if (!key) throw new Error("FAL_KEY is required when IMAGE_PROVIDER=fal");
  }
  async generatePortrait(req: PortraitRequest): Promise<PortraitResult> {
    const useRef = !!(req.referenceImage && this.referenceModel);
    const model = useRef ? this.referenceModel : this.model;
    const body: Record<string, unknown> = {
      prompt: req.prompt,
      image_size: "portrait_4_3",
      num_images: 1,
      enable_safety_checker: true,
    };
    if (useRef) body.image_url = req.referenceImage;
    const res = await fetch(`https://fal.run/${model}`, {
      method: "POST",
      headers: { Authorization: `Key ${this.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) throw new Error(`fal.ai error ${res.status}`);
    const json = (await res.json()) as { images?: { url: string; content_type?: string }[] };
    const url = json.images?.[0]?.url;
    if (!url) throw new Error("fal.ai returned no image");
    const img = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!img.ok) throw new Error(`Could not download portrait (${img.status})`);
    return {
      data: Buffer.from(await img.arrayBuffer()),
      contentType: img.headers.get("content-type") ?? json.images![0].content_type ?? "image/jpeg",
      model,
      costUsd: this.cost,
    };
  }
}

let cached: ImageProvider | undefined;
export function getImageProvider(): ImageProvider {
  if (cached) return cached;
  cached = config.imageProvider() === "fal"
    ? new FalImageProvider(config.falKey(), config.falModel(), config.falReferenceModel(), config.falCostPerImageUsd())
    : new MockImageProvider();
  return cached;
}
export function setImageProvider(p: ImageProvider | undefined) { cached = p; }
