export const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
  (process.env.NEXT_PUBLIC_SITE_URL
    ? `https://${process.env.NEXT_PUBLIC_SITE_URL.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`
    : process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://gpdrive.eu.cc");

export const SITE_NAME = "Gaurav Personal Drive";
export const SITE_SHORT_NAME = "GPD";
export const SITE_LOCALE = "en_US";
export const SITE_TITLE_DEFAULT = "GPD | Gaurav Personal Drive";
export const SITE_TITLE_TEMPLATE = "%s | GPD Console";

export const SITE_DESCRIPTION =
  "Fast, private personal drive and file console by Gaurav Patil — organized folders, instant previews, and quota-safe cloud storage.";

export const SITE_KEYWORDS = [
  "Gaurav Personal Drive",
  "GPD",
  "personal drive",
  "cloud storage",
  "file manager",
  "private storage",
  "Gaurav Patil",
];

export const AUTHOR_NAME = "Gaurav Patil";
export const AUTHOR_URL = "https://gauravpatil.site";

export const OG_IMAGE_PATH = "/icon-512x512.png";
export const OG_IMAGE_WIDTH = 512;
export const OG_IMAGE_HEIGHT = 512;
