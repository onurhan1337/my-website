"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { EMAIL, elsewhere } from "@/lib/home";

import { Icon, type IconName } from "./icons";
import { FONTS, type Font, type Layout, type Scheme } from "./model";
import { Segment } from "./segment";
import { useEscape } from "./use-escape";

/*
  Global Settings, as ikas Studio draws it in content mode, piece by piece:

  - Home: a row per setting, with what it holds at its right.
  - Text Styles: the theme's styles as cards ("Default" tag, font, size),
    then the store's own Global Font.
  - Color: the theme's palette as 34px rows (swatch, name, hex).
  - Color Schemes: a card per scheme with a small preview; a card opens the
    scheme's own colors, still inside the panel.
  - Theme Settings: a tree of groups and settings; a group that comes from
    the theme carries a lock, and a setting opens in a popover.

  The theme here is this site. What a merchant may change in content mode,
  the reader can change too: the global font and the page's scheme, both
  published like the rest. The theme's own values are shown, not edited.
*/

const THEME = "Onurhan Demir";

type SchemeKey = "light" | "dark";
type View = "home" | "text" | "color" | "schemes" | SchemeKey | "settings";

const TITLES: Record<View, string> = {
  home: "Global Settings",
  text: "Text Styles",
  color: "Color",
  schemes: "Color Schemes",
  light: "Light",
  dark: "Dark",
  settings: "Theme Settings",
};

const TEXT_STYLES = [
  { name: "Title", size: 28 },
  { name: "Body", size: 16, isDefault: true },
  { name: "Small", size: 14 },
  { name: "Caption", size: 13 },
];

const COLORS = [
  { name: "Paper", token: "--color-paper" },
  { name: "Well", token: "--color-well" },
  { name: "Ink", token: "--color-ink" },
  { name: "Ink 2", token: "--color-ink-2" },
  { name: "Ink 3", token: "--color-ink-3" },
  { name: "Rule", token: "--color-rule" },
  { name: "Positive", token: "--color-positive" },
  { name: "Negative", token: "--color-negative" },
  { name: "Attention", token: "--color-attention" },
  { name: "Info", token: "--color-info" },
];

/*
  Both schemes are shown whatever the panel itself is in, so they carry
  their values here; they are the site's tokens as globals.css defines them
  for light and for dark.
*/
const SCHEME_ROLES = [
  { name: "Background", light: "#FFFFFF", dark: "#101011" },
  { name: "Surface", light: "#F5F5F7", dark: "#1A1A1C" },
  { name: "Heading", light: "#1D1D1F", dark: "#EDEDF0" },
  { name: "Text", light: "#6E6E73", dark: "#A1A1A6" },
  { name: "Muted", light: "#A1A1A6", dark: "#6E6E73" },
  { name: "Border", light: "#E8E8ED", dark: "#252528" },
];

const SCHEME_LOOKS = {
  light: { "--bg": "#ffffff", "--edge": "#e8e8ed", "--head": "#1d1d1f", "--text": "#6e6e73" },
  dark: { "--bg": "#101011", "--edge": "#252528", "--head": "#ededf0", "--text": "#a1a1a6" },
} as Record<SchemeKey, React.CSSProperties>;

const SCHEMES: { key: Scheme; label: string }[] = [
  { key: "auto", label: "Auto" },
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
];

const CONTACT = [
  { name: "Email", value: EMAIL, href: `mailto:${EMAIL}` },
  ...elsewhere.map((line) => ({ name: line.name, value: line.href.replace(/^https:\/\//, ""), href: line.href })),
];

/** The palette as the page has it right now, following scheme changes. */
function usePalette(scheme: Scheme): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      setValues(
        Object.fromEntries(COLORS.map(({ token }) => [token, style.getPropertyValue(token).trim().toUpperCase()]))
      );
    };
    const frame = requestAnimationFrame(read);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", read);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", read);
    };
  }, [scheme]);

  return values;
}

interface GlobalSettingsProps {
  layout: Layout;
  onFont: (font: Font) => void;
  onScheme: (scheme: Scheme) => void;
}

