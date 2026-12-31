/*
  Everything the home page lists, in the order it lists it.
  Lines read "Name, note". `peek` is shown beside the column on wide screens.
*/

export interface Line {
  name: string;
  note?: string;
  /** The Turkish version, where the line reads differently. */
  tr?: { name?: string; note?: string; href?: string };
  href: string;
  external?: boolean;
  when?: string;
  peek?: string;
  /** Opens Studio instead of following the link. */
  studio?: boolean;
  /** Live figure for the right-hand side. */
  tally?: TallyKey;
  made?: Line[];
}

export type TallyKey = "quzz" | "site" | "zen";

export interface Tally {
  kind: "downloads" | "stars";
  /** Exact count when it was fetched. */
  counted: number;
  /** ISO date the count was taken. */
  countedAt: string;
  /** Per day, for the estimate shown between builds. Zero for stars. */
  rate: number;
}

export const work: Line[] = [
  {
    name: "ikas",
    note: "Developer Advocate & Frontend",
    href: "https://ikas.com",
    external: true,
    when: "2026 – Now",
    made: [
      {
        name: "Studio",
        note: "where merchants shape their store",
        tr: { note: "mağazaların şekillendiği editör" },
        href: "#studio",
        studio: true,
        peek: "studio",
      },
      {
        name: "ikas Builders",
        note: "the developer portal",
        tr: { note: "geliştirici portalı" },
        href: "https://builders.ikas.com",
        external: true,
      },
    ],
  },
  {
    name: "Kizzle Studio",
    note: "Founder",
    tr: { note: "Kurucu" },
    href: "https://kizzle.studio",
    external: true,
    when: "2025 – 2026",
    made: [
      {
        name: "Iron Athletics Club",
        note: "an ikas theme, 20 pages in 23 days",
        tr: { note: "bir ikas teması, 23 günde 20 sayfa" },
        href: "/projects/iron-athletics-club",
        peek: "/images/projects/iron-athletics-club.webp",
      },
    ],
  },
  {
    name: "Insider One",
    note: "Software Developer",
    href: "/work#insider-one",
    when: "2024 – 2025",
  },
  { name: "ION Labs", note: "Frontend Engineer", href: "/work#ion-labs", when: "2024" },
  {
    name: "Utilify",
    note: "Frontend Engineer",
    href: "/work#utilify",
    when: "2023 – 2024",
  },
];

export const software: Line[] = [
  {
    name: "quzz",
    note: "tracing for React Server Components",
    tr: { note: "React Server Components için izleme" },
    href: "/blog/turning-idea-into-tool-quzz",
    tally: "quzz",
  },
  {
    name: "Asta",
    note: "an AI SaaS, built end to end",
    tr: { note: "uçtan uca kurduğum bir yapay zekâ SaaS’ı" },
    href: "/projects/asta",
    peek: "/images/projects/asta.webp",
  },
  {
    name: "Kevi",
    note: "a multi-tenant key-value API for the edge",
    tr: { note: "edge için çok kiracılı bir key-value API" },
    href: "/blog/kevi-app",
  },
  {
    name: "Recoil",
    note: "notes you can search by meaning",
    tr: { note: "anlamına göre aranabilen notlar" },
    href: "/projects/recoil",
  },
  {
    name: "Zen",
    note: "kanban for small teams",
    tr: { note: "küçük ekipler için kanban" },
    href: "/projects/zen",
    peek: "/images/projects/zen.webp",
    tally: "zen",
  },
  {
    name: "Skills",
    note: "things I taught my coding agent",
    tr: { note: "kodlama asistanıma öğrettiklerim" },
    href: "https://skills.onurhan.dev",
    external: true,
    made: [
      {
        name: "Oil painting",
        note: "turns product photos into oil paintings",
        tr: { note: "ürün fotoğraflarını yağlı boyaya çeviriyor" },
        href: "https://skills.onurhan.dev/oil-painting/",
        external: true,
      },
      {
        name: "Which one?",
        note: "shows you a few versions of a page, finishes the one you keep",
        tr: { note: "sayfanın birkaç hâlini gösteriyor, seçtiğini bitiriyor" },
        href: "https://skills.onurhan.dev/which-one/",
        external: true,
      },
      {
        name: "Long text",
        note: "checks your site in every language, fixes what breaks",
        tr: { note: "siteni her dilde kontrol ediyor, bozulanı düzeltiyor" },
        href: "https://skills.onurhan.dev/long-text/",
        external: true,
      },
      {
        name: "Show your work",
        note: "turns what your agent found into a report your team can read",
        tr: { note: "asistanının bulduklarını ekibinin okuyacağı bir rapora çeviriyor" },
        href: "https://skills.onurhan.dev/show-your-work/",
        external: true,
      },
    ],
  },
  {
    name: "This site",
    note: "open source",
    tr: { name: "Bu site", note: "açık kaynak" },
    href: "https://github.com/onurhan1337/my-website",
    external: true,
    tally: "site",
  },
];

export const elsewhere: Line[] = [
  {
    name: "GitHub",
    note: "@onurhan1337",
    href: "https://github.com/onurhan1337",
    external: true,
  },
  {
    name: "X",
    note: "@onurhan1337",
    href: "https://x.com/onurhan1337",
    external: true,
  },
  {
    name: "YouTube",
    note: "@onurhandev",
    href: "https://youtube.com/@onurhandev",
    external: true,
  },
];

export const EMAIL = "onurhandtr@gmail.com";

/* Counted at build time. If a request fails, the last known figure stands. */
const fallback: Record<TallyKey, Tally> = {
  quzz: { kind: "downloads", counted: 1842, countedAt: "2026-12-12", rate: 27 / 7 },
  site: { kind: "stars", counted: 72, countedAt: "2026-12-12", rate: 0 },
  zen: { kind: "stars", counted: 36, countedAt: "2026-12-12", rate: 0 },
};

async function getJSON<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { accept: "application/json" },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function npmDownloads(name: string, fallbackTally: Tally): Promise<Tally> {
  const today = new Date().toISOString().slice(0, 10);
  const [total, week] = await Promise.all([
    getJSON<{ downloads: number; end: string }>(
      `https://api.npmjs.org/downloads/point/2020-01-01:${today}/${name}`
    ),
    getJSON<{ downloads: number }>(
      `https://api.npmjs.org/downloads/point/last-week/${name}`
    ),
  ]);
  if (!total || !week) return fallbackTally;
  return {
    kind: "downloads",
    counted: total.downloads,
    countedAt: total.end,
    rate: week.downloads / 7,
  };
}

async function githubStars(repo: string, fallbackTally: Tally): Promise<Tally> {
  const data = await getJSON<{ stargazers_count: number }>(
    `https://api.github.com/repos/${repo}`
  );
  if (!data) return fallbackTally;
  return {
    kind: "stars",
    counted: data.stargazers_count,
    countedAt: new Date().toISOString().slice(0, 10),
    rate: 0,
  };
}

export async function getTallies(): Promise<Record<TallyKey, Tally>> {
  const [quzz, site, zen] = await Promise.all([
    npmDownloads("quzz", fallback.quzz),
    githubStars("onurhan1337/my-website", fallback.site),
    githubStars("onurhan1337/zen", fallback.zen),
  ]);
  return { quzz, site, zen };
}
