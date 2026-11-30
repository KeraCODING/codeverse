import type { QueryResult } from "./session";

export function ResultTable({ r, highlightRows }: { r: QueryResult; highlightRows?: Set<number> }) {
  return (
    <div className="lab-scroll">
      <table className="lab-table db-result">
        <thead>
          <tr>
            {r.columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.values.map((row, i) => (
            <tr key={i} className={highlightRows?.has(i) ? "db-hi" : undefined}>
              {row.map((v, j) => (
                <td key={j} className={v === null ? "muted" : typeof v === "number" ? "db-num" : undefined}>
                  {v === null ? "NULL" : v instanceof Uint8Array ? `<blob ${v.length} B>` : String(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
