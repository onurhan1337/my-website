"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Line, Tally, TallyKey } from "@/lib/home";
import { EMAIL, elsewhere, software, work } from "@/lib/home";
import { AnkaraTime, Cetele } from "./head";
import { Bio } from "./bio";
import { COPY, LOCALE, localize, type Copy, type Lang } from "./copy";
import { StudioKey } from "./studio-key";
import { SharedTitle } from "@/components/shared-title";
import { FORWARD } from "@/components/transitions";
import { Studio } from "@/components/studio/studio";
import { openStudio } from "@/components/studio/model";
import { StudioPeek } from "@/components/studio/peek";

export interface Dated {
  title: string;
  href: string;
  date: string;
}

interface HomeProps {
  writing: Dated[];
  notes: Dated[];
  tallies: Record<TallyKey, Tally>;
}

/* ── Visits ───────────────────────────────────────────────────────────────
   The inline script in <head> counts sessions before paint. Here we only
   read what it wrote: how many visits, and when the previous one was. */

interface Visit {
  count: number;
  previous: number | null;
  firstOfSession: boolean;
}

function useVisit(): Visit | null {
  const [visit, setVisit] = useState<Visit | null>(null);

  useEffect(() => {
    try {
      const count = Number(localStorage.getItem("od:visits") ?? "1") || 1;
      const previous = Number(sessionStorage.getItem("od:prev")) || null;
      const firstOfSession = !document.documentElement.hasAttribute("data-seen");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable in the browser, after hydration
      setVisit({ count, previous, firstOfSession });
    } catch {
      setVisit({ count: 1, previous: null, firstOfSession: false });
    }

    // Once the page has assembled itself, it doesn't do it again this session.
    const timer = window.setTimeout(() => {
      document.documentElement.dataset.seen = "";
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  return visit;
}

/* ── Figures ──────────────────────────────────────────────────────────────
   Counted when the site was built. Downloads keep climbing between builds,
   so the figure shown adds an estimate from last week's pace. */

function TallyFigure({ tally, lang, copy }: { tally: Tally; lang: Lang; copy: Copy }) {
  const locale = LOCALE[lang];
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const [shown, setShown] = useState(tally.counted);

  useEffect(() => {
    if (!tally.rate) return;
    const since = (Date.now() - Date.parse(tally.countedAt)) / 86400000;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the estimate depends on the reader's clock, not the build's
    setShown(Math.round(tally.counted + Math.max(0, since) * tally.rate));
  }, [tally]);

  const noun = tally.kind === "downloads" ? copy.downloads : copy.stars;
  const counted = whole.format(tally.counted);
  const date = day.format(Date.parse(tally.countedAt));
  const title =
    tally.kind === "downloads" ? copy.downloadsTitle(counted, date) : copy.starsTitle(counted, date);

  return (
    <span
      className="when inline-flex items-center gap-1.5"
      role="img"
      aria-label={copy.about(compact.format(shown), noun)}
      title={title}
    >
      <svg
        width="9"
        height="9"
        viewBox="0 0 10 10"
        aria-hidden="true"
        className="opacity-70"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {tally.kind === "downloads" ? (
          <path d="M5 1.25v7M2.25 5.75 5 8.5l2.75-2.75" />
        ) : (
          <path d="m5 1.2 1.15 2.4 2.6.35-1.9 1.8.47 2.6L5 7.1 2.68 8.35l.47-2.6-1.9-1.8 2.6-.35L5 1.2Z" />
        )}
      </svg>
      {compact.format(shown)}
    </span>
  );
}

/* ── Lines ─────────────────────────────────────────────────────────────── */

interface RowProps {
  line: Line;
  /** The line's name is the title of the page it opens, so the two travel as one. */
  shared?: boolean;
  tallies?: Record<TallyKey, Tally>;
  when?: React.ReactNode;
  onPeek: Peek;
  lang: Lang;
}

type Peek = (src: string | null, row: HTMLElement) => void;

function RowLabel({ line, shared }: { line: Line; shared: boolean }) {
  return (
    <>
      {shared ? (
        <SharedTitle href={line.href}>
          <span className="name">{line.name}</span>
        </SharedTitle>
      ) : (
        <span className="name">{line.name}</span>
      )}
      {line.note && (
        <>
          <span className="comma">, </span>
          <span className="note">{line.note}</span>
        </>
      )}
    </>
  );
}

function Row({ line: source, shared, tallies, when, onPeek, lang }: RowProps) {
  const copy = COPY[lang];
  const line = localize(source, lang, copy);
  // A project's line carries its own name; "quzz" opening a post about it doesn't.
  const travels = !line.studio && !line.external && (shared || line.href.startsWith("/projects/"));
  const right =
    when ??
    (line.studio ? (
      <StudioKey copy={copy} />
    ) : line.tally && tallies ? (
      <TallyFigure tally={tallies[line.tally]} lang={lang} copy={copy} />
    ) : line.when ? (
      <span className="when">{line.when}</span>
    ) : null);

  const label = <RowLabel line={line} shared={travels} />;

  return (
    <li>
      <div
        className="row"
        onMouseEnter={(event) => onPeek(line.peek ?? null, event.currentTarget)}
        onFocus={(event) => onPeek(line.peek ?? null, event.currentTarget)}
      >
        {line.studio ? (
          <button type="button" onClick={openStudio} aria-keyshortcuts="S">
            {label}
          </button>
        ) : line.external ? (
          <a href={line.href} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ) : (
          <Link href={line.href} transitionTypes={FORWARD}>
            {label}
          </Link>
        )}
        {right}
      </div>
      {line.made && (
        <ul className="tree">
          {line.made.map((child) => (
            <Row key={child.name} line={child} tallies={tallies} onPeek={onPeek} lang={lang} />
          ))}
        </ul>
      )}
    </li>
  );
}

function CopyEmailRow({ copy }: { copy: Copy }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  }

  return (
    <li>
      <div className="row">
        <button type="button" onClick={copyEmail} aria-label={copy.copyLabel(EMAIL)}>
          <span className="name">{copy.email}</span>
          <span className="comma">, </span>
          <span className="note">{EMAIL}</span>
        </button>
        <span className="when" data-hint="">
          <span aria-live="polite">{copied ? copy.copied : ""}</span>
          <span aria-hidden="true">{copied ? copy.copied : copy.copy}</span>
        </span>
      </div>
    </li>
  );
}

/* ── Sections ──────────────────────────────────────────────────────────── */

/** When each beat of the first-visit wave starts. Gaps shrink: 110, 110, 80, 60, 40, 30. */
const AT = {
  head: 0,
  bio: 110,
  work: 220,
  software: 300,
  writing: 360,
  notes: 400,
  elsewhere: 430,
} as const;

function at(ms: number) {
  return { "--at": `${ms}ms` } as React.CSSProperties;
}

function Section({
  id,
  label,
  href,
  children,
}: {
  id: keyof typeof AT;
  label: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="home-section"
      data-section={id}
      data-label={label}
      data-in="fade"
      style={at(AT[id])}
    >
      <h2>
        {href ? (
          <Link href={href} className="transition-colors hover:text-ink" transitionTypes={FORWARD}>
            {label}
          </Link>
        ) : (
          label
        )}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

function DatedWhen({ date, previous, lang }: { date: string; previous: number | null; lang: Lang }) {
  const isNew = previous !== null && Date.parse(date) > previous;
  const monthYear = new Intl.DateTimeFormat(LOCALE[lang], { month: "short", year: "numeric" });
  return (
    <span
      className="when"
      data-new={isNew ? "" : undefined}
      title={isNew ? COPY[lang].newSince : undefined}
    >
      {monthYear.format(new Date(`${date.slice(0, 10)}T12:00:00`))}
    </span>
  );
}

const VOICE_KEY = "od:voice";

/*
  Language. The switch answers at once; the words on the page fade out for
  a beat, change together, and come back. One crossfade, not a performance.
*/
function useLanguage() {
  const [lang, setLang] = useState<Lang>("en");
  const [shown, setShown] = useState<Lang>("en");
  const timer = useRef<number | undefined>(undefined);

  // A returning reader gets their language back without a show.
  useEffect(() => {
    try {
      if (localStorage.getItem(VOICE_KEY) === "tr") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- a saved language is only readable after hydration
        setLang("tr");
        setShown("tr");
      }
    } catch {}
    document.documentElement.dataset.langReady = "";
    return () => window.clearTimeout(timer.current);
  }, []);

  const change = useCallback(
    (next: Lang) => {
      if (next === lang) return;
      try {
        localStorage.setItem(VOICE_KEY, next);
      } catch {}
      const root = document.documentElement;
      root.dataset.lang = next;
      setLang(next);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setShown(next);
        return;
      }
      root.dataset.swapping = "";
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setShown(next);
        requestAnimationFrame(() => delete root.dataset.swapping);
      }, 120);
    },
    [lang]
  );

  return { lang, shown, change };
}

const peekImages = [...work, ...software]
  .flatMap((line) => [line, ...(line.made ?? [])])
  .map((line) => line.peek)
  .filter((src): src is string => Boolean(src) && src !== "studio");

interface PeekState {
  src: string | null;
  y: number;
  glide: boolean;
}

/*
  The preview follows the line under the pointer. Appearing, it fades in
  place; moving from one previewed line to the next, it glides.
*/
function usePeek() {
  const sections = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const preloaded = useRef(false);
  const [peek, setPeek] = useState<PeekState>({ src: null, y: 0, glide: false });

  const show: Peek = useCallback((src, row) => {
    setPeek((previous) => {
      if (!src) return { ...previous, src: null, glide: false };
      const box = sections.current?.getBoundingClientRect();
      const height = stage.current?.offsetHeight ?? 0;
      if (!box) return previous;
      const top = row.getBoundingClientRect().top - box.top;
      const y = Math.round(Math.min(Math.max(0, top), box.height - height));
      return { src, y, glide: previous.src !== null };
    });
  }, []);

  // Fetch the previews the first time the pointer comes near, not on load.
  const warm = useCallback(() => {
    if (preloaded.current) return;
    preloaded.current = true;
    for (const src of peekImages) new Image().src = src;
  }, []);

  const hide = useCallback(
    () => setPeek((previous) => ({ ...previous, src: null, glide: false })),
    []
  );

  return { peek, show, hide, warm, sections, stage };
}

export function Home({ writing, notes, tallies }: HomeProps) {
  const visit = useVisit();
  const { peek, show: setPeek, hide, warm, sections, stage } = usePeek();
  const { lang, shown, change } = useLanguage();
  const previous = visit?.previous ?? null;
  const copy = COPY[shown];

  return (
    <>
      <header className="home-head" data-in="lead" style={at(AT.head)}>
        <h1 className="name-sign font-medium">
          <span className="name-plain">Onurhan Demir</span>
          <span className="signature" aria-hidden="true">
            <span className="signature-ink" data-text="Onurhan Demir" />
            <span className="signature-pen" />
          </span>
        </h1>
        <AnkaraTime copy={copy} />
        {visit && <Cetele visits={visit.count} fresh={visit.firstOfSession} copy={copy} />}
      </header>

      <div data-in="support" style={at(AT.bio)}>
        <Bio lang={shown} selected={lang} label={COPY[lang].language} onChange={change} />
      </div>

      <div
        ref={sections}
        lang={shown}
        className="home-sections mt-16"
        data-i18n=""
        onMouseEnter={warm}
        onMouseLeave={hide}
      >
        <Section id="work" label={copy.work} href="/work">
          {work.map((line) => (
            <Row key={line.name} line={line} onPeek={setPeek} lang={shown} />
          ))}
        </Section>

        <Section id="software" label={copy.software} href="/projects">
          {software.map((line) => (
            <Row key={line.name} line={line} tallies={tallies} onPeek={setPeek} lang={shown} />
          ))}
        </Section>

        <Section id="writing" label={copy.writing} href="/blog">
          {writing.map((post) => (
            <Row
              key={post.href}
              line={{ name: post.title, href: post.href }}
              shared
              when={<DatedWhen date={post.date} previous={previous} lang={shown} />}
              onPeek={setPeek}
              lang={shown}
            />
          ))}
        </Section>

        <Section id="notes" label={copy.notes} href="/thoughts">
          {notes.map((note) => (
            <Row
              key={note.href + note.title}
              line={{ name: note.title, href: note.href }}
              shared
              when={<DatedWhen date={note.date} previous={previous} lang={shown} />}
              onPeek={setPeek}
              lang={shown}
            />
          ))}
        </Section>

        <Section id="elsewhere" label={copy.elsewhere}>
          {elsewhere.map((line) => (
            <Row key={line.name} line={line} onPeek={setPeek} lang={shown} />
          ))}
          <CopyEmailRow copy={copy} />
          <Row
            line={{ name: "RSS", note: copy.rss, href: "/feed.xml", external: true }}
            onPeek={setPeek}
            lang={shown}
          />
        </Section>

        <div
          className="peek"
          data-on={peek.src ? "" : undefined}
          data-gliding={peek.glide ? "" : undefined}
          aria-hidden="true"
        >
          <div
            ref={stage}
            className="peek-stage outlined"
            style={{ "--y": `${peek.y}px` } as React.CSSProperties}
          >
            {peek.src === "studio" ? (
              <StudioPeek key="studio" />
            ) : (
              // A plain img: the export is unoptimized, and the preview needs no layout box.
              // eslint-disable-next-line @next/next/no-img-element
              peek.src && <img key={peek.src} src={peek.src} alt="" decoding="async" />
            )}
          </div>
        </div>
      </div>

      <Studio
        outline={{
          work: work.map((line) => line.name),
          software: software.map((line) => line.name),
          writing: writing.map((post) => post.title),
          notes: notes.map((note) => note.title),
          elsewhere: [...elsewhere.map((line) => line.name), "Email", "RSS"],
        }}
      />
    </>
  );
}
