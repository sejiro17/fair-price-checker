import type { Metadata } from "next";

// Page metadata: title, one-line description, canonical URL and share-card fields. Page metadata replaces the
// layout's openGraph and twitter objects (shallow merge), so every page sets them in full here. The share images
// themselves come from the opengraph-image and twitter-image files next to each page.

export const SITE_URL = "https://lightoutapp.vercel.app";
export const SITE_NAME = "Lightout";

export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}
