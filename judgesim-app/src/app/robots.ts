import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/experts", "/privacy", "/terms", "/contact"], disallow: ["/dashboard", "/portfolio", "/simulate", "/reports", "/assistant", "/account", "/admin", "/expert", "/api"] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
