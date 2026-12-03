// One embedded terminal (xterm.js on a real PTY). Copy: Ctrl+Shift+C or selection; paste:
// Ctrl+Shift+V or right-click. Nothing is ever typed into it by GhostCoder.
import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { channel, invoke, type TermEvent } from "./api";
import { emit } from "../../core/events/bus";

interface Props {
  shell: string;
  visible: boolean;
  fontSize: number;
  scrollback: number;
  onExit: () => void;
  onError: (msg: string) => void;
}

const THEME = {
  background: "#0b0915", foreground: "#e6e0f8", cursor: "#a78bfa", cursorAccent: "#0b0915", selectionBackground: "#8b5cf655",
  black: "#1b1730", red: "#f07a8a", green: "#5fc59a", yellow: "#e0b45c", blue: "#6aa8ff", magenta: "#c4a8ff", cyan: "#56d4e8", white: "#d8d2ee",
  brightBlack: "#5d5680", brightRed: "#ff9aa8", brightGreen: "#7fe0b4", brightYellow: "#f0cd7e", brightBlue: "#8fc0ff", brightMagenta: "#ddc8ff", brightCyan: "#82e6f4", brightWhite: "#ffffff",
};

export function TerminalView(p: Props) {
  const host = useRef<HTMLDivElement>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const idRef = useRef<number | null>(null);
  const cb = useRef(p);
  cb.current = p;

  useEffect(() => {
    if (!host.current) return;
    const term = new Terminal({ fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace', fontSize: p.fontSize, scrollback: p.scrollback, cursorBlink: true, theme: THEME, allowProposedApi: false });
    const fit = new FitAddon();
    fitRef.current = fit;
    term.loadAddon(fit);
    term.open(host.current);
    try {
      fit.fit();
    } catch {
      /* hidden at mount */
    }
    let closed = false;
    term.attachCustomKeyEventHandler((e) => {
      if (e.type !== "keydown") return true;
      if (e.ctrlKey && e.shiftKey && e.code === "KeyC") {
        void navigator.clipboard?.writeText(term.getSelection());
        return false;
      }
      if (e.ctrlKey && e.shiftKey && e.code === "KeyV") {
        void navigator.clipboard?.readText().then((t) => idRef.current && invoke("term_write", { id: idRef.current, data: t }));
        return false;
      }
      return true;
    });
    const onContext = (ev: MouseEvent) => {
      ev.preventDefault();
      void navigator.clipboard?.readText().then((t) => idRef.current && invoke("term_write", { id: idRef.current, data: t }));
    };
    host.current.addEventListener("contextmenu", onContext);
    const input = term.onData((data) => {
      if (idRef.current) void invoke("term_write", { id: idRef.current, data }).catch(() => {});
    });
    const resize = term.onResize(({ cols, rows }) => {
      if (idRef.current) void invoke("term_resize", { id: idRef.current, cols, rows }).catch(() => {});
    });
    void (async () => {
      const ch = await channel<TermEvent>((m) => {
        if (m.kind === "data") term.write(m.data);
        else {
          term.write("\r\n\x1b[90m[process exited]\x1b[0m\r\n");
          cb.current.onExit();
        }
      });
      try {
        const id = await invoke<number>("term_open", { shell: p.shell, cols: term.cols, rows: term.rows, onEvent: ch });
        if (closed) void invoke("term_close", { id });
        else {
          idRef.current = id;
          emit("terminal.open", p.shell);
        }
      } catch (e) {
        const msg = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
        term.write(`\x1b[31m${msg}\x1b[0m\r\n`);
        cb.current.onError(msg);
      }
    })();
    const ro = new ResizeObserver(() => {
      if (host.current?.offsetParent) {
        try {
          fit.fit();
        } catch {
          /* not laid out */
        }
      }
    });
    ro.observe(host.current);
    const el = host.current;
    return () => {
      closed = true;
      ro.disconnect();
      el.removeEventListener("contextmenu", onContext);
      input.dispose();
      resize.dispose();
      if (idRef.current) void invoke("term_close", { id: idRef.current }).catch(() => {});
      term.dispose();
    };
    // The session lives as long as the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (p.visible)
      requestAnimationFrame(() => {
        try {
          fitRef.current?.fit();
        } catch {
          /* not laid out */
        }
      });
  }, [p.visible]);

  return <div className="st-term" ref={host} hidden={!p.visible} />;
}
