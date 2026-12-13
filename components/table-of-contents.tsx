"use client";

import { useEffect, useState } from "react";
import type { TableOfContentsProps } from "@/types";

/*
  Contents for a long post. On a narrow screen it's a short list above the
  article. On a wide one it moves into the right margin, stays put while you
  read, and marks the section you're in. The mark changes color only: it
  moves with every scroll, so it doesn't animate.
*/
export default function TableOfContents({
  headings,
  label = "On this page",
}: TableOfContentsProps & { label?: string }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const targets = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((node): node is HTMLElement => Boolean(node));
    if (!targets.length) return;

    // The current section is the last heading that has crossed the upper third.
    const update = () => {
      const line = window.innerHeight * 0.33;
      let current: string | null = null;
      for (const node of targets) {
        if (node.getBoundingClientRect().top <= line) current = node.id;
      }
      setActive(current ?? targets[0].id);
    };

    update();
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [headings]);

  if (headings.length < 2) return null;

  return (
    <nav aria-label={label} className="toc">
      <div className="toc-inner">
        <p className="toc-label">{label}</p>
        <ol>
          {headings.map((heading) => (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                aria-current={active === heading.id ? "location" : undefined}
              >
                {heading.title}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