export function GlobalSettings({ layout, onFont, onScheme }: GlobalSettingsProps) {
  const [view, setView] = useState<View>("home");
  const palette = usePalette(layout.scheme);
  const font = FONTS.find((item) => item.key === layout.font) ?? FONTS[0];

  if (view === "home") {
    return (
      <div className="st-gv">
        <p className="st-heading">{TITLES.home}</p>
        <div className="st-pad st-gv-rows">
          <Row icon="type" title={TITLES.text} onClick={() => setView("text")}>
            <span className="st-gv-aa" style={{ fontFamily: font.family }}>
              Aa
            </span>
            {font.label}
          </Row>
          <Row icon="drop" title={TITLES.color} onClick={() => setView("color")}>
            <span className="st-gv-strip" aria-label={`${COLORS.length} colors`} role="img">
              {COLORS.map(({ token }) => (
                <i key={token} style={{ background: `var(${token})` }} />
              ))}
            </span>
          </Row>
          <Row icon="colors" title={TITLES.schemes} onClick={() => setView("schemes")}>
            {Object.keys(SCHEME_LOOKS).length}
          </Row>
          <Row icon="layout" title={TITLES.settings} onClick={() => setView("settings")}>
            1
          </Row>
        </div>
      </div>
    );
  }

  return (
    <div className="st-gv">
      <Header title={TITLES[view]} onBack={() => setView(view === "light" || view === "dark" ? "schemes" : "home")} />

      <div className="st-gv-body" key={view}>
        {view === "text" && <TextStyles fontKey={layout.font} onFont={onFont} />}

        {view === "color" && (
          <>
            <SourceLabel />
            <div className="st-gv-colors">
              {COLORS.map(({ name, token }) => (
                <div key={token} className="st-gv-color">
                  <span className="st-gv-color-swatch" style={{ "--swatch": `var(${token})` } as React.CSSProperties} />
                  <span className="st-gv-color-name">{name}</span>
                  <span className="st-gv-color-hex">{palette[token] ?? ""}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {view === "schemes" && <ColorSchemes scheme={layout.scheme} onScheme={onScheme} onOpen={setView} />}

        {(view === "light" || view === "dark") && (
          <div className="st-pad st-cards">
            <div className="st-gv-scheme-stage">
              <SchemeLook scheme={view} />
            </div>
            {SCHEME_ROLES.map((role) => (
              <div key={role.name} className="st-gv-card">
                <span className="st-gv-color-swatch" data-large="" style={{ "--swatch": role[view] } as React.CSSProperties} />
                <span className="st-gv-color-name">{role.name}</span>
                <span className="st-gv-color-hex">{role[view]}</span>
              </div>
            ))}
          </div>
        )}

        {view === "settings" && <ThemeSettings />}
      </div>
    </div>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="st-gv-head">
      <button type="button" className="st-gv-back" aria-label="Back" onClick={onBack}>
        <Icon name="arrowLeft" size={14} />
      </button>
      {title}
    </header>
  );
}

function Row({
  icon,
  title,
  onClick,
  children,
}: {
  icon: IconName;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" className="st-gv-row" onClick={onClick}>
      <Icon name={icon} size={14} className="st-gv-row-icon" />
      <span className="st-gv-row-title">{title}</span>
      <span className="st-gv-row-value">{children}</span>
      <Icon name="chevronRight" className="st-gv-row-arrow" />
    </button>
  );
}

/** "{theme} [Theme]" over the theme's items, "Local" over the store's own. */
function SourceLabel({ local }: { local?: boolean }) {
  return (
    <div className="st-gv-source">
      {local ? (
        "Local"
      ) : (
        <>
          {THEME}
          <span className="st-gv-tag">Theme</span>
        </>
      )}
    </div>
  );
}

function TextStyles({ fontKey, onFont }: { fontKey: Font; onFont: (font: Font) => void }) {
  const [open, setOpen] = useState(false);
  const font = FONTS.find((item) => item.key === fontKey) ?? FONTS[0];
  const field = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!field.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEscape(open, () => setOpen(false));

  return (
    <>
      <SourceLabel />
      <div className="st-gv-texts">
        {TEXT_STYLES.map((style) => (
          <div key={style.name} className="st-gv-text-style">
            <span className="st-gv-text-name">{style.name}</span>
            <span className="st-gv-text-desc">
              {style.isDefault && <span className="st-gv-tag">Default</span>}
              <span className="st-gv-text-font">{font.label}</span>
              <span>{style.size}px</span>
            </span>
          </div>
        ))}
      </div>

      <SourceLabel local />
      <div className="st-gv-field" ref={field}>
        <span className="st-gv-field-title" id="st-global-font">
          Global Font
        </span>
        <button
          type="button"
          className="st-gv-input"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="st-global-font"
          onClick={() => setOpen(!open)}
        >
          <span style={{ fontFamily: font.family }}>{font.label}</span>
          <Icon name="chevronDown" size={16} className="st-gv-input-chevron" />
        </button>
        {open && (
          <ul className="st-gv-menu" role="listbox" aria-labelledby="st-global-font">
            {FONTS.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item.key === fontKey}
                  style={{ fontFamily: item.family }}
                  onClick={() => {
                    onFont(item.key);
                    setOpen(false);
                  }}
                >
                  {item.label}
                  {item.key === fontKey && <Icon name="check" size={14} className="st-gv-check" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/*
  The product's tree: a group row (chevron, name, the theme's lock), its
  settings indented under it with the data icon. A setting opens in a
  popover beside the panel, read-only here, as the theme defined it.
*/
function ThemeSettings() {
  const [expanded, setExpanded] = useState(true);
  const [selected, setSelected] = useState<{ index: number; top: number } | null>(null);

  return (
    <div className="st-pad">
      <div
        className="st-gv-node"
        data-group=""
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setExpanded(!expanded);
          }
        }}
      >
        <Icon name="chevronDown" size={16} className="st-gv-node-chevron" />
        <span className="st-gv-node-name">Contact</span>
        <span
          className="st-gv-node-lock"
          data-tip={`This setting group is from ${THEME} Theme and cannot be edited.`}
          data-tip-side="right"
        >
          <Icon name="lock" size={16} />
        </span>
      </div>

      {expanded && (
        <div className="st-gv-children">
          {CONTACT.map((item, index) => (
            <button
              key={item.name}
              type="button"
              className="st-gv-node"
              aria-pressed={selected?.index === index}
              onClick={(event) => {
                const top = event.currentTarget.getBoundingClientRect().top;
                setSelected(selected?.index === index ? null : { index, top });
              }}
            >
              <Icon name="database" size={16} className="st-gv-node-icon" />
              <span className="st-gv-node-name">{item.name}</span>
            </button>
          ))}
        </div>
      )}

      {selected && <SettingPopover item={CONTACT[selected.index]} top={selected.top} onClose={() => setSelected(null)} />}
    </div>
  );
}

/** The setting as its popover shows it: a type title, its name, its value. */
function SettingPopover({
  item,
  top,
  onClose,
}: {
  item: (typeof CONTACT)[number];
  top: number;
  onClose: () => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  useEscape(true, onClose);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement;
      if (card.current?.contains(target) || target.closest(".st-gv-children")) return;
      onClose();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [onClose]);

  const host = typeof document === "undefined" ? null : document.querySelector(".st-chrome");
  if (!host) return null;

  return createPortal(
    <div
      ref={card}
      className="st-gv-popover"
      role="dialog"
      aria-label={item.name}
      style={{ top: Math.max(12, Math.min(top - 8, window.innerHeight - 260)) }}
    >
      <div className="st-gv-popover-head">
        Text
        <button type="button" className="st-gv-popover-close" aria-label="Close" onClick={onClose}>
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="st-gv-popover-body">
        <label className="st-gv-field-title" htmlFor="st-setting-name">
          Display Name
        </label>
        <input id="st-setting-name" className="st-gv-input" value={item.name} readOnly />
        <label className="st-gv-field-title" htmlFor="st-setting-value">
          Default
        </label>
        <input id="st-setting-value" className="st-gv-input" value={item.value} readOnly />
      </div>
      <div className="st-gv-popover-foot">
        <span>Set by the {THEME} theme.</span>
        <a
          href={item.href}
          target={item.href.startsWith("mailto:") ? undefined : "_blank"}
          rel="noopener noreferrer"
          className="st-gv-popover-open"
        >
          Open
          <Icon name="external" size={14} />
        </a>
      </div>
    </div>,
    host
  );
}

/** A scheme in miniature: a heading, some text and its two buttons. */
function SchemeLook({ scheme }: { scheme: SchemeKey }) {
  return (
    <span className="st-gv-look" style={SCHEME_LOOKS[scheme]} aria-hidden="true">
      <span>
        <b>Aa</b>
        <em>aa</em>
      </span>
      <span>
        <i />
        <i />
      </span>
    </span>
  );
}

/*
  The theme's schemes as cards, then the store's own choice: which of them
  the page wears. Auto leaves it to the reader's system.
*/
function ColorSchemes({
  scheme,
  onScheme,
  onOpen,
}: {
  scheme: Scheme;
  onScheme: (scheme: Scheme) => void;
  onOpen: (scheme: SchemeKey) => void;
}) {
  return (
    <>
      <SourceLabel />
      <div className="st-gv-schemes">
        {(["light", "dark"] as const).map((key) => (
          <button key={key} type="button" className="st-gv-card" onClick={() => onOpen(key)}>
            <SchemeLook scheme={key} />
            <span className="st-gv-card-text">
              {TITLES[key]}
              {scheme === key && <span className="st-gv-tag">Default</span>}
            </span>
          </button>
        ))}
      </div>

      <SourceLabel local />
      <div className="st-gv-field">
        <span className="st-gv-field-title">Page Scheme</span>
        <Segment label="Page Scheme" options={SCHEMES} value={scheme} onChange={onScheme} radio />
      </div>
    </>
  );
}
