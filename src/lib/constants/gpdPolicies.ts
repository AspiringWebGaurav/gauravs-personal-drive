import { SITE_NAME, SITE_URL } from "@/constants/seo";

export type PolicyId = "terms" | "privacy" | "storage" | "security";

export interface PolicySection {
  id: string;
  heading: string;
  body: string[];
}

export interface PolicyDoc {
  id: PolicyId;
  title: string;
  shortLabel: string;
  href: string;
  summary: string;
  sections: PolicySection[];
}

export const GPD_SITE_URL = SITE_URL;
export const POLICIES_EFFECTIVE_DATE = "January 1, 2027";
export const POLICIES_LAST_UPDATED = "January 1, 2027";

export const ORDERED_POLICY_IDS: PolicyId[] = [
  "terms",
  "privacy",
  "storage",
  "security",
];

export const gpdPolicies: Record<PolicyId, PolicyDoc> = {
  terms: {
    id: "terms",
    title: "Terms of Service",
    shortLabel: "Terms",
    href: "/terms",
    summary: `Conditions for using ${SITE_NAME} and its personal storage console.`,
    sections: [
      {
        id: "acceptance",
        heading: "1. Acceptance of Terms",
        body: [
          `By signing in to ${SITE_NAME}, you agree to use this private workspace lawfully and solely for authorized file storage and management.`,
          "Access is tied to your verified Google account and may be revoked if misused or abused.",
        ],
      },
      {
        id: "ownership",
        heading: "2. Ownership of Content",
        body: [
          "You retain full ownership of every file, folder, and document you upload to the drive.",
          "GPD does not claim intellectual property rights over user content and does not sell, license, or share your files with third parties.",
        ],
      },
      {
        id: "availability",
        heading: "3. Service Availability",
        body: [
          "GPD runs on quota-conscious cloud infrastructure. While reasonable care is taken to maintain high uptime, you should keep independent backups of irreplaceable files.",
        ],
      },
    ],
  },
  privacy: {
    id: "privacy",
    title: "Privacy Policy",
    shortLabel: "Privacy",
    href: "/privacy",
    summary: "How GPD handles account information, file metadata, and local storage.",
    sections: [
      {
        id: "data-collected",
        heading: "1. Data We Process",
        body: [
          "When you sign in with Google, GPD receives your basic profile (name, email address, avatar URL, and unique user ID) strictly to authenticate your session and isolate your drive.",
          "File metadata (name, size, MIME type, folder parent, timestamps) is stored to render your directory structure quickly.",
        ],
      },
      {
        id: "zero-trackers",
        heading: "2. Zero Ads & Zero Trackers",
        body: [
          "GPD contains no advertising networks, no behavioral analytics pixels, and no third-party data brokers.",
          "Browser storage is used strictly for theme preference (paper/light/dark) and instant zero-flash auth hint state.",
        ],
      },
      {
        id: "deletion",
        heading: "3. File & Account Deletion",
        body: [
          "Items moved to the Recycle Bin can be restored or permanently removed at any time.",
          "Deleting a file removes its storage record and metadata permanently from your active console.",
        ],
      },
    ],
  },
  storage: {
    id: "storage",
    title: "Storage & Quota Policy",
    shortLabel: "Quota",
    href: "/policies#storage",
    summary: "Responsible use of cloud bandwidth, operations, and edge caching.",
    sections: [
      {
        id: "fair-use",
        heading: "1. Fair Use & Limits",
        body: [
          "GPD tracks storage bytes, read/write operations, and bandwidth transparently inside the UsageBar and Cost & Usage console.",
          "Automated scraping, abusive hotlinking, or excessive polling against API endpoints is prohibited.",
        ],
      },
      {
        id: "edge-caching",
        heading: "2. Edge Caching",
        body: [
          "Static assets, documentation, and legal pages are cached at the CDN edge to minimize serverless invocations and keep response times fast.",
        ],
      },
    ],
  },
  security: {
    id: "security",
    title: "Security & Integrity",
    shortLabel: "Security",
    href: "/policies#security",
    summary: "Authentication boundaries, transport security, and safe file handling.",
    sections: [
      {
        id: "auth",
        heading: "1. Session Protection",
        body: [
          "All private drive operations require verified Firebase ID tokens and server-validated session cookies.",
          "Unauthenticated requests to private routes redirect cleanly to the sign-in console.",
        ],
      },
      {
        id: "transport",
        heading: "2. Transport & Headers",
        body: [
          "All traffic is served over HTTPS with strict security headers including X-Content-Type-Options, X-Frame-Options, and Referrer-Policy.",
        ],
      },
    ],
  },
};
