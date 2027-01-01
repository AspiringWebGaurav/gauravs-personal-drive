import {
  AUTHOR_NAME,
  AUTHOR_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/constants/seo";
import { structuredData } from "./index";
import type { JsonLd } from "@/types/seo";

export function personJsonLd(): JsonLd {
  return structuredData("Person", {
    "@id": `${SITE_URL}/#person`,
    name: AUTHOR_NAME,
    url: AUTHOR_URL,
  });
}

export function webAppJsonLd(): JsonLd {
  return structuredData("WebApplication", {
    "@id": `${SITE_URL}/#webapp`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    author: { "@id": `${SITE_URL}/#person` },
  });
}

export function breadcrumbListJsonLd(
  items: Array<{ name: string; url: string }>
): JsonLd {
  return structuredData("BreadcrumbList", {
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  });
}
