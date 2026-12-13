<div align="center">
  <img src="public/logo.svg" alt="Logo" width="56" height="48">
</div>

# onurhan.dev

Personal site of Onurhan Demir, Developer Advocate at ikas, in Ankara.

Small on purpose: one column, one typeface, two inks. The details are in the
interactions, and most of them are written down as comments next to the code.

## Running locally

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). `pnpm build` produces a
fully static export in `out/`.

## Where things are

- `app/` routes. The home page is `app/(about)/page.tsx`; blog, thoughts,
  projects and work each have their own folder. `feed.xml`, `llms.txt`,
  `sitemap.ts` and the Open Graph images are generated at build time.
- `content/` blog posts and `thoughts/` short notes, as MDX with frontmatter.
- `components/home/` the home page: header with the sun over Ankara and the
  visit tally, the bilingual introduction, the lists and the hover previews.
- `components/studio/` Studio, a pocket version of ikas Studio for the home
  page. Open it with `S` on the home page, by typing `ikas` anywhere, or at
  `/#studio`.
- `components/mdx.tsx`, `components/code-block.tsx` how articles render.
- `components/interactive-components/` the figures inside posts.
- `lib/home.ts` what the home page lists, and the npm and GitHub figures it
  fetches at build time. `lib/projects.ts` the projects.
- `app/globals.css` the whole design system: tokens, motion curves, prose,
  and the home, Studio and figure styles.

## Deploying

Static export served by Cloudflare Workers static assets (`wrangler.jsonc`,
`worker/index.ts`). `public/_headers` and `public/_redirects` ship with the
build; the redirects send removed posts and projects to their index pages.

## Using this as a starting point

The code is open; the writing, photos and personal details are mine. If you
fork it, replace those first.
