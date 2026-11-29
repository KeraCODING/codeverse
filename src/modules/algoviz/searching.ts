import type { Algorithm, Mark } from "./types";
import { n, Rec } from "./rec";

const DEF = { array: [3, 9, 10, 27, 38, 43, 55, 82, 90, 97], target: 55 };

export const linear: Algorithm = {
  id: "linear",
  category: "searching",
  title: n("Xətti axtarış (Linear Search)", "Linear Search", "Doğrusal Arama", "Линейный поиск"),
  summary: n("Elementləri bir-bir yoxlayır. Sıralanmamış massivdə də işləyir.", "Checks the elements one by one. Works on unsorted arrays too."),
  input: "search",
  defaults: { array: [38, 27, 43, 3, 9, 82, 10, 55], target: 9 },
  code: [
    "function linearSearch(a, target) {",
    "  for (let i = 0; i < a.length; i++) {",
    "    if (a[i] === target) return i;",
    "  }",
    "  return -1;",
    "}",
  ],
  complexity: { best: "O(1)", avg: "O(n)", worst: "O(n)", space: "O(1)" },
  run({ array, target }) {
    const a = [...array];
    const r = new Rec();
    r.push({ line: 0, arr: a, vars: { target }, note: n(`${target} axtarırıq.`, `Looking for ${target}.`) });
    for (let i = 0; i < a.length; i++) {
      r.cmp++;
      const found = a[i] === target;
      r.push({ line: 2, arr: a, vars: { i, target, "a[i]": a[i] }, marks: { [i]: found ? "found" : "compare" }, pointers: { i }, note: found ? n(`Tapıldı! İndeks ${i}.`, `Found it! Index ${i}.`) : n(`${a[i]} ≠ ${target}, davam.`, `${a[i]} ≠ ${target}, keep going.`) });
      if (found) return r.frames;
    }
    r.push({ line: 4, arr: a, vars: { target }, note: n("Tapılmadı: -1 qaytarılır.", "Not found: return -1.") });
    return r.frames;
  },
};

export const binary: Algorithm = {
  id: "binary",
  category: "searching",
  title: n("İkili axtarış (Binary Search)", "Binary Search", "İkili Arama", "Бинарный поиск"),
  summary: n("Sıralı massivdə hər addımda axtarış sahəsini yarıya endirir — lüğətdə söz axtarmaq kimi.", "Halves the search range on every step of a sorted array — like looking up a word in a dictionary."),
  input: "search",
  defaults: DEF,
  code: [
    "function binarySearch(a, target) {",
    "  let lo = 0, hi = a.length - 1;",
    "  while (lo <= hi) {",
    "    const mid = Math.floor((lo + hi) / 2);",
    "    if (a[mid] === target) return mid;",
    "    if (a[mid] < target) lo = mid + 1;",
    "    else hi = mid - 1;",
    "  }",
    "  return -1;",
    "}",
  ],
  complexity: { best: "O(1)", avg: "O(log n)", worst: "O(log n)", space: "O(1)" },
  run({ array, target }) {
    const a = [...array].sort((x, y) => x - y);
    const r = new Rec();
    let lo = 0, hi = a.length - 1;
    const range = () => {
      const m: Record<number, Mark> = {};
      for (let x = 0; x < a.length; x++) m[x] = x < lo || x > hi ? "gone" : "range";
      return m;
    };
    r.push({ line: 1, arr: a, vars: { lo, hi, target }, marks: range(), pointers: { lo, hi }, note: n(`Massiv sıralıdır. ${target} axtarırıq.`, `The array is sorted. Looking for ${target}.`) });
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      r.cmp++;
      if (a[mid] === target) {
        r.push({ line: 4, arr: a, vars: { lo, mid, hi }, marks: { ...range(), [mid]: "found" }, pointers: { lo, mid, hi }, note: n(`a[${mid}] = ${target}. Tapıldı!`, `a[${mid}] = ${target}. Found!`) });
        return r.frames;
      }
      r.push({ line: 4, arr: a, vars: { lo, mid, hi, "a[mid]": a[mid] }, marks: { ...range(), [mid]: "compare" }, pointers: { lo, mid, hi }, note: n(`Orta: a[${mid}] = ${a[mid]}.`, `Middle: a[${mid}] = ${a[mid]}.`) });
      if (a[mid] < target) {
        lo = mid + 1;
        r.push({ line: 5, arr: a, vars: { lo, hi }, marks: range(), pointers: { lo, hi }, note: n(`${a[mid]} < ${target}: sol yarını atırıq.`, `${a[mid]} < ${target}: discard the left half.`) });
      } else {
        hi = mid - 1;
        r.push({ line: 6, arr: a, vars: { lo, hi }, marks: range(), pointers: { lo, hi }, note: n(`${a[mid]} > ${target}: sağ yarını atırıq.`, `${a[mid]} > ${target}: discard the right half.`) });
      }
    }
    r.push({ line: 8, arr: a, vars: { lo, hi }, marks: range(), note: n("Sahə boşaldı — tapılmadı (-1).", "The range is empty — not found (-1).") });
    return r.frames;
  },
};

