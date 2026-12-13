"use client";

import { Check, ChevronRight } from "lucide-react";
import { useState } from "react";
import { FONTS, type Font, type Layout, type Scheme } from "./model";

/*
  Global Values, after ikas Studio's: summary cards that open in place.
  Font names are set in their own typeface, the way the real picker renders
  every family as itself.
*/

const SCHEMES: { key: Scheme; label: string }[] = [
  { key: "auto", label: "Auto" },
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
];

interface GlobalValuesProps {
  layout: Layout;
  onFont: (font: Font) => void;
  onScheme: (scheme: Scheme) => void;
}

export function GlobalValues({ layout, onFont, onScheme }: GlobalValuesProps) {
  const [open, setOpen] = useState<"text" | null>("text");
  const current = FONTS.find((font) => font.key === layout.font) ?? FONTS[0];

  return (
    <div className="st-values">
      <p className="st-heading">Global Values</p>

      <div className="st-card" data-open={open === "text" ? "" : undefined}>
        <button
          type="button"
          className="st-card-head"
          aria-expanded={open === "text"}
          onClick={() => setOpen(open === "text" ? null : "text")}
        >
          <span className="st-card-icon" style={{ fontFamily: current.family }}>
            Aa
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="st-card-title">Text Styles</span>
            <span className="st-card-sub">{current.label}</span>
          </span>
          <ChevronRight className="st-card-chevron" size={14} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="st-children" data-open={open === "text" ? "" : undefined}>
          <div>
            <p className="st-label">Global Font Family</p>
            <ul className="st-fonts" role="radiogroup" aria-label="Global Font Family">
              {FONTS.map((font) => (
                <li key={font.key}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={layout.font === font.key}
                    onClick={() => onFont(font.key)}
                    style={{ fontFamily: font.family }}
                  >
                    {font.label}
                    {layout.font === font.key && <Check size={14} strokeWidth={2} aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="st-card">
        <div className="st-card-head">
          <span className="st-card-icon st-swatch" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="min-w-0 flex-1">
            <span className="st-card-title">Color Schemes</span>
            <span className="st-card-sub">Background, text, borders</span>
          </span>
        </div>
        <div className="st-segment" role="radiogroup" aria-label="Color scheme">
          {SCHEMES.map((scheme) => (
            <button
              key={scheme.key}
              type="button"
              role="radio"
              aria-checked={layout.scheme === scheme.key}
              onClick={() => onScheme(scheme.key)}
            >
              {scheme.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
