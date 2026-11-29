import type { Algorithm, TreeNode } from "./types";
import { n, Rec } from "./rec";

export const recursion: Algorithm = {
  id: "recursion",
  category: "techniques",
  title: n("Rekursiya: Fibonaçi çağırış ağacı", "Recursion: the Fibonacci call tree", "Özyineleme: Fibonacci çağrı ağacı", "Рекурсия: дерево вызовов Фибоначчи"),
  summary: n("Funksiya özünü daha kiçik məsələ ilə çağırır və baza halında dayanır. Ağac eyni alt məsələlərin (məs. fib(2)) dəfələrlə hesablandığını göstərir — bunu DP həll edir.", "A function calls itself on a smaller problem and stops at a base case. The tree shows the same sub-problems (e.g. fib(2)) being computed again and again — dynamic programming fixes that."),
  input: "number",
  defaults: { n: 5 },
  code: ["function fib(n) {", "  if (n <= 1) return n;", "  return fib(n - 1) + fib(n - 2);", "}"],
  complexity: { best: "O(2ⁿ)", avg: "O(2ⁿ)", worst: "O(2ⁿ)", space: "O(n) stack" },
  run({ n: N }) {
    const k = Math.max(0, Math.min(7, Math.floor(N)));
    const r = new Rec();
    let counter = 0;
    interface Call {
      id: string;
      arg: number;
      result?: number;
      kids: Call[];
      state: "active" | "done";
    }
    const root: Call = { id: "c0", arg: k, kids: [], state: "active" };
    const toTree = (c: Call, cur: string): TreeNode => ({
      id: c.id,
      label: c.result === undefined ? `fib(${c.arg})` : `fib(${c.arg})=${c.result}`,
      mark: c.id === cur ? "compare" : c.state === "done" ? "sorted" : undefined,
      children: c.kids.map((x) => toTree(x, cur)),
    });
    const stack: string[] = [];
    const f = (line: number, cur: Call, note: ReturnType<typeof n>) => r.push({ line, note, tree: toTree(root, cur.id), vars: { calls: counter, depth: stack.length }, cells: [...stack].map((s, i) => ({ id: `${i}${s}`, label: s })), cellsKind: "stack" });
    const go = (c: Call): number => {
      counter++;
      r.ops++;
      stack.push(`fib(${c.arg})`);
      f(0, c, n(`fib(${c.arg}) çağırıldı.`, `fib(${c.arg}) is called.`));
      let res: number;
      if (c.arg <= 1) {
        res = c.arg;
        f(1, c, n(`Baza halı: fib(${c.arg}) = ${res}.`, `Base case: fib(${c.arg}) = ${res}.`));
      } else {
        const a: Call = { id: `c${counter}a`, arg: c.arg - 1, kids: [], state: "active" };
        c.kids.push(a);
        const x = go(a);
        const b: Call = { id: `c${counter}b`, arg: c.arg - 2, kids: [], state: "active" };
        c.kids.push(b);
        const y = go(b);
        res = x + y;
        f(2, c, n(`fib(${c.arg}) = ${x} + ${y} = ${res}.`, `fib(${c.arg}) = ${x} + ${y} = ${res}.`));
      }
      c.result = res;
      c.state = "done";
      stack.pop();
      return res;
    };
    const total = go(root);
    r.push({ line: 3, note: n(`Nəticə: fib(${k}) = ${total}. Cəmi ${counter} çağırış oldu.`, `Result: fib(${k}) = ${total}. That took ${counter} calls.`), tree: toTree(root, ""), vars: { calls: counter } });
    return r.frames;
  },
};

