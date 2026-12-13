"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/*
  A 404 that tries to help. The address you typed is compared with every page
  the site has, by overlapping letter triples, and the closest one is offered
  if it's close enough to be a real guess rather than noise.
*/

export interface Candidate {
  title: string;
  href: string;
  kind: string;
}

function trigrams(text: string): Set<string> {
  const clean = ` ${text.toLowerCase().replace(/[^a-z0-9ğüşöçı]+/g, " ").trim()} `;
  const grams = new Set<string>();
  for (let index = 0; index < clean.length - 2; index++) grams.add(clean.slice(index, index + 3));
  return grams;
}

function similarity(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  a.forEach((gram) => {
    if (b.has(gram)) shared++;
  });
  return shared / (a.size + b.size - shared || 1);
}

export function ClosestPage({ candidates }: { candidates: Candidate[] }) {
  const [state, setState] = useState<{ path: string; match: Candidate | null } | null>(null);

  useEffect(() => {
    let path = window.location.pathname;
    try {
      path = decodeURIComponent(path);
    } catch {}
    const wanted = trigrams(path.split("/").filter(Boolean).join(" "));
    let best: Candidate | null = null;
    let score = 0;
    for (const candidate of candidates) {
      const value = Math.max(
        similarity(wanted, trigrams(candidate.href)),
        similarity(wanted, trigrams(candidate.title))
      );
      if (value > score) {
        score = value;
        best = candidate;
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setState({ path, match: score >= 0.22 ? best : null });
  }, [candidates]);

  return (
    <div className="transition-opacity duration-300" style={{ opacity: state ? 1 : 0 }}>
      <p className="mt-3 text-ink-2">
        Nothing lives at <span className="font-mono text-small">{state?.path ?? "this address"}</span>.
        {state?.match ? " Maybe you meant:" : " It may have moved, or never existed."}
      </p>

      {state?.match && (
        <ul className="lines mt-8">
          <li>
            <div className="row">
              <Link href={state.match.href}>
                <span className="name">{state.match.title}</span>
              </Link>
              <span className="when">{state.match.kind}</span>
            </div>
          </li>
        </ul>
      )}
    </div>
  );
}
