"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { IkasMark } from "@/components/ikas-mark";

/*
  The same introduction in both of my languages. Switching is one quiet
  crossfade, shared with the rest of the page, and the paragraph eases to
  its new height.
*/

type Voice = "en" | "tr";

const voices: Record<Voice, string> = {
  en: "Developer Advocate and Frontend Developer at ikas. I help developers build apps and themes on ikas.",
  tr: "ikas’ta Developer Advocate ve Frontend Developer’ım. Geliştiricilerin ikas üzerinde uygulama ve tema geliştirmesine yardım ediyorum.",
};

function Words({ text }: { text: string }) {
  const words = text.split(" ");
  // Only the first "ikas" is a link.
  const linkAt = words.findIndex((word) => /^ikas(\S*)$/.test(word));
  return (
    <>
      {words.map((word, index, all) => {
        const tail = index < all.length - 1 ? " " : "";
        const match = index === linkAt && /^ikas(\S*)$/.exec(word);
        if (match) {
          return (
            <span key={index}>
              <a
                href="https://ikas.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline decoration-ink-3 decoration-1 underline-offset-[3px] transition-colors hover:decoration-ink"
              >
                <IkasMark size="0.8em" className="ikas-inline" />
                ikas
              </a>
              {match[1] + tail}
            </span>
          );
        }
        return (
          <span key={index}>
            {word + tail}
          </span>
        );
      })}
    </>
  );
}

interface BioProps {
  /** The language on the page right now. */
  lang: Voice;
  /** The language the reader picked; the switch follows it at once. */
  selected: Voice;
  label: string;
  onChange: (lang: Voice) => void;
}

export function Bio({ lang, selected, label, onChange }: BioProps) {
  const [height, setHeight] = useState<number | null>(null);
  const inner = useRef<HTMLParagraphElement>(null);

  // The paragraph eases to its new height instead of jumping.
  useLayoutEffect(() => {
    const node = inner.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      onChange(selected === "en" ? "tr" : "en");
    }
  }

  return (
    <div className="mt-5">
      <div
        data-i18n=""
        className="overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{ height: height ?? "auto" }}
      >
        <p ref={inner} lang={lang} className="text-ink-2">
          <Words text={voices[lang]} />
        </p>
      </div>

      {/* Both languages named, the knob sits beside the one you're reading. */}
      <div
        role="radiogroup"
        aria-label={label}
        className="mt-4 inline-flex items-center gap-2 text-small"
        onKeyDown={onKeyDown}
      >
        <button
          type="button"
          role="radio"
          aria-checked={selected === "en"}
          tabIndex={selected === "en" ? 0 : -1}
          onClick={() => onChange("en")}
          className={selected === "en" ? "text-ink" : "text-ink-2 transition-colors hover:text-ink"}
        >
          English
        </button>
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          data-on={selected === "tr" ? "" : undefined}
          onClick={() => onChange(selected === "en" ? "tr" : "en")}
          className="flex py-1"
        >
          <span className="knob">
            <i />
          </span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={selected === "tr"}
          tabIndex={selected === "tr" ? 0 : -1}
          onClick={() => onChange("tr")}
          lang="tr"
          className={selected === "tr" ? "text-ink" : "text-ink-2 transition-colors hover:text-ink"}
        >
          Türkçe
        </button>
      </div>
    </div>
  );
}