export const coinChange: Algorithm = {
  id: "coins",
  category: "techniques",
  title: n("Dinamik proqramlaşdırma: minimum sikkə", "Dynamic programming: minimum coins", "Dinamik programlama: en az bozuk para", "Динамическое программирование: минимум монет"),
  summary: n("Böyük məsələni kiçik alt məsələlərin artıq hesablanmış nəticələrindən qurur: dp[x] = x məbləği üçün minimum sikkə sayı. Sikkələr: 1, 3, 4.", "Builds the answer from already-solved sub-problems: dp[x] = the fewest coins that make x. Coins: 1, 3, 4."),
  input: "number",
  defaults: { n: 6 },
  code: [
    "function minCoins(coins, amount) {",
    "  const dp = Array(amount + 1).fill(Infinity);",
    "  dp[0] = 0;",
    "  for (let x = 1; x <= amount; x++) {",
    "    for (const c of coins) {",
    "      if (c <= x && dp[x - c] + 1 < dp[x]) dp[x] = dp[x - c] + 1;",
    "    }",
    "  }",
    "  return dp[amount];",
    "}",
  ],
  complexity: { best: "O(n·k)", avg: "O(n·k)", worst: "O(n·k)", space: "O(n)" },
  run({ n: N }) {
    const amount = Math.max(1, Math.min(15, Math.floor(N)));
    const coins = [1, 3, 4];
    const dp: number[] = Array(amount + 1).fill(Infinity);
    const r = new Rec();
    const cols = dp.map((_, i) => String(i));
    const show = () => [dp.map((v) => (Number.isFinite(v) ? v : "∞"))];
    dp[0] = 0;
    r.push({ line: 2, note: n("dp[0] = 0: sıfır məbləğ üçün sikkə lazım deyil.", "dp[0] = 0: zero needs no coins."), table: { rows: ["dp"], cols, cells: show(), hi: [[0, 0]] } });
    for (let x = 1; x <= amount; x++) {
      for (const c of coins) {
        if (c > x) continue;
        r.cmp++;
        const cand = dp[x - c] + 1;
        const better = cand < dp[x];
        if (better) {
          dp[x] = cand;
          r.ops++;
        }
        r.push({ line: 5, vars: { x, c, "dp[x-c]": dp[x - c], candidate: cand }, note: better ? n(`${c} sikkəsi: dp[${x - c}] + 1 = ${cand} → dp[${x}] = ${cand}.`, `Coin ${c}: dp[${x - c}] + 1 = ${cand} → dp[${x}] = ${cand}.`) : n(`${c} sikkəsi: ${cand} daha yaxşı deyil.`, `Coin ${c}: ${cand} is not better.`), table: { rows: ["dp"], cols, cells: show(), hi: [[0, x]], done: [[0, x - c]] } });
      }
    }
    r.push({ line: 8, note: n(`Cavab: ${amount} üçün ${dp[amount]} sikkə. Xəsis üsul (ən böyük sikkədən başla) hər zaman düz cavab vermir: 6 = 4+1+1 (3 sikkə), amma 3+3 cəmi 2-dir.`, `Answer: ${dp[amount]} coin(s) for ${amount}. Greedy (largest coin first) is not always right: 6 = 4+1+1 (3 coins) but 3+3 is just 2.`), table: { rows: ["dp"], cols, cells: show(), hi: [[0, amount]] } });
    return r.frames;
  },
};

export const lcs: Algorithm = {
  id: "lcs",
  category: "techniques",
  title: n("DP cədvəli: ən uzun ortaq alt ardıcıllıq (LCS)", "DP table: longest common subsequence", "DP tablosu: en uzun ortak alt dizi", "Таблица ДП: наибольшая общая подпоследовательность"),
  summary: n("İki sözün sırasını saxlayan ortaq hərflərinin maksimum sayı. diff alətləri və DNT müqayisəsi bu ideyaya əsaslanır.", "The most letters two strings share in the same order. diff tools and DNA comparison build on this idea."),
  input: "strings",
  defaults: { strings: ["ABCBDAB", "BDCABA"] },
  code: [
    "function lcs(a, b) {",
    "  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));",
    "  for (let i = 1; i <= a.length; i++)",
    "    for (let j = 1; j <= b.length; j++)",
    "      dp[i][j] = a[i - 1] === b[j - 1]",
    "        ? dp[i - 1][j - 1] + 1",
    "        : Math.max(dp[i - 1][j], dp[i][j - 1]);",
    "  return dp[a.length][b.length];",
    "}",
  ],
  complexity: { best: "O(m·n)", avg: "O(m·n)", worst: "O(m·n)", space: "O(m·n)" },
  run({ strings }) {
    const a = (strings[0] ?? "").slice(0, 9);
    const b = (strings[1] ?? "").slice(0, 9);
    const dp = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
    const r = new Rec();
    const rows = ["∅", ...a.split("")];
    const cols = ["∅", ...b.split("")];
    r.push({ line: 1, note: n("Sıfırlarla dolu cədvəl: boş sözün ortaq hissəsi yoxdur.", "A table of zeros: an empty string shares nothing."), table: { rows, cols, cells: dp.map((x) => [...x]) } });
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++) {
        r.cmp++;
        const same = a[i - 1] === b[j - 1];
        dp[i][j] = same ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        r.ops++;
        r.push({
          line: same ? 5 : 6,
          vars: { i, j, "a[i-1]": a[i - 1], "b[j-1]": b[j - 1] },
          note: same ? n(`"${a[i - 1]}" = "${b[j - 1]}" → diaqonal + 1 = ${dp[i][j]}.`, `"${a[i - 1]}" = "${b[j - 1]}" → diagonal + 1 = ${dp[i][j]}.`) : n(`Fərqlidir → yuxarı və soldan böyüyü: ${dp[i][j]}.`, `Different → the larger of up and left: ${dp[i][j]}.`),
          table: { rows, cols, cells: dp.map((x) => [...x]), hi: [[i, j]], done: same ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]] },
        });
      }
    r.push({ line: 7, note: n(`LCS uzunluğu: ${dp[a.length][b.length]}.`, `LCS length: ${dp[a.length][b.length]}.`), table: { rows, cols, cells: dp.map((x) => [...x]), hi: [[a.length, b.length]] } });
    return r.frames;
  },
};

