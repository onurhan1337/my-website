/*
  What the Studio line shows when you hover it on a wide screen: a small
  drawing of the editor it opens. The selection walks down the page and the
  matching row in the panel follows, so the idea reads before the click.
*/

const SECTIONS = [76, 116, 156, 196];
const ROWS = [47, 61, 75, 89, 103];

function Lines({ x, y, widths }: { x: number; y: number; widths: number[] }) {
  return (
    <>
      {widths.map((width, index) => (
        <rect key={index} className="sp-ink" x={x} y={y + index * 6} width={width} height={2.5} rx={1.25} />
      ))}
    </>
  );
}

export function StudioPeek() {
  return (
    <div className="sp">
      <svg viewBox="0 0 320 240" role="img" aria-label="A small drawing of the Studio editor">
        <rect className="sp-canvas" width="320" height="240" />

        {/* Panel: the page selector, Sections and Add section, rows, places */}
        <rect className="sp-surface" width="92" height="240" />
        <rect className="sp-well" x="6" y="6" width="70" height="12" rx="3" />
        <rect className="sp-strong" x="10" y="9.5" width="5" height="5" rx="1.5" />
        <rect className="sp-ink" x="20" y="10.75" width="28" height="2.5" rx="1.25" />
        <path className="sp-close" d="M81 10l4 4M85 10l-4 4" />
        <rect className="sp-well" x="6" y="23" width="80" height="12" rx="3" />
        <rect className="sp-thumb" x="7.5" y="24.5" width="37.5" height="9" rx="2" />
        <rect className="sp-ink" x="17" y="27.75" width="18" height="2.5" rx="1.25" />
        <rect className="sp-faint" x="55" y="27.75" width="22" height="2.5" rx="1.25" />

        <g className="sp-row-track">
          <rect className="sp-row-on" x="6" y={ROWS[0] - 3} width="80" height="11" rx="3" />
        </g>
        {ROWS.map((y) => (
          <g key={y}>
            <rect className="sp-faint" x="16" y={y} width="5" height="5" rx="1.5" />
            <rect className="sp-ink" x="27" y={y + 1.25} width={26 + ((y * 7) % 18)} height="2.5" rx="1.25" />
          </g>
        ))}
        {[214, 226].map((y, index) => (
          <g key={y}>
            <rect className="sp-faint" x="16" y={y} width="5" height="5" rx="1.5" />
            <rect className="sp-ink" x="27" y={y + 1.25} width={index ? 28 : 36} height="2.5" rx="1.25" />
          </g>
        ))}

        {/* Bar: the preview's width, Publish */}
        <rect className="sp-surface" x="92" width="228" height="24" />
        <rect className="sp-well" x="184" y="7" width="44" height="10" rx="2.5" />
        <rect className="sp-thumb" x="185.5" y="8.5" width="11" height="7" rx="1.5" />
        <rect className="sp-faint" x="213" y="10.75" width="10" height="2.5" rx="1.25" />
        <rect className="sp-accent" x="290" y="7" width="24" height="10" rx="2.5" />

        {/* The page, framed on the canvas */}
        <rect className="sp-page" x="150" y="32" width="112" height="220" rx="3" />
        <rect className="sp-ink" x="158" y="42" width="34" height="3" rx="1.5" />
        <path className="sp-border" d="M158 51.5H254" />
        <Lines x={158} y={57} widths={[92, 78]} />
        {SECTIONS.map((y) => (
          <g key={y}>
            <rect className="sp-faint" x="158" y={y} width="18" height="2.5" rx="1.25" />
            <Lines x={158} y={y + 8} widths={[88, 66, 80]} />
          </g>
        ))}

        {/* The selection: an orange outline and its little toolbar */}
        <g className="sp-sel-track">
          <rect className="sp-sel" x="153.5" y={SECTIONS[0] - 4.5} width="105" height="33" rx="2" />
          <rect className="sp-tool" x="264" y={SECTIONS[0] + 9} width="9" height="19" rx="2" />
        </g>
      </svg>
      <p className="sp-caption">
        Click, press <kbd>S</kbd>, or type <kbd>ikas</kbd> anywhere.
      </p>
    </div>
  );
}
