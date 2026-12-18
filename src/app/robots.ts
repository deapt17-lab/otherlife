import type { MetadataRoute } from "next";
import { config } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/dashboard", "/life/", "/checkout", "/generate", "/recover"],
    },
    sitemap: `${config.appUrl()}/sitemap.xml`,
  };
}