export const queens: Algorithm = {
  id: "queens",
  category: "techniques",
  title: n("Geri izləmə: N vəzir", "Backtracking: N-Queens", "Geri izleme: N vezir", "Перебор с возвратом: N ферзей"),
  summary: n("Hər sətrə bir vəzir qoyur; toqquşma olsa, son seçimi geri alıb növbəti variantı yoxlayır. Sudoku, labirint və bulmacaların həlli belədir.", "Places one queen per row; on a conflict it undoes the last choice and tries the next option. Sudoku, mazes and puzzles are solved the same way."),
  input: "number",
  defaults: { n: 5 },
  code: [
    "function solve(n, row = 0, cols = []) {",
    "  if (row === n) return true;",
    "  for (let c = 0; c < n; c++) {",
    "    if (safe(cols, row, c)) {",
    "      cols.push(c);",
    "      if (solve(n, row + 1, cols)) return true;",
    "      cols.pop(); // backtrack",
    "    }",
    "  }",
    "  return false;",
    "}",
  ],
  complexity: { best: "O(n!)", avg: "O(n!)", worst: "O(n!)", space: "O(n)" },
  run({ n: N }) {
    const size = Math.max(4, Math.min(8, Math.floor(N)));
    const cols: number[] = [];
    const r = new Rec();
    const safe = (row: number, c: number) => cols.every((cc, rr) => cc !== c && Math.abs(cc - c) !== row - rr);
    const go = (row: number): boolean => {
      if (r.frames.length > 600) return false;
      if (row === size) {
        r.push({ line: 1, note: n("Bütün vəzirlər yerləşdi — həll tapıldı!", "All queens placed — solution found!"), board: { n: size, queens: [...cols] } });
        return true;
      }
      for (let c = 0; c < size; c++) {
        r.cmp++;
        if (!safe(row, c)) {
          r.push({ line: 3, note: n(`(${row + 1}, ${c + 1}) hücum altındadır.`, `(${row + 1}, ${c + 1}) is under attack.`), board: { n: size, queens: [...cols], bad: [row, c] }, vars: { row, c } });
          continue;
        }
        cols.push(c);
        r.ops++;
        r.push({ line: 4, note: n(`Vəzir (${row + 1}, ${c + 1}) xanasına.`, `Queen goes to (${row + 1}, ${c + 1}).`), board: { n: size, queens: [...cols], try: [row, c] }, vars: { row, c } });
        if (go(row + 1)) return true;
        cols.pop();
        r.push({ line: 6, note: n(`Çıxılmaz — (${row + 1}, ${c + 1}) geri alınır.`, `Dead end — undo (${row + 1}, ${c + 1}).`), board: { n: size, queens: [...cols] }, vars: { row, c } });
      }
      return false;
    };
    r.push({ line: 0, note: n(`${size}×${size} taxta.`, `A ${size}×${size} board.`), board: { n: size, queens: [] } });
    go(0);
    return r.frames;
  },
};

export const TECHNIQUES = [recursion, coinChange, lcs, queens];
