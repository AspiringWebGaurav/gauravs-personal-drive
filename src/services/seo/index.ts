import type { Metadata } from "next";
import { OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH, SITE_NAME, SITE_URL } from "@/constants/seo";
import type { JsonLd, RouteDescriptor, SchemaType, SitemapEntry } from "@/types/seo";

export function canonicalUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (normalized === "/") return SITE_URL;
  const withoutTrailing = normalized.endsWith("/")
    ? normalized.slice(0, -1)
    : normalized;
  return `${SITE_URL}${withoutTrailing}`;
}

export function buildMetadata(route: RouteDescriptor): Metadata {
  const canonical = canonicalUrl(route.path);
  const ogImageUrl = canonicalUrl(route.ogImage ?? OG_IMAGE_PATH);
  const indexable = route.indexable ?? true;

  return {
    title: route.title,
    description: route.description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: route.title,
      description: route.description,
      url: canonical,
      images: [
        {
          url: ogImageUrl,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: route.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: route.title,
      description: route.description,
      images: [ogImageUrl],
    },
  };
}

export function structuredData(
  type: SchemaType,
  data: Record<string, unknown>
): JsonLd {
  return { "@context": "https://schema.org", "@type": type, ...data };
}

const PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: SitemapEntry["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/docs", changeFrequency: "monthly", priority: 0.8 },
  { path: "/policies", changeFrequency: "monthly", priority: 0.6 },
  { path: "/privacy", changeFrequency: "monthly", priority: 0.6 },
  { path: "/terms", changeFrequency: "monthly", priority: 0.6 },
];

export function sitemapEntries(): SitemapEntry[] {
  const today = new Date().toISOString().split("T")[0];
  return PUBLIC_ROUTES.map((r) => ({
    url: canonicalUrl(r.path),
    lastModified: today,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
