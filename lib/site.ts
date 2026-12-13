/*
  One place for who and where the site is. Metadata, structured data, the
  feed, the sitemap and the share images all read from here.
*/

export { EMAIL } from "./home";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://onurhan.dev"
).replace(/\/+$/, "");
export const SITE_NAME = "Onurhan Demir";
export const AUTHOR = "Onurhan Demir";
export const TWITTER = "@onurhan1337";
export const FEED_URL = `${SITE_URL}/feed.xml`;

export const SITE_DESCRIPTION =
  "Developer Advocate & Frontend Developer at ikas, based in Ankara. Writing about frontend, e-commerce, and agents.";

/** The one Person on the site. Everything else points here by @id. */
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** A reference to the Person, with enough to read on its own. */
export const PERSON_REF = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: AUTHOR,
  url: SITE_URL,
} as const;

export const OG_SIZE = { width: 1200, height: 630 } as const;

export function ogImage(url = "/opengraph-image", alt = SITE_NAME) {
  return { url, alt, type: "image/png", ...OG_SIZE };
}

/** Spread into every page's `openGraph`, which replaces the layout's whole. */
export const baseOpenGraph = {
  siteName: SITE_NAME,
  locale: "en_US",
  type: "website" as const,
  images: [ogImage()],
};

/** Spread into every page's `twitter`, for the same reason. */
export const baseTwitter = {
  card: "summary_large_image" as const,
  site: TWITTER,
  creator: TWITTER,
  images: [ogImage()],
};

/** JSON for a <script type="application/ld+json">, safe to inline. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
