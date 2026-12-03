// VS Code-style quick picker used by Quick Open (Ctrl+P) and the Command Palette (Ctrl+Shift+P).
import { useEffect, useMemo, useRef, useState } from "react";

export interface PickItem { id: string; label: string; detail?: string; hint?: string; run: () => void }

export function QuickPick(p: {
  placeholder: string;
  initial?: string;
  items: (query: string) => PickItem[];
  onClose: () => void;
  empty: string;
}) {
  const [q, setQ] = useState(p.initial ?? "");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => p.items(q).slice(0, 80), [q, p]);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    document.querySelector(`.qp-list [data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const pick = (i: number) => {
    const it = list[i];
    if (!it) return;
    p.onClose();
    it.run();
  };
  return (
    <div className="qp-backdrop" onMouseDown={(e) => e.target === e.currentTarget && p.onClose()}>
      <div className="qp" role="dialog" aria-label={p.placeholder}>
        <input
          ref={input}
          className="qp-input"
          value={q}
          placeholder={p.placeholder}
          aria-label={p.placeholder}
          role="combobox"
          aria-expanded="true"
          aria-controls="qp-list"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") (e.preventDefault(), p.onClose());
            else if (e.key === "ArrowDown") (e.preventDefault(), setSel((s) => Math.min(list.length - 1, s + 1)));
            else if (e.key === "ArrowUp") (e.preventDefault(), setSel((s) => Math.max(0, s - 1)));
            else if (e.key === "Enter") (e.preventDefault(), pick(sel));
          }}
        />
        <ul className="qp-list" id="qp-list" role="listbox">
          {list.length === 0 && <li className="qp-empty">{p.empty}</li>}
          {list.map((it, i) => (
            <li key={it.id} data-i={i} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onMouseDown={(e) => (e.preventDefault(), pick(i))}>
              <span className="qp-label">{it.label}</span>
              {it.detail && <span className="qp-detail">{it.detail}</span>}
              {it.hint && <kbd className="qp-hint">{it.hint}</kbd>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
