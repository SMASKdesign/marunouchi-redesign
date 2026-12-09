import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// 今のサイトの robots.txt と同じ（送信窓口 /api/ は巡回させない）
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
