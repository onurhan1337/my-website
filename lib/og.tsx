import { ImageResponse } from "next/og";
import { OG_SIZE } from "@/lib/site";

/*
  Share images in the site's own clothes: white paper, ink, one hairline,
  Inter at 400 and 500. A page's card should look like the page it opens.

  next/og can't read woff2, so Inter is fetched as TTF from Google Fonts at
  build time. If that fails (offline build), the card falls back to the
  renderer's default font instead of breaking the build.
*/

const INK = "#1d1d1f";
const INK_2 = "#6e6e73";
const RULE = "#e8e8ed";
const PAPER = "#ffffff";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500; style: "normal" };

let fonts: Promise<Font[]> | null = null;

async function loadInter(): Promise<Font[]> {
  try {
    const css = await fetch(
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap",
      { headers: { "User-Agent": "node" }, signal: AbortSignal.timeout(8000) }
    ).then((response) => response.text());

    const faces = Array.from(
      css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+\.ttf)\)/g)
    );
    return await Promise.all(
      faces.map(async ([, weight, url]) => ({
        name: "Inter",
        weight: Number(weight) as 400 | 500,
        style: "normal" as const,
        data: await fetch(url, { signal: AbortSignal.timeout(8000) }).then((r) => r.arrayBuffer()),
      }))
    );
  } catch {
    return [];
  }
}

function inter(): Promise<Font[]> {
  fonts ??= loadInter();
  return fonts;
}

/** Bigger for short titles, smaller for long ones, so every title fits in about three lines. */
function titleSize(text: string): number {
  if (text.length <= 28) return 76;
  if (text.length <= 52) return 64;
  if (text.length <= 80) return 54;
  return 44;
}

interface CardProps {
  /** The big line: a post title, a note, the site's name. */
  title: string;
  /** Under the title, smaller: a summary, or who said it. */
  subtitle?: string;
  /** Right side of the footer: date, kind. */
  meta?: string;
  /** Quotes read in a lighter weight. */
  quote?: boolean;
}

export async function card({ title, subtitle, meta, quote }: CardProps): Promise<ImageResponse> {
  const loaded = await inter();
  const size = quote ? Math.min(titleSize(title), 56) : titleSize(title);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px 64px",
          background: PAPER,
          color: INK,
          fontFamily: loaded.length ? "Inter" : undefined,
        }}
      >
        <div style={{ display: "flex", fontSize: 28, fontWeight: 500, color: INK }}>Onurhan Demir</div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 980 }}>
          <div
            style={{
              display: "flex",
              fontSize: size,
              fontWeight: quote ? 400 : 500,
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              color: INK,
              whiteSpace: "pre-wrap",
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div
              style={{
                display: "flex",
                marginTop: 24,
                fontSize: 30,
                lineHeight: 1.35,
                color: INK_2,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 24,
            borderTop: `1px solid ${RULE}`,
            fontSize: 24,
            color: INK_2,
          }}
        >
          <span>onurhan.dev</span>
          {meta && <span>{meta}</span>}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: loaded }
  );
}

export function shortDate(date: string): string {
  return new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s.,:;—-]+$/, "")}…`;
}
