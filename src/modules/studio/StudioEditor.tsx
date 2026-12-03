// Ghost Code Studio editor: a full CodeMirror 6 setup (Visual Studio-like editing features).
// One EditorView per open tab, kept alive while the tab is open, so undo history, selection and
// scroll position survive tab switches.
import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, dropCursor, rectangularSelection, crosshairCursor, highlightSpecialChars } from "@codemirror/view";
import { EditorState, Compartment, type Extension } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap, indentWithTab, toggleComment } from "@codemirror/commands";
import { bracketMatching, foldGutter, foldKeymap, indentOnInput, indentUnit, syntaxHighlighting, HighlightStyle } from "@codemirror/language";
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, completeAnyWord } from "@codemirror/autocomplete";
import { search, searchKeymap, highlightSelectionMatches, gotoLine, openSearchPanel } from "@codemirror/search";
import { tags } from "@lezer/highlight";
import { showMinimap } from "@replit/codemirror-minimap";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";

const minimap = showMinimap.compute(["doc"], () => ({
  create: () => ({ dom: document.createElement("div") }),
  displayText: "blocks",
  showOverlay: "mouse-over",
}));
const guides = indentationMarkers({ thickness: 1, colors: { light: "#d8d2ec", dark: "#2a2540", activeLight: "#a08be0", activeDark: "#6b55b8" } });

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.definitionKeyword, tags.moduleKeyword, tags.modifier], color: "var(--syn-keyword, #c4a8ff)" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--syn-string, #7fd1a8)" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--syn-number, #e0b45c)" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment], color: "var(--syn-comment, #7d76a0)", fontStyle: "italic" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName))], color: "var(--syn-function, #6aa8ff)" },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "var(--syn-type, #56d4e8)" },
  { tag: [tags.tagName, tags.heading], color: "var(--syn-keyword, #c4a8ff)", fontWeight: "600" },
  { tag: [tags.attributeName, tags.propertyName], color: "var(--syn-prop, #f0a6c9)" },
  { tag: [tags.operator, tags.punctuation], color: "var(--text-2)" },
  { tag: tags.invalid, color: "var(--error)" },
]);

const theme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "var(--editor-bg, #0b0915)", color: "var(--text)", fontSize: "var(--studio-font-size, 14px)" },
  ".cm-scroller": { fontFamily: "var(--code-font)", lineHeight: "1.6", fontVariantLigatures: "contextual" },
  ".cm-content": { caretColor: "var(--accent)" },
  ".cm-cursor": { borderLeftColor: "var(--accent)", borderLeftWidth: "2px" },
  ".cm-gutters": { backgroundColor: "var(--editor-bg, #0b0915)", color: "var(--muted)", border: "none", borderRight: "1px solid var(--line, var(--border))" },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--accent) 7%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--text)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "color-mix(in srgb, var(--accent) 30%, transparent) !important" },
  ".cm-selectionMatch": { backgroundColor: "color-mix(in srgb, var(--accent-2) 20%, transparent)" },
  ".cm-matchingBracket": { backgroundColor: "color-mix(in srgb, var(--accent) 28%, transparent)", outline: "1px solid color-mix(in srgb, var(--accent) 50%, transparent)" },
  ".cm-searchMatch": { backgroundColor: "color-mix(in srgb, var(--warning) 30%, transparent)" },
  ".cm-searchMatch-selected": { backgroundColor: "color-mix(in srgb, var(--warning) 55%, transparent)" },
  ".cm-panels": { backgroundColor: "var(--card)", color: "var(--text)", borderColor: "var(--border)" },
  ".cm-panels input, .cm-panels button": { fontFamily: "inherit" },
  ".cm-tooltip": { backgroundColor: "var(--card)", border: "1px solid var(--border)", color: "var(--text)" },
  ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "color-mix(in srgb, var(--accent) 25%, transparent)", color: "var(--text)" },
  ".cm-foldGutter span": { color: "var(--muted)" },
  ".cm-minimap-gutter": { borderLeft: "1px solid var(--border)", backgroundColor: "var(--editor-bg, #0b0915)" },
  ".cm-minimap-overlay": { backgroundColor: "color-mix(in srgb, var(--accent) 18%, transparent) !important" },
});

export async function languageExtension(lang: string): Promise<Extension> {
  switch (lang) {
    case "javascript": return (await import("@codemirror/lang-javascript")).javascript();
    case "jsx": return (await import("@codemirror/lang-javascript")).javascript({ jsx: true });
    case "typescript": return (await import("@codemirror/lang-javascript")).javascript({ typescript: true });
    case "tsx": return (await import("@codemirror/lang-javascript")).javascript({ typescript: true, jsx: true });
    case "python": return (await import("@codemirror/lang-python")).python();
    case "rust": return (await import("@codemirror/lang-rust")).rust();
    case "cpp": return (await import("@codemirror/lang-cpp")).cpp();
    case "java":
    case "csharp": return (await import("@codemirror/lang-java")).java(); // C-family grammar: good highlighting for C#
    case "go": return (await import("@codemirror/lang-go")).go();
    case "php": return (await import("@codemirror/lang-php")).php();
    case "html": return (await import("@codemirror/lang-html")).html();
    case "css": return (await import("@codemirror/lang-css")).css();
    case "json": return (await import("@codemirror/lang-json")).json();
    case "markdown": return (await import("@codemirror/lang-markdown")).markdown();
    case "yaml": return (await import("@codemirror/lang-yaml")).yaml();
    case "xml": return (await import("@codemirror/lang-xml")).xml();
    case "sql": return (await import("@codemirror/lang-sql")).sql();
    default: return [];
  }
}

