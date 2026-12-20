import { config } from "../env";
import type { Universe } from "../universes";

export interface PortraitRequest {
  prompt: string;
  universe: Universe;
  title: string;
  name: string;
  /** Optional reference photo (a short-lived URL or a data URL), only passed with explicit consent. */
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

/** The house art style, added to every AI portrait so all worlds share one look. */
export const ANIME_STYLE =
  "high-quality anime illustration in the style of a modern anime film key visual, clean line art, cel shading with soft painterly lighting, " +
  "expressive eyes, detailed atmospheric background, rich colour, head-and-shoulders portrait, no text, no watermark, no logo";

/** Prompt for a portrait drawn from a description alone. */
export function animePrompt(description: string): string {
  return `Anime character portrait. ${description.trim().replace(/\.$/, "")}. Art style: ${ANIME_STYLE}.`;
}

/** Prompt for restyling the user's own photo, keeping their likeness. */
export function animeFromPhotoPrompt(description: string): string {
  return "Transform the person in this photo into an anime character portrait. Keep their face shape, facial features, " +
    "hairstyle, hair colour and overall likeness clearly recognisable, so they would recognise themselves. " +
    "Replace the clothing and background to match this character and scene: " +
    `${description.trim().replace(/\.$/, "")}. Art style: ${ANIME_STYLE}.`;
}

/**
 * fal.ai synchronous endpoints (https://fal.run/<model>). Without a photo the
 * text-to-image model draws the character; with a consented photo the
 * reference model (FLUX Kontext) restyles that photo into the character.
 */
export class FalImageProvider implements ImageProvider {
  readonly name = "fal";
  constructor(
    private readonly key: string, private readonly model: string, private readonly referenceModel: string,
    private readonly cost: number, private readonly referenceCost: number,
  ) {
    if (!key) throw new Error("FAL_KEY is required when IMAGE_PROVIDER=fal");
  }
  async generatePortrait(req: PortraitRequest): Promise<PortraitResult> {
    const useRef = !!(req.referenceImage && this.referenceModel);
    const model = useRef ? this.referenceModel : this.model;
    const body: Record<string, unknown> = useRef
      ? { prompt: animeFromPhotoPrompt(req.prompt), image_url: req.referenceImage, aspect_ratio: "3:4", num_images: 1, output_format: "jpeg", safety_tolerance: "2" }
      : { prompt: animePrompt(req.prompt), image_size: "portrait_4_3", num_images: 1, enable_safety_checker: true };
    const res = await fetch(`https://fal.run/${model}`, {
      method: "POST",
      headers: { Authorization: `Key ${this.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) throw new Error(`fal.ai error ${res.status}`);
    const json = (await res.json()) as { images?: { url: string; content_type?: string }[]; has_nsfw_concepts?: boolean[] };
    if (json.has_nsfw_concepts?.[0]) throw new Error("fal.ai flagged the portrait as unsafe");
    const url = json.images?.[0]?.url;
    if (!url) throw new Error("fal.ai returned no image");
    const img = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!img.ok) throw new Error(`Could not download portrait (${img.status})`);
    return {
      data: Buffer.from(await img.arrayBuffer()),
      contentType: img.headers.get("content-type") ?? json.images![0].content_type ?? "image/jpeg",
      model,
      costUsd: useRef ? this.referenceCost : this.cost,
    };
  }
}

let cached: ImageProvider | undefined;
export function getImageProvider(): ImageProvider {
  if (cached) return cached;
  cached = config.imageProvider() === "fal"
    ? new FalImageProvider(config.falKey(), config.falModel(), config.falReferenceModel(), config.falCostPerImageUsd(), config.falReferenceCostUsd())
    : new MockImageProvider();
  return cached;
}
export function setImageProvider(p: ImageProvider | undefined) { cached = p; }
