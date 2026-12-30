/*
  Studio's model: what a published layout is, how it's stored, and how it's
  put on the page. The <head> boot script applies the same attributes before
  first paint, so a published layout never flashes the default first.
*/

import type { IconName } from "./icons";

export type SectionKey = "work" | "software" | "writing" | "notes" | "elsewhere";
export type Font = "inter" | "serif" | "mono";
export type Scheme = "auto" | "light" | "dark";

export interface Layout {
  order: SectionKey[];
  hidden: SectionKey[];
  font: Font;
  scheme: Scheme;
}

export const SECTIONS: Record<SectionKey, string> = {
  work: "Work",
  software: "Software",
  writing: "Writing",
  notes: "Notes",
  elsewhere: "Elsewhere",
};

/** What a section holds, not a color, tells its row from the others. */
export const SECTION_ICONS: Record<SectionKey, IconName> = {
  work: "briefcase",
  software: "code",
  writing: "pencil",
  notes: "note",
  elsewhere: "at",
};

export const FONTS: { key: Font; label: string; family: string }[] = [
  { key: "inter", label: "Inter", family: '"Inter Variable", "Inter Fallback", system-ui, sans-serif' },
  { key: "serif", label: "System Serif", family: 'ui-serif, "New York", "Iowan Old Style", Georgia, serif' },
  { key: "mono", label: "System Mono", family: 'ui-monospace, "SF Mono", Menlo, monospace' },
];

export const DEFAULT_LAYOUT: Layout = {
  order: ["work", "software", "writing", "notes", "elsewhere"],
  hidden: [],
  font: "inter",
  scheme: "auto",
};

export const STORAGE_KEY = "od:studio";
export const OPEN_EVENT = "studio:open";

export function openStudio() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Where typing a letter means typing: S is left alone there. */
const TYPING = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="searchbox"], [role="spinbutton"], [role="slider"], [role="listbox"], [role="menu"]';

/**
 * Is this keydown the home page's S? Plain S, from anywhere except a place
 * where a letter is typed or picks an option. A button or link that kept
 * focus after a click doesn't count: the page says "Press S", so S works.
 */
export function isStudioKey(event: KeyboardEvent): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return false;
  if (event.key.toLowerCase() !== "s") return false;
  const target = event.target as HTMLElement | null;
  return !target?.closest?.(TYPING);
}

export function same(a: Layout, b: Layout): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function readPublished(): Layout {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && Array.isArray(saved.order) && saved.order.length === 5) {
      // Older saves called the typeface "kit".
      const font = saved.font ?? saved.kit ?? DEFAULT_LAYOUT.font;
      return { ...DEFAULT_LAYOUT, ...saved, font };
    }
  } catch {}
  return DEFAULT_LAYOUT;
}

export function writePublished(layout: Layout) {
  try {
    if (same(layout, DEFAULT_LAYOUT)) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {}
}

/** Put a layout on the page. Same attributes the boot script sets. */
export function apply(layout: Layout) {
  const root = document.documentElement;

  if (layout.font === "inter") delete root.dataset.kit;
  else root.dataset.kit = layout.font;

  // Colors flip in one frame; letting every transition run smears the switch.
  if ((root.dataset.theme ?? "auto") !== layout.scheme) {
    root.dataset.switching = "";
    if (layout.scheme === "auto") delete root.dataset.theme;
    else root.dataset.theme = layout.scheme;
    void root.offsetHeight;
    requestAnimationFrame(() => delete root.dataset.switching);
  }

  // The browser chrome follows a pinned scheme too.
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.dataset.original ??= meta.content;
    meta.content =
      layout.scheme === "light" ? "#ffffff" : layout.scheme === "dark" ? "#101011" : meta.dataset.original;
  });

  layout.order.forEach((key, index) =>
    root.style.setProperty(`--order-${key}`, String(index))
  );
  (Object.keys(SECTIONS) as SectionKey[]).forEach((key) =>
    root.toggleAttribute(`data-hide-${key}`, layout.hidden.includes(key))
  );
}

export function move(order: SectionKey[], key: SectionKey, to: number): SectionKey[] {
  const next = order.filter((item) => item !== key);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, key);
  return next;
}
