import Link from "next/link";

/*
  The list every page shares with the home page: "Name, note" on the left,
  a date on the right, the whole line is the link.
*/

export interface PlainLine {
  name: string;
  note?: string;
  href: string;
  when?: string;
  dateTime?: string;
  external?: boolean;
}

export function Lines({ items }: { items: PlainLine[] }) {
  return (
    <ul className="lines">
      {items.map((item) => {
        const label = (
          <>
            <span className="name">{item.name}</span>
            {item.note && (
              <>
                <span className="comma">, </span>
                <span className="note">{item.note}</span>
              </>
            )}
          </>
        );

        return (
          <li key={item.href + item.name}>
            <div className="row">
              {item.external ? (
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              ) : (
                <Link href={item.href}>{label}</Link>
              )}
              {item.when && (
                <time className="when" dateTime={item.dateTime}>
                  {item.when}
                </time>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
