import type { ReactNode } from "react";

interface DocsExplorerProps {
  url: string;
  quickStart?: string[];
  docs?: Array<{ name: string; path: string; url?: string }>;
  apiExplorer?: {
    local?: string;
    production?: string;
  };
}

/* Quick-start steps that are commands read as code; the rest read as words. */
const COMMAND = /^(bunx?|npm|npx|pnpm|yarn|git|wrangler|curl|openssl)\s/;

const bare = (href: string) =>
  href.replace(/^https?:\/\//, "").replace(/\/$/, "");

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption text-ink-2">{label}</span>
      {children}
    </div>
  );
}

/* The site's own row: "Name, note", the whole line is the link, ↗ on the right. */
function LinkRow({
  name,
  note,
  href,
}: {
  name: string;
  note: string;
  href: string;
}) {
  return (
    <li>
      <div className="row">
        <a href={href} target="_blank" rel="noopener noreferrer">
          <span className="name">{name}</span>
          <span className="comma">, </span>
          <span className="note">
            {/* Inline-block, so narrow screens don't capitalize the path's first letter. */}
            <span className="inline-block max-w-full font-mono text-caption [overflow-wrap:anywhere]">
              {note}
            </span>
          </span>
        </a>
        <span className="when" aria-hidden="true">
          ↗
        </span>
      </div>
    </li>
  );
}

export function DocsExplorer({
  url,
  quickStart,
  docs,
  apiExplorer,
}: DocsExplorerProps) {
  const getDocUrl = (path: string) => {
    return `https://github.com/onurhan1337/kevi/blob/master/${path}`;
  };

  return (
    <div className="figure">
      <div className="figure-head">
        <span className="figure-title">Docs and API explorer</span>
      </div>

      <div className="figure-body flex flex-col gap-6">
        <p className="text-ink-2">
          The deployed instance ships with Scalar-powered docs at{" "}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink"
          >
            {bare(url)}
          </a>
          , so you can try every endpoint, with built-in auth helpers, without
          cloning the repo.
        </p>

        {quickStart && quickStart.length > 0 && (
          <Section label="Quick start">
            <ol className="flex flex-col">
              {quickStart.map((step, index) => (
                <li key={`${index}-${step}`}>
                  <div className="flex items-baseline gap-3 py-[5px]">
                    <span className="w-4 shrink-0 text-caption tabular-nums text-ink-3">
                      {index + 1}
                    </span>
                    <span
                      className={
                        COMMAND.test(step)
                          ? "min-w-0 font-mono text-caption text-ink [overflow-wrap:anywhere]"
                          : "min-w-0 text-ink"
                      }
                    >
                      {step}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {docs && docs.length > 0 && (
          <Section label="Documentation">
            <ul className="lines">
              {docs.map((doc) => (
                <LinkRow
                  key={doc.path}
                  name={doc.name}
                  note={doc.path}
                  href={doc.url || getDocUrl(doc.path)}
                />
              ))}
            </ul>
          </Section>
        )}

        {apiExplorer && (apiExplorer.production || apiExplorer.local) && (
          <Section label="API explorer">
            <ul className="lines">
              {apiExplorer.production && (
                <LinkRow
                  name="Production"
                  note={bare(apiExplorer.production)}
                  href={apiExplorer.production}
                />
              )}
              {apiExplorer.local && (
                // Somewhere on the reader's own machine: a line, not a link.
                <li>
                  <div className="px-2 py-[5px]">
                    <span className="text-ink">Local development</span>
                    <span className="text-ink-2 max-[539px]:hidden">, </span>
                    <span className="font-mono text-caption text-ink-2 max-[539px]:block">
                      {bare(apiExplorer.local)}
                    </span>
                  </div>
                </li>
              )}
            </ul>
          </Section>
        )}
      </div>

      <div className="figure-foot">
        When you need infra details, the docs also walk through Wrangler login,
        namespace creation, admin/master tokens, and typegen, so you can
        replicate the setup exactly rather than guess.
      </div>
    </div>
  );
}
