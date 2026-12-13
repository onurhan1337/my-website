import { MDXRemote } from "next-mdx-remote/rsc";
import Image from "next/image";
import Link from "next/link";
import React, { type ReactNode } from "react";
import { highlight } from "sugar-high";
import { CodeBlock, CodeFile } from "./code-block";
import { slugify } from "@/lib/utils";
import {
  TaskSimulator,
  RaceConditionVisualizer,
  GoroutineScheduler,
  ChannelSimulator,
  UnbufferedChannelDemo,
  RealtimeAudioFlow,
  ApiRequest,
  FlowSteps,
  ProcessSteps,
} from "./interactive-components";
import { DocsExplorer } from "./docs-explorer";
import { CodePlayground } from "./interactive-components/code-playground";

interface TableData {
  headers: string[];
  rows: string[][];
}

import type { LinkCardProps, BuyMeACoffeeProps } from "@/types";

/* Languages that read better unhighlighted: a JS tokenizer dims every
   dash and @ in a shell command. Comment lines still step back. */
const PLAIN = new Set(["bash", "sh", "shell", "zsh", "console", "env", "dotenv", "ini", "text", "txt", "plaintext", "diff"]);

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightPlain(code: string): string {
  return code
    .split("\n")
    .map((line) =>
      /^\s*#/.test(line)
        ? `<span class="sh__token--comment">${escapeHtml(line)}</span>`
        : escapeHtml(line)
    )
    .join("\n");
}

/** Drop indentation every line shares, so a block indented in the source isn't in the page. */
function dedent(code: string): string {
  const lines = code.split("\n");
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.match(/^[ \t]*/)![0].length);
  const common = indents.length ? Math.min(...indents) : 0;
  return common ? lines.map((line) => line.slice(common)).join("\n") : code;
}

/*
  Posts name a file with a bold line right above its code. That label belongs
  to the block, so it's moved into the block's header.
*/
const FILE_LABEL = /^\*\*([^*\n]+?\.[A-Za-z0-9]{1,6})\*\*[ \t]*\n+(```[^\n]*\n[\s\S]*?\n```)[ \t]*$/gm;

function prepare(source: string): string {
  return source.replace(
    FILE_LABEL,
    (_, name: string, fence: string) => `<CodeFile name="${name}">\n\n${fence}\n\n</CodeFile>`
  );
}

function Table({ data }: { data: TableData }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            {data.headers.map((header, index) => (
              <th key={index}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CustomLink(props: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const href = props.href || "";

  if (href.startsWith("/")) {
    return (
      <Link href={href} {...props}>
        {props.children}
      </Link>
    );
  }

  if (href.startsWith("#")) {
    return <a {...props} />;
  }

  return <a target="_blank" rel="noopener noreferrer" {...props} />;
}

function RoundedImage(props: React.ComponentProps<typeof Image>) {
  return (
    <Image
      {...props}
      alt={props.alt || ""}
      className="outlined rounded-lg"
      loading={props.loading || "lazy"}
      quality={props.quality || 85}
    />
  );
}

function Callout({ children }: { children: React.ReactNode }) {
  return <aside className="callout">{children}</aside>;
}

function ListCard({ title, items }: { title?: string; items: string[] }) {
  return (
    <div className="list-card rounded-lg bg-well px-5 py-4 text-small">
      {title && <p className="font-medium">{title}</p>}
      <ul className="text-ink-2">
        {items.map((item, index) => (
          <li key={index} className="flex gap-3">
            <span className="text-ink-3" aria-hidden="true">
              —
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProsCard({ title, pros }: { title?: string; pros: string[] }) {
  return <ListCard title={title} items={pros} />;
}

function ConsCard({ title, cons }: { title?: string; cons: string[] }) {
  return <ListCard title={title} items={cons} />;
}

/** "github.com/…/supabase/client.ts": where a link goes, short enough to scan. */
function shortUrl(link: string): string {
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./, "");
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length <= 2) return [host, ...parts].join("/");
    return [host, "…", ...parts.slice(-2)].join("/");
  } catch {
    return link;
  }
}

/* A list of links reads like the lists on the rest of the site. */
function LinkCardList({ cards }: { cards: LinkCardProps[] }) {
  return (
    <ul className="lines">
      {cards.map((card) => (
        <li key={card.title}>
          <div className="row">
            <a href={card.link} target="_blank" rel="noopener noreferrer">
              <span className="name">{card.title}</span>
              <span className="comma">, </span>
              <span className="note">{shortUrl(card.link)}</span>
            </a>
            <span className="when" aria-hidden="true">
              ↗
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function LinkCard({ title, link }: LinkCardProps) {
  return (
    <a href={link} target="_blank" rel="noopener noreferrer">
      {title} ↗
    </a>
  );
}

function normalizeCodeString(children: ReactNode): string {
  if (React.isValidElement(children)) {
    return String(
      (children.props as { children?: unknown })?.children ?? children
    );
  }
  return typeof children === "string" ? children : String(children);
}

function Code({
  children,
  className,
  ...props
}: {
  children: ReactNode;
  className?: string;
  [key: string]: unknown;
}) {
  const codeString = normalizeCodeString(children);
  const language = /language-([\w-]+)/.exec(className ?? "")?.[1];

  // Inline code: a word or two in a sentence.
  if (!language && !codeString.includes("\n")) {
    return <code {...props}>{codeString}</code>;
  }

  const code = dedent(codeString.replace(/\n+$/, ""));
  const html = language && PLAIN.has(language) ? highlightPlain(code) : highlight(code);

  return <CodeBlock code={code} html={html} language={language} />;
}

/** The plain text of a heading, even when it holds inline code or a link. */
function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement(node)) {
    return textOf((node.props as { children?: ReactNode }).children);
  }
  return "";
}

/* Headings carry a link to themselves; a "#" appears in the margin on hover. */
function createHeading(level: 1 | 2 | 3 | 4 | 5 | 6) {
  const Component = ({ children }: { children: ReactNode }) => {
    const slug = slugify(textOf(children));
    // The "#" sits in the margin for the eye; screen readers hear only the heading.
    return React.createElement(
      `h${level}`,
      { id: slug },
      children,
      React.createElement(
        "a",
        { href: `#${slug}`, className: "anchor", "aria-hidden": true, tabIndex: -1 },
        "#"
      )
    );
  };
  Component.displayName = `Heading${level}`;
  return Component;
}

export function BuyMeACoffee({ username }: BuyMeACoffeeProps) {
  return (
    <p className="text-small">
      <a
        href={`https://buymeacoffee.com/${username}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Support this content
      </a>
    </p>
  );
}

function Pre({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

const components = {
  pre: Pre,
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  a: CustomLink,
  Image: RoundedImage,
  Callout,
  CodeFile,
  ProsCard,
  ConsCard,
  code: Code,
  Table,
  LinkCard,
  LinkCardList,
  BuyMeACoffee,
  TaskSimulator,
  RaceConditionVisualizer,
  GoroutineScheduler,
  ChannelSimulator,
  UnbufferedChannelDemo,
  CodePlayground,
  RealtimeAudioFlow,
  ApiRequest,
  FlowSteps,
  ProcessSteps,
  DocsExplorer,
};

export function CustomMDX({ source }: { source: string }) {
  return <MDXRemote source={prepare(source)} components={components} />;
}
