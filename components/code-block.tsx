"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

/*
  Code in an article.

  - A file name, when the post gives one, sits in the block's header.
  - Copy is always there, not only on hover; its label blurs into "Copied".
  - Long code opens in place: it shows enough to read the shape, fades out
    at the edge, and grows to its measured height when you ask for the rest.
*/

const FileName = createContext<string | null>(null);

/** Wraps a fenced block that a post introduced with a bold file name. */
export function CodeFile({ name, children }: { name: string; children: React.ReactNode }) {
  return <FileName.Provider value={name}>{children}</FileName.Provider>;
}

const COLLAPSE_AFTER = 18;
const PREVIEW_LINES = 12;

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  const swap = "col-start-1 row-start-1 transition-[opacity,filter] duration-200";

  return (
    <button type="button" className="code-copy" onClick={copy}>
      <span className={swap} style={{ opacity: copied ? 0 : 1, filter: copied ? "blur(2px)" : "none" }}>
        Copy
      </span>
      <span
        aria-hidden="true"
        className={swap}
        style={{ opacity: copied ? 1 : 0, filter: copied ? "none" : "blur(2px)" }}
      >
        Copied
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Code copied" : ""}
      </span>
    </button>
  );
}

interface CodeBlockProps {
  code: string;
  html: string;
  language?: string;
}

export function CodeBlock({ code, html, language }: CodeBlockProps) {
  const name = useContext(FileName);
  const lines = code.replace(/\n$/, "").split("\n").length;
  const collapsible = lines > COLLAPSE_AFTER;
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const pre = useRef<HTMLPreElement>(null);

  // Collapsed height is a whole number of lines, so the fade never cuts one in half.
  useLayoutEffect(() => {
    if (!collapsible || !pre.current) return;
    const measure = () => {
      const node = pre.current!;
      const style = getComputedStyle(node);
      const line = parseFloat(style.lineHeight);
      const padding = parseFloat(style.paddingTop);
      setHeight(open ? node.scrollHeight : Math.round(padding + line * PREVIEW_LINES));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pre.current);
    return () => observer.disconnect();
  }, [collapsible, open]);

  return (
    <figure className="code" data-collapsed={collapsible && !open ? "" : undefined}>
      {name ? (
        <figcaption className="code-head">
          <span className="code-name">{name}</span>
          <CopyButton code={code} />
        </figcaption>
      ) : (
        <CopyButton code={code} />
      )}
      <div
        ref={body}
        className="code-body"
        style={collapsible && height !== null ? { height } : undefined}
      >
        <pre ref={pre} data-language={language}>
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      </div>
      {collapsible && (
        <button
          type="button"
          className="code-more"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            if (open) {
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              body.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
            }
          }}
        >
          {open ? "Show less" : `Show all ${lines} lines`}
        </button>
      )}
    </figure>
  );
}
