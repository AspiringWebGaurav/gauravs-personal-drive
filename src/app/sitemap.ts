import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/services/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries().map((e) => ({
    url: e.url,
    lastModified: e.lastModified ? new Date(e.lastModified) : new Date(),
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}
