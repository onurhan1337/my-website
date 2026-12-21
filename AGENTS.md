# AGENTS.md

Notes for coding agents working on this repository. Humans: see README.md.

## What this is

Personal site of Onurhan Demir, Developer Advocate at ikas, based in **Ankara**
(not Istanbul). Next.js 16 static export, Tailwind v4, deployed as static
assets behind a Cloudflare Worker.

The design goal is "extremely minimal, extremely considered": one column,
one typeface (Inter), two inks, and care in the interactions. When in doubt,
take something away.

## Commands

- `pnpm dev`: dev server on :3000
- `pnpm build`: static export to `out/`, then copies Markdown twins next to
  their pages (`scripts/agent-files.mjs`)
- Stop `pnpm dev` before `pnpm build`. Both use `.next/`; a build under a
  running dev server leaves it serving stale CSS. (A custom `distDir` doesn't
  help: with `output: "export"` Next still builds in `.next/` and only moves
  the export.)
- `npx tsc --noEmit`: typecheck (the Worker in `worker/` is checked on its own)

## Where things live

- `app/(about)/page.tsx` + `components/home/*`: the home page. Copy for both
  languages is in `components/home/copy.ts`; list data in `lib/home.ts`
  (each line has an optional `tr` variant).
- `components/studio/*`: Studio, a pocket version of ikas Studio. Its look and
  vocabulary are taken from the real editor; keep them faithful.
- `content/*.mdx` posts, `thoughts/*.mdx` notes. Frontmatter is validated by
  `lib/schemas.ts`. Posts in Turkish set `lang: "tr"`.
- `components/mdx.tsx`, `components/code-block.tsx`: article rendering.
- `components/interactive-components/*`: figures inside posts. They use the
  shared figure shell in `app/globals.css` (`.figure`, `.figure-head`, …).
- `lib/agents.ts`: Markdown twins, `/llms.txt`, `/llms-full.txt`. If you add a
  page type, add its Markdown here too.
- `public/fonts/`: Inter, variable, two subsets (Latin, preloaded in
  `app/layout.tsx`; Latin Extended for Turkish). File names carry a content
  hash and are cached immutably; rename the file and update `globals.css` and
  the preload if you replace one. `assets/fonts/`: static WOFF cuts for the
  OG cards (`lib/og.tsx`), since next/og can't read woff2. No font is fetched
  from a third party, at build or at runtime.
- `worker/index.ts`: serves Markdown to clients that ask for it, redirects
  removed pages (`worker/redirects.ts`, mirrored in `public/_redirects`).
- `public/skills/`: skills.onurhan.dev. A plain static site, not Next pages:
  `index.html` lists the skills, each skill has a folder with its own page and
  look. `worker/index.ts` serves it on the subdomain without the `/skills`
  prefix. The skills themselves live in onurhan1337/skills. To add one: a
  folder here, a block in `index.html`, a line in `llms.txt` and `sitemap.xml`.

## Design system rules

- Colors only from tokens: `paper`, `well`, `ink`, `ink-2`, `ink-3`, `rule`,
  plus `positive`, `negative`, `attention`, `info`, `code` for meaning. Never
  hardcode hex in components; dark mode depends on it.
- `ink-3` is for markers, separators and disabled states, not for text a
  reader needs.
- Sizes: `text-caption` 13, `text-small` 14, `text-body` 16, `text-title` 28.
  Weights 400 and 500 only. `tabular-nums` on anything that changes.
- Lists read "Name, note … date" (`components/lines.tsx`, `.row`).

## Motion rules

From Emil Kowalski's and Jakub Krehel's skills, applied here:

- Animate only with a reason: state change, feedback, explanation. Nothing on
  high-frequency or keyboard-triggered actions.
- Curves: `--ease-out` for enter/exit, `--ease-in-out` for movement,
  `--ease-drawer` for panels. Never ease-in. UI under 300ms.
- Never scale from 0; start at 0.95+ with opacity. Exits shorter than enters.
- Transitions (interruptible) for interactive state; keyframes for one-shots.
- Hover styles only under `(hover: hover) and (pointer: fine)`.
- Respect `prefers-reduced-motion`: keep opacity, drop movement.
- Tailwind/lightningcss drops `color-mix(var(...))` inside `@keyframes`:
  put the color in a custom property outside and reference it.
- Page transitions use React's `<ViewTransition>` (`components/transitions.tsx`,
  CSS under "View transitions" in `globals.css`). Wrap every new page's
  content in `<PageTransition>`; give internal links `transitionTypes`
  (`FORWARD` into something, `BACK` out of it). Only one title may travel,
  the clicked line's into its page: wrap list titles in `<SharedTitle href>`
  and the page heading in `<DetailTitle href>`; never give two mounted
  elements the same name. Browser back/forward don't animate (React skips
  popstate), by design.

## Content

- Don't invent facts about Onurhan's work, numbers, or employers. Figures on
  the home page are fetched at build time (`lib/home.ts`).
- Removed posts/projects must get a redirect in both `public/_redirects` and
  `worker/redirects.ts`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
