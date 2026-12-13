/*
  What the Studio line shows when you hover it on a wide screen: a small
  drawing of the editor it opens. The selection walks down the page and the
  matching row in the panel follows, so the idea reads before the click.
*/

const SECTIONS = [76, 116, 156, 196];
const ROWS = [38, 52, 66, 80, 94];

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

        {/* Panel: rail, page selector, section rows */}
        <rect className="sp-surface" width="92" height="240" />
        <path className="sp-border" d="M92.5 0V240M18.5 0V240" />
        <rect className="sp-emboss" x="4" y="22" width="10" height="10" rx="2.5" />
        <rect className="sp-faint" x="6.5" y="9" width="5" height="5" rx="1.5" />
        <rect className="sp-faint" x="6.5" y="40" width="5" height="5" rx="1.5" />
        <rect className="sp-outline" x="24" y="8" width="62" height="12" rx="3" />
        <rect className="sp-ink" x="29" y="13" width="26" height="2.5" rx="1.25" />
        <rect className="sp-faint" x="25" y="28" width="22" height="2.5" rx="1.25" />

        <g className="sp-row-track">
          <rect className="sp-row-on" x="22" y={ROWS[0] - 3} width="66" height="11" rx="3" />
        </g>
        {ROWS.map((y) => (
          <g key={y}>
            <circle className="sp-section" cx="30" cy={y + 2.5} r="2.5" />
            <rect className="sp-ink" x="36" y={y + 1.25} width={30 + ((y * 7) % 18)} height="2.5" rx="1.25" />
          </g>
        ))}

        {/* Bar: device toggle, Publish */}
        <rect className="sp-surface" x="92.5" width="227.5" height="20" />
        <path className="sp-border" d="M92.5 20.5H320" />
        <rect className="sp-well" x="194" y="6" width="22" height="8" rx="2" />
        <rect className="sp-emboss" x="195" y="7" width="10" height="6" rx="1.5" />
        <rect className="sp-accent" x="292" y="5.5" width="22" height="9" rx="2" />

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
