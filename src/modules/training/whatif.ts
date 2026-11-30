import type { L } from "../../content/types";
import { l } from "../../content/l";

export interface Experiment {
  id: string;
  lang: "python" | "javascript";
  title: L;
  intro: L;
  code: string;
  /** Suggested changes: each replaces `from` with `to` in the modified version. */
  tweaks: { label: L; from: string; to: string }[];
}

export const EXPERIMENTS: Experiment[] = [
  {
    id: "loop-bound",
    lang: "python",
    title: l("Dövr sərhədi: < və <=", "Loop bound: < versus <=", "Döngü sınırı: < ve <=", "Граница цикла: < и <="),
    intro: l("Kiçik bir işarə dəyişikliyi dövrün neçə dəfə işlədiyini və nəticəni dəyişir.", "One small change of operator changes how many times the loop runs and the result."),
    code: "total = 0\ni = 1\nwhile i < 5:\n    total += i\n    i += 1\nprint(total)",
    tweaks: [
      { label: l("< əvəzinə <=", "<= instead of <"), from: "i < 5", to: "i <= 5" },
      { label: l("1 əvəzinə 0-dan başla", "Start from 0 instead of 1"), from: "i = 1", to: "i = 0" },
    ],
  },
  {
    id: "condition-order",
    lang: "python",
    title: l("Şərtlərin sırası", "The order of conditions", "Koşulların sırası", "Порядок условий"),
    intro: l("elif zəncirində ilk doğru şərt qalib gəlir. Sıranı dəyişin və hansı yolun işlədiyinə baxın.", "In an elif chain the first true condition wins. Swap them and watch which path runs."),
    code: 'score = 95\nif score >= 60:\n    grade = "B"\nelif score >= 90:\n    grade = "A"\nelse:\n    grade = "F"\nprint(grade)',
    tweaks: [
      { label: l("Şərtləri düzgün sıraya qoy", "Put the conditions in the right order"), from: 'if score >= 60:\n    grade = "B"\nelif score >= 90:\n    grade = "A"', to: 'if score >= 90:\n    grade = "A"\nelif score >= 60:\n    grade = "B"' },
      { label: l("Balı 45 et", "Make the score 45"), from: "score = 95", to: "score = 45" },
    ],
  },
  {
    id: "copy-vs-reference",
    lang: "python",
    title: l("Nüsxə, yoxsa eyni siyahı?", "A copy or the same list?", "Kopya mı, aynı liste mi?", "Копия или тот же список?"),
    intro: l("b = a yeni siyahı yaratmır — hər iki ad eyni obyektə baxır.", "b = a does not create a new list — both names point to the same object."),
    code: "a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)\nprint(b)",
    tweaks: [{ label: l("Nüsxə çıxar: a.copy()", "Make a copy: a.copy()"), from: "b = a", to: "b = a.copy()" }],
  },
  {
    id: "early-return",
    lang: "python",
    title: l("Erkən return", "An early return", "Erken return", "Ранний return"),
    intro: l("return-ün yeri funksiyanın neçə dəfə dövr etdiyini dəyişir.", "Where you put return changes how many times the function loops."),
    code: "def find_first_even(nums):\n    found = None\n    for n in nums:\n        if n % 2 == 0:\n            found = n\n    return found\n\nprint(find_first_even([3, 8, 5, 6]))",
    tweaks: [{ label: l("Tapan kimi qaytar", "Return as soon as found"), from: "            found = n", to: "            return n" }],
  },
  {
    id: "recursion-base",
    lang: "python",
    title: l("Rekursiyanın baza halı", "The recursion base case", "Özyinelemenin temel durumu", "Базовый случай рекурсии"),
    intro: l("Baza halını dəyişin və çağırışların sayının necə dəyişdiyinə baxın.", "Change the base case and watch how the number of calls changes."),
    code: "def countdown(n):\n    if n == 0:\n        return [0]\n    return [n] + countdown(n - 1)\n\nprint(countdown(4))",
    tweaks: [
      { label: l("n == 2-də dayan", "Stop at n == 2"), from: "if n == 0:\n        return [0]", to: "if n == 2:\n        return [2]" },
      { label: l("Addımı 2 et", "Step by 2"), from: "countdown(n - 1)", to: "countdown(n - 2)" },
    ],
  },
  {
    id: "js-truthy",
    lang: "javascript",
    title: l("|| və ?? fərqi", "|| versus ??", "|| ve ?? farkı", "Разница между || и ??"),
    intro: l("0 və boş mətn \"yalan\" sayılır. || onları əvəz edir, ?? isə yalnız null/undefined-i.", "0 and empty text are \"falsy\". || replaces them, while ?? only replaces null/undefined."),
    code: 'const settings = { volume: 0, name: "" };\nconst volume = settings.volume || 50;\nconst name = settings.name || "Qonaq";\nconsole.log(volume, name);',
    tweaks: [{ label: l("|| əvəzinə ??", "?? instead of ||"), from: 'const volume = settings.volume || 50;\nconst name = settings.name || "Qonaq";', to: 'const volume = settings.volume ?? 50;\nconst name = settings.name ?? "Qonaq";' }],
  },
  {
    id: "js-var-let",
    lang: "javascript",
    title: l("var və let dövrdə", "var versus let in a loop", "Döngüde var ve let", "var и let в цикле"),
    intro: l("var funksiya səviyyəsində bir dəyişəndir; let hər addım üçün yenisini yaradır.", "var is one variable for the whole function; let creates a fresh one for every iteration."),
    code: "const fns = [];\nfor (var i = 0; i < 3; i++) fns.push(() => i);\nconsole.log(fns.map((f) => f()));",
    tweaks: [{ label: l("var əvəzinə let", "let instead of var"), from: "for (var i", to: "for (let i" }],
  },
];

