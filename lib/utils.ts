import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type { Heading } from "@/types";

/*
  tailwind-merge only knows Tailwind's own sizes. Told nothing, it reads
  `text-caption` as a color and drops it next to `text-ink-2`. These are the
  site's sizes (see @theme in globals.css).
*/
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "small", "body", "lead", "title", "display"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

/** Absolute date, e.g. "March 28, 2024". Bare dates are read as local midnight. */
export function formatDate(date: string): string {
  const normalizedDate = date.includes("T") ? date : `${date}T00:00:00`;
  return dateFormat.format(new Date(normalizedDate));
}

/** One slug rule for heading ids and the links that point at them. */
export function slugify(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/&/g, "-and-")
    .replace(/[^\p{L}\p{N}_-]+/gu, "")
    .replace(/--+/g, "-");
}

/** Second-level headings of an MDX post, skipping anything inside code fences. */
export function extractHeadings(content: string): Heading[] {
  if (!content || typeof content !== "string") {
    return [];
  }

  const headings: Heading[] = [];
  let fenced = false;

  for (const line of content.split("\n")) {
    if (line.trimStart().startsWith("```")) {
      fenced = !fenced;
      continue;
    }
    if (fenced || !line.startsWith("## ")) continue;
    const title = line.slice(3).trim().replace(/[*_`]/g, "");
    headings.push({ title, id: slugify(title) });
  }

  return headings;
}
