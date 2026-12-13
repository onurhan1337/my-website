"use client";

import { useEffect, useState } from "react";
import { jobs, type Rich } from "@/lib/work";

/*
  Each job reads like a line on the home page, "Company, Role … Period",
  then what the work was and what came of it.

  Arriving at /work#id marks that job's line and lets the mark fade, the
  same highlighter as a linked heading in an article. :target covers a full
  page load; a Link from another page changes the URL with pushState, which
  doesn't move :target, so the hash is also read once after mount.
*/

const link =
  "underline decoration-ink-3 decoration-1 underline-offset-[3px] transition-colors hover:decoration-ink";

function RichText({ value }: { value: Rich }) {
  if (typeof value === "string") return value;
  return value.map((segment, index) =>
    typeof segment === "string" ? (
      segment
    ) : (
      <a key={index} href={segment.href} rel="noopener noreferrer" className={link}>
        {segment.text}
      </a>
    )
  );
}

function useArrival() {
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    // The hash only exists in the browser; read it once after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only value, after hydration
    if (jobs.some((job) => job.id === hash)) setId(hash);
  }, []);

  return id;
}

export function WorkList() {
  const arrived = useArrival();

  return (
    <div className="flex flex-col gap-14">
      {jobs.map((job) => (
        <article
          key={job.id}
          id={job.id}
          data-marked={job.id === arrived ? "" : undefined}
          className="group/job scroll-mt-8"
        >
          {/* Narrow screens: company and period share the first line, the role takes the next. */}
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 rounded-[3px] group-target/job:[animation:mark_2.8s_var(--ease-out)_both] group-data-marked/job:[animation:mark_2.8s_var(--ease-out)_both]">
            <div className="max-[540px]:contents @max-[540px]/site:contents">
              <h2 className="inline font-normal">{job.company}</h2>
              <span className="text-ink-2 max-[540px]:hidden @max-[540px]/site:hidden">, </span>
              <span className="text-ink-2 max-[540px]:col-span-2 @max-[540px]/site:col-span-2">
                {job.role}
              </span>
            </div>
            <span className="col-start-2 row-start-1 whitespace-nowrap text-ink-2 tabular-nums">
              {job.period}
            </span>
          </header>

          <p className="mt-2 text-ink-2">
            <RichText value={job.description} />
          </p>

          <ul className="mt-4 space-y-2 text-ink-2">
            {job.achievements.map((achievement, index) => (
              <li key={index} className="flex gap-3">
                <span className="text-ink-3" aria-hidden="true">
                  —
                </span>
                <span>
                  <RichText value={achievement} />
                </span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
