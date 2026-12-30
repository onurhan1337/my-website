import { Icon } from "./icons";
import { SECTION_ICONS, SECTIONS, type Layout, type SectionKey } from "./model";

/*
  Add section. The product lists the theme's sections here; this page only
  has its own five, so what can be added is what was hidden.
*/

export function AddSection({ layout, onAdd }: { layout: Layout; onAdd: (key: SectionKey) => void }) {
  const waiting = layout.order.filter((key) => layout.hidden.includes(key));

  if (!waiting.length) {
    return (
      <div className="st-pad">
        <div className="st-message">
          <Icon name="plusSquare" />
          <p>Every section is on the page</p>
          <p>Hide one and you can add it back from here.</p>
        </div>
      </div>
    );
  }

  return (
    <ul className="st-pad st-cards">
      {waiting.map((key) => (
        <li key={key}>
          <button type="button" className="st-card" onClick={() => onAdd(key)}>
            <Icon name={SECTION_ICONS[key]} className="st-card-icon" />
            {SECTIONS[key]}
            <Icon name="plus" className="st-card-add" />
          </button>
        </li>
      ))}
    </ul>
  );
}
