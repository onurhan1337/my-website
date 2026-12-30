import { Icon, type IconName } from "./icons";

/*
  The product's button group: a gray well, a white thumb that slides to the
  picked option. With nothing picked (another panel is open) the thumb is
  gone, and comes back in place rather than sliding in from somewhere.
*/

interface SegmentProps<Key extends string> {
  label: string;
  options: { key: Key; label: string; icon?: IconName; tip?: string }[];
  value: Key | null;
  onChange: (key: Key) => void;
  /** Icons only, their labels as tooltips. */
  compact?: boolean;
  /** One of these is always picked, so it's a set of radios; otherwise they're toggles. */
  radio?: boolean;
}

export function Segment<Key extends string>({ label, options, value, onChange, compact, radio }: SegmentProps<Key>) {
  const index = options.findIndex((option) => option.key === value);

  // Radios are one Tab stop: arrows pick the next one, around the ends.
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].key);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return (
    <div
      className="st-segment"
      role={radio ? "radiogroup" : "group"}
      aria-label={label}
      onKeyDown={radio ? onKeyDown : undefined}
      style={{ "--count": options.length, "--index": Math.max(index, 0) } as React.CSSProperties}
    >
      {index >= 0 && <span className="st-thumb" aria-hidden="true" />}
      {options.map((option) => {
        const picked = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            role={radio ? "radio" : undefined}
            aria-checked={radio ? picked : undefined}
            aria-pressed={radio ? undefined : picked}
            tabIndex={radio && !picked ? -1 : undefined}
            aria-label={compact ? option.label : undefined}
            data-on={picked ? "" : undefined}
            data-tip={compact ? (option.tip ?? option.label) : undefined}
            onClick={() => onChange(option.key)}
          >
            {option.icon && <Icon name={option.icon} />}
            {!compact && option.label}
          </button>
        );
      })}
    </div>
  );
}