/**
 * Wraps learner code so Pyodide runs it under sys.settrace and prints a JSON trace after the
 * program's own output. Line numbers are the learner's own (the code is compiled as "<exp>").
 */
export function pythonTraceProgram(code: string): string {
  const src = JSON.stringify(code);
  return [
    "import sys as __sys, json as __json",
    "__events = []",
    "__err = None",
    "def __tr(frame, event, arg):",
    "    if frame.f_code.co_filename != '<exp>':",
    "        return None",
    "    if event == 'line' and len(__events) < 500:",
    "        loc = {}",
    "        for k, v in list(frame.f_locals.items()):",
    "            if k.startswith('__') or callable(v) or type(v).__name__ == 'module':",
    "                continue",
    "            r = repr(v)",
    "            loc[k] = r if len(r) <= 60 else r[:57] + '...'",
    "        __events.append([frame.f_lineno, frame.f_code.co_name, loc])",
    "    return __tr",
    "__g = {'__name__': '__main__'}",
    "__sys.setrecursionlimit(400)",
    "__sys.settrace(__tr)",
    "try:",
    `    exec(compile(__json.loads(${JSON.stringify(src)}), '<exp>', 'exec'), __g)`,
    "except BaseException as __e:",
    "    __tb = __e.__traceback__",
    "    __line = None",
    "    while __tb is not None:",
    "        if __tb.tb_frame.f_code.co_filename == '<exp>':",
    "            __line = __tb.tb_lineno",
    "        __tb = __tb.tb_next",
    "    __err = [type(__e).__name__, str(__e), __line]",
    "finally:",
    "    __sys.settrace(None)",
    "__final = {k: (repr(v) if len(repr(v)) <= 60 else repr(v)[:57] + '...') for k, v in __g.items() if not k.startswith('__') and not callable(v) and type(v).__name__ != 'module'}",
    "print('\\x00TRACE' + __json.dumps({'events': __events, 'error': __err, 'final': __final}))",
  ].join("\n");
}

export interface TraceResult {
  output: string;
  events: [number, string, Record<string, string>][];
  error: [string, string, number | null] | null;
  final: Record<string, string>;
}

export function parseTrace(stdout: string): TraceResult {
  const i = stdout.lastIndexOf("\u0000TRACE");
  if (i < 0) return { output: stdout, events: [], error: null, final: {} };
  const output = stdout.slice(0, i).replace(/\n$/, "");
  try {
    const data = JSON.parse(stdout.slice(i + 6).trim());
    return { output, events: data.events ?? [], error: data.error ?? null, final: data.final ?? {} };
  } catch {
    return { output, events: [], error: null, final: {} };
  }
}

/** Line-by-line comparison of two outputs. */
export function diffLines(a: string, b: string) {
  const x = a.split("\n"), y = b.split("\n");
  const n = Math.max(x.length, y.length);
  return Array.from({ length: n }, (_, i) => ({ a: x[i] ?? "", b: y[i] ?? "", same: x[i] === y[i] }));
}

/** Which variable values differ at the end of the two runs. */
export function diffVars(a: Record<string, string>, b: Record<string, string>) {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return keys.map((k) => ({ name: k, a: a[k], b: b[k], same: a[k] === b[k] }));
}

/** Index of the first step where the executed line differs (−1 when the paths are identical). */
export function firstDivergence(a: number[], b: number[]) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}