export interface StudioEditorHandle {
  focus(): void;
  goto(line: number): void;
  getText(): string;
  getSelection(): string;
  openSearch(): void;
  /** Replaces the whole document as one undoable edit, keeping the cursor line. */
  replaceAll(text: string): void;
}

interface Props {
  initial: string;
  language: string;
  visible: boolean;
  tabSize: number;
  wrap: boolean;
  minimap?: boolean;
  readOnly?: boolean;
  onChange: (text: string) => void;
  onSave: () => void;
  onCursor: (line: number, col: number, selected: number) => void;
}

export const StudioEditor = forwardRef<StudioEditorHandle, Props>(function StudioEditor(p, ref) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lang = useRef(new Compartment());
  const opts = useRef(new Compartment());
  const cb = useRef(p);
  cb.current = p;

  useEffect(() => {
    if (!host.current) return;
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: p.initial,
        extensions: [
          lineNumbers(), highlightActiveLineGutter(), highlightSpecialChars(), foldGutter(), history(), drawSelection(), dropCursor(),
          EditorState.allowMultipleSelections.of(true), indentOnInput(), bracketMatching(), closeBrackets(),
          autocompletion({ override: [completeAnyWord] }), rectangularSelection(), crosshairCursor(), highlightActiveLine(),
          highlightSelectionMatches(), search({ top: true }), syntaxHighlighting(highlight), theme,
          keymap.of([
            { key: "Mod-s", preventDefault: true, run: () => (cb.current.onSave(), true) },
            { key: "Mod-/", run: toggleComment },
            { key: "Mod-g", run: gotoLine },
            { key: "Mod-h", run: (v) => (openSearchPanel(v), true) },
            ...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...foldKeymap, ...completionKeymap, indentWithTab,
          ]),
          lang.current.of([]),
          opts.current.of([]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) cb.current.onChange(u.state.doc.toString());
            if (u.docChanged || u.selectionSet) {
              const r = u.state.selection.main;
              const line = u.state.doc.lineAt(r.head);
              cb.current.onCursor(line.number, r.head - line.from + 1, Math.abs(r.to - r.from));
            }
          }),
        ],
      }),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The document is owned by the view after creation; `initial` only seeds it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let live = true;
    void languageExtension(p.language).then((ext) => live && view.current?.dispatch({ effects: lang.current.reconfigure(ext) }));
    return () => {
      live = false;
    };
  }, [p.language]);

  useEffect(() => {
    view.current?.dispatch({
      effects: opts.current.reconfigure([
        indentUnit.of(" ".repeat(p.tabSize)),
        EditorState.tabSize.of(p.tabSize),
        p.wrap ? EditorView.lineWrapping : [],
        p.minimap ? minimap : [],
        guides,
        EditorState.readOnly.of(!!p.readOnly),
      ]),
    });
  }, [p.tabSize, p.wrap, p.minimap, p.readOnly]);

  useEffect(() => {
    if (p.visible) requestAnimationFrame(() => view.current?.requestMeasure());
  }, [p.visible]);

  useImperativeHandle(ref, () => ({
    focus: () => view.current?.focus(),
    goto: (line: number) => {
      const v = view.current;
      if (!v) return;
      const l = v.state.doc.line(Math.max(1, Math.min(line, v.state.doc.lines)));
      v.dispatch({ selection: { anchor: l.from }, effects: EditorView.scrollIntoView(l.from, { y: "center" }) });
      v.focus();
    },
    getText: () => view.current?.state.doc.toString() ?? "",
    getSelection: () => {
      const v = view.current;
      if (!v) return "";
      const r = v.state.selection.main;
      return v.state.sliceDoc(r.from, r.to);
    },
    openSearch: () => {
      const v = view.current;
      if (v) openSearchPanel(v);
    },
    replaceAll: (text: string) => {
      const v = view.current;
      if (!v || text === v.state.doc.toString()) return;
      const line = v.state.doc.lineAt(v.state.selection.main.head).number;
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: text } });
      const l = v.state.doc.line(Math.min(line, v.state.doc.lines));
      v.dispatch({ selection: { anchor: l.from }, effects: EditorView.scrollIntoView(l.from, { y: "center" }) });
    },
  }));

  return <div className="st-editor" ref={host} hidden={!p.visible} />;
});
