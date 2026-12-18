import type { MetadataRoute } from "next";
import { config } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = config.appUrl();
  return ["", "/universes", "/example", "/create", "/privacy", "/terms"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
