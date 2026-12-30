import { Icon } from "./icons";
import { SECTION_ICONS, SECTIONS, type Layout, type SectionKey } from "./model";

/*
  Add section. The product lists the theme's sections here; this page only
  has its own five, so what can be added is what was hidden. Opened from a
  section on the canvas, it says where the pick will land.
*/

interface AddSectionProps {
  layout: Layout;
  after: SectionKey | null;
  onAdd: (key: SectionKey) => void;
}

export function AddSection({ layout, after, onAdd }: AddSectionProps) {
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
    <>
      {after && <p className="st-heading">After {SECTIONS[after]}</p>}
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
    </>
  );
}
