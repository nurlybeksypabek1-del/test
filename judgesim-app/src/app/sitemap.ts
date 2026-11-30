import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/experts", "/privacy", "/terms", "/contact", "/login"].map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: "weekly" as const }));
}
