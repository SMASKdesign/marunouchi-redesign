import type { MetadataRoute } from "next";
import { LAST_UPDATED, SITE_URL } from "@/lib/site";

// 今のサイトの sitemap.xml と同じ並び・同じ優先度
const pages: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/services/", priority: 0.7 },
  { path: "/services/web-system/", priority: 0.7 },
  { path: "/services/consulting/", priority: 0.7 },
  { path: "/services/creative/", priority: 0.7 },
  { path: "/about/", priority: 0.7 },
  { path: "/company/", priority: 0.7 },
  { path: "/contact/", priority: 0.7 },
  { path: "/privacy/", priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: LAST_UPDATED,
    changeFrequency: "monthly",
    priority,
  }));
}