export const jump: Algorithm = {
  id: "jump",
  category: "searching",
  title: n("Sıçrayışlı axtarış (Jump Search)", "Jump Search", "Atlamalı Arama", "Поиск прыжками"),
  summary: n("Sıralı massivdə √n addımla irəli sıçrayır, sonra kiçik blokda xətti axtarış edir.", "On a sorted array, jumps ahead √n at a time, then searches linearly inside one small block."),
  input: "search",
  defaults: DEF,
  code: [
    "function jumpSearch(a, target) {",
    "  const step = Math.floor(Math.sqrt(a.length));",
    "  let prev = 0, cur = step;",
    "  while (cur < a.length && a[cur - 1] < target) {",
    "    prev = cur; cur += step;",
    "  }",
    "  for (let i = prev; i < Math.min(cur, a.length); i++) {",
    "    if (a[i] === target) return i;",
    "  }",
    "  return -1;",
    "}",
  ],
  complexity: { best: "O(1)", avg: "O(√n)", worst: "O(√n)", space: "O(1)" },
  run({ array, target }) {
    const a = [...array].sort((x, y) => x - y);
    const r = new Rec();
    const step = Math.max(1, Math.floor(Math.sqrt(a.length)));
    let prev = 0, cur = step;
    r.push({ line: 1, arr: a, vars: { step, target }, note: n(`Addım = √${a.length} ≈ ${step}.`, `Step = √${a.length} ≈ ${step}.`) });
    while (cur < a.length) {
      r.cmp++;
      r.push({ line: 3, arr: a, vars: { prev, cur, step }, marks: { [cur - 1]: "compare" }, pointers: { prev, cur: cur - 1 }, note: n(`Blokun sonu: ${a[cur - 1]} < ${target}?`, `End of block: ${a[cur - 1]} < ${target}?`) });
      if (!(a[cur - 1] < target)) break;
      prev = cur;
      cur += step;
    }
    const end = Math.min(cur, a.length);
    const block: Record<number, Mark> = {};
    for (let x = prev; x < end; x++) block[x] = "range";
    r.push({ line: 6, arr: a, vars: { prev, end }, marks: block, note: n(`Hədəf [${prev}..${end - 1}] blokundadır (əgər varsa).`, `The target is in block [${prev}..${end - 1}] if it exists.`) });
    for (let i = prev; i < end; i++) {
      r.cmp++;
      if (a[i] === target) {
        r.push({ line: 7, arr: a, vars: { i }, marks: { ...block, [i]: "found" }, note: n(`Tapıldı! İndeks ${i}.`, `Found it! Index ${i}.`) });
        return r.frames;
      }
      r.push({ line: 7, arr: a, vars: { i }, marks: { ...block, [i]: "compare" }, note: n(`${a[i]} ≠ ${target}.`, `${a[i]} ≠ ${target}.`) });
    }
    r.push({ line: 9, arr: a, note: n("Tapılmadı (-1).", "Not found (-1).") });
    return r.frames;
  },
};

export const SEARCHING = [linear, binary, jump];
