import { ViewTransition } from "react";

/*
  Page transitions, on React's <ViewTransition> and the browser's View
  Transitions API. Kept to three small ideas:

  1. The header holds still between inner pages. Only the content leaves
     and arrives; the header itself fades only when the home page (which
     has none) is on one side.
  2. One thing may travel: the title of the line the reader clicked, into
     the heading of the page it opens (components/shared-title.tsx). Never
     more than one, never between two lists, never back down to a line
     that may be off screen.
  3. Direction, small and vertical: going into something, the new page
     rises a few pixels into place; coming back out, it settles down.
     Links say which with transitionTypes; anything else crossfades.

  Timings and curves live in globals.css (View transitions). Browser back
  and forward don't animate: React leaves popstate alone so scroll and form
  state restore exactly.
*/

export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];

export const MOTION = {
  "nav-forward": "page-forward",
  "nav-back": "page-back",
  default: "page-fade",
};

/** Wrap each page's content: how it arrives, and how it leaves. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={MOTION} exit={MOTION} default="none">
      {children}
    </ViewTransition>
  );
}

/**
 * The heading of a post, a note or a project. It receives the clicked
 * line's title; arriving any other way, it comes and goes with the page.
 */
export function DetailTitle({ href, children }: { href: string; children: React.ReactNode }) {
  const name = titleName(href);
  if (!name) return children;
  return (
    <ViewTransition name={name} share="morph" enter={MOTION} exit={MOTION} default="none">
      {children}
    </ViewTransition>
  );
}

/** The shared name of the title of a post, a note or a project, from its URL. */
export function titleName(href: string): string | null {
  const match = /^\/(blog|thoughts|projects)\/([\w-]+)$/.exec(href);
  return match ? `title-${match[1]}-${match[2]}` : null;
}
