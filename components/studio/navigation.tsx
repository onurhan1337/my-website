import { Icon, type IconName } from "./icons";

/*
  The editor's other places, by name at the foot of the panel. The product
  had them as an icon rail down the side; now they are words, lined up
  under the section list's own icons and names.
*/

export type Place = "values" | "build";

const PLACES: { key: Place; label: string; icon: IconName }[] = [
  { key: "values", label: "Global Settings", icon: "swatches" },
  { key: "build", label: "Build on ikas", icon: "book" },
];

export function Navigation({ current, onOpen }: { current: string; onOpen: (place: Place) => void }) {
  return (
    <nav className="st-nav" aria-label="Studio">
      {PLACES.map(({ key, label, icon }) => (
        <button key={key} type="button" className="st-nav-row" aria-pressed={current === key} onClick={() => onOpen(key)}>
          <Icon name={icon} className="st-nav-icon" />
          {label}
        </button>
      ))}
    </nav>
  );
}
