import type { Algorithm, Mark } from "./types";
import { n, Rec, sortedMarks } from "./rec";

const DEFAULT = { array: [38, 27, 43, 3, 9, 82, 10, 55] };

export const bubble: Algorithm = {
  id: "bubble",
  category: "sorting",
  title: n("Qabarcıq sıralaması (Bubble Sort)", "Bubble Sort", "Kabarcık Sıralaması", "Сортировка пузырьком"),
  summary: n(
    "Qonşu elementləri müqayisə edib yerini dəyişir; hər keçiddə ən böyük element sona \"qalxır\".",
    "Compares neighbours and swaps them; after each pass the largest element has \"bubbled\" to the end.",
  ),
  input: "array",
  defaults: DEFAULT,
  code: [
    "function bubbleSort(a) {",
    "  for (let i = 0; i < a.length - 1; i++) {",
    "    for (let j = 0; j < a.length - 1 - i; j++) {",
    "      if (a[j] > a[j + 1]) {",
    "        [a[j], a[j + 1]] = [a[j + 1], a[j]];",
    "      }",
    "    }",
    "  }",
    "  return a;",
    "}",
  ],
  complexity: { best: "O(n)", avg: "O(n²)", worst: "O(n²)", space: "O(1)" },
  run({ array }) {
    const a = [...array];
    const r = new Rec();
    const len = a.length;
    r.push({ line: 0, arr: a, note: n("Başlanğıc massiv.", "The starting array.") });
    for (let i = 0; i < len - 1; i++) {
      r.push({ line: 1, arr: a, vars: { i }, marks: sortedMarks(len - i, len - 1), note: n(`${i + 1}-ci keçid başlayır.`, `Pass ${i + 1} begins.`) });
      let swapped = false;
      for (let j = 0; j < len - 1 - i; j++) {
        r.cmp++;
        const marks: Record<number, Mark> = { ...sortedMarks(len - i, len - 1), [j]: "compare", [j + 1]: "compare" };
        r.push({ line: 3, arr: a, vars: { i, j, "a[j]": a[j], "a[j+1]": a[j + 1] }, marks, note: n(`${a[j]} > ${a[j + 1]}?`, `Is ${a[j]} > ${a[j + 1]}?`) });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          r.ops++;
          swapped = true;
          r.push({ line: 4, arr: a, vars: { i, j }, marks: { ...sortedMarks(len - i, len - 1), [j]: "swap", [j + 1]: "swap" }, note: n("Bəli — yerlərini dəyişirik.", "Yes — swap them.") });
        }
      }
      r.push({ line: 6, arr: a, vars: { i }, marks: sortedMarks(len - 1 - i, len - 1), note: n(`${a[len - 1 - i]} öz yerindədir.`, `${a[len - 1 - i]} is now in its final place.`) });
      if (!swapped) {
        r.push({ line: 7, arr: a, marks: sortedMarks(0, len - 1), note: n("Bu keçiddə heç bir dəyişmə olmadı — massiv artıq sıralıdır (ən yaxşı hal O(n)).", "No swaps in this pass — the array is already sorted (best case O(n)).") });
        break;
      }
    }
    r.push({ line: 8, arr: a, marks: sortedMarks(0, len - 1), note: n("Massiv sıralandı.", "The array is sorted.") });
    return r.frames;
  },
};

export const selection: Algorithm = {
  id: "selection",
  category: "sorting",
  title: n("Seçmə sıralaması (Selection Sort)", "Selection Sort", "Seçmeli Sıralama", "Сортировка выбором"),
  summary: n("Hər dəfə sıralanmamış hissədən ən kiçiyini tapıb önə qoyur.", "Finds the smallest element of the unsorted part and moves it to the front, again and again."),
  input: "array",
  defaults: DEFAULT,
  code: [
    "function selectionSort(a) {",
    "  for (let i = 0; i < a.length - 1; i++) {",
    "    let min = i;",
    "    for (let j = i + 1; j < a.length; j++) {",
    "      if (a[j] < a[min]) min = j;",
    "    }",
    "    if (min !== i) [a[i], a[min]] = [a[min], a[i]];",
    "  }",
    "  return a;",
    "}",
  ],
  complexity: { best: "O(n²)", avg: "O(n²)", worst: "O(n²)", space: "O(1)" },
  run({ array }) {
    const a = [...array];
    const r = new Rec();
    const len = a.length;
    r.push({ line: 0, arr: a, note: n("Başlanğıc massiv.", "The starting array.") });
    for (let i = 0; i < len - 1; i++) {
      let min = i;
      r.push({ line: 2, arr: a, vars: { i, min }, marks: { ...sortedMarks(0, i - 1), [i]: "min" }, note: n(`Ən kiçiyi ${a[i]} hesab edirik.`, `Assume ${a[i]} is the smallest.`) });
      for (let j = i + 1; j < len; j++) {
        r.cmp++;
        r.push({ line: 4, arr: a, vars: { i, j, min }, marks: { ...sortedMarks(0, i - 1), [min]: "min", [j]: "compare" }, note: n(`${a[j]} < ${a[min]}?`, `Is ${a[j]} < ${a[min]}?`) });
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) {
        [a[i], a[min]] = [a[min], a[i]];
        r.ops++;
        r.push({ line: 6, arr: a, vars: { i, min }, marks: { ...sortedMarks(0, i - 1), [i]: "swap", [min]: "swap" }, note: n(`Ən kiçik (${a[i]}) ${i}-ci yerə keçir.`, `The smallest (${a[i]}) moves to position ${i}.`) });
      }
    }
    r.push({ line: 8, arr: a, marks: sortedMarks(0, len - 1), note: n("Massiv sıralandı.", "The array is sorted.") });
    return r.frames;
  },
};

export const insertion: Algorithm = {
  id: "insertion",
  category: "sorting",
  title: n("Daxiletmə sıralaması (Insertion Sort)", "Insertion Sort", "Eklemeli Sıralama", "Сортировка вставками"),
  summary: n("Kartları əldə sıralamaq kimi: hər yeni elementi sol tərəfdəki sıralı hissədə öz yerinə yerləşdirir.", "Like sorting playing cards in your hand: each new element is inserted into its place in the sorted left part."),
  input: "array",
  defaults: DEFAULT,
  code: [
    "function insertionSort(a) {",
    "  for (let i = 1; i < a.length; i++) {",
    "    const key = a[i];",
    "    let j = i - 1;",
    "    while (j >= 0 && a[j] > key) {",
    "      a[j + 1] = a[j];",
    "      j--;",
    "    }",
    "    a[j + 1] = key;",
    "  }",
    "  return a;",
    "}",
  ],
  complexity: { best: "O(n)", avg: "O(n²)", worst: "O(n²)", space: "O(1)" },
  run({ array }) {
    const a = [...array];
    const r = new Rec();
    r.push({ line: 0, arr: a, note: n("Başlanğıc massiv. Birinci element tək başına sıralıdır.", "The starting array. The first element alone is already sorted.") });
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      r.push({ line: 2, arr: a, vars: { i, key, j }, marks: { [i]: "pivot" }, note: n(`Yerləşdiriləcək element: ${key}.`, `Element to insert: ${key}.`) });
      while (j >= 0) {
        r.cmp++;
        r.push({ line: 4, arr: a, vars: { i, key, j }, marks: { [j]: "compare" }, note: n(`${a[j]} > ${key}?`, `Is ${a[j]} > ${key}?`) });
        if (!(a[j] > key)) break;
        a[j + 1] = a[j];
        r.ops++;
        r.push({ line: 5, arr: a, vars: { i, key, j }, marks: { [j + 1]: "write" }, note: n(`${a[j]} bir addım sağa sürüşür.`, `${a[j]} shifts one place right.`) });
        j--;
      }
      a[j + 1] = key;
      r.ops++;
      r.push({ line: 8, arr: a, vars: { i, key, j }, marks: { [j + 1]: "found" }, note: n(`${key} ${j + 1}-ci yerə qoyulur.`, `${key} goes into position ${j + 1}.`) });
    }
    r.push({ line: 10, arr: a, marks: sortedMarks(0, a.length - 1), note: n("Massiv sıralandı.", "The array is sorted.") });
    return r.frames;
  },
};

export const merge: Algorithm = {
  id: "merge",
  category: "sorting",
  title: n("Birləşdirmə sıralaması (Merge Sort)", "Merge Sort", "Birleştirmeli Sıralama", "Сортировка слиянием"),
  summary: n("Böl və idarə et: massivi yarıya bölür, hər yarını ayrıca sıralayır, sonra iki sıralı hissəni birləşdirir.", "Divide and conquer: split the array in half, sort each half, then merge the two sorted halves."),
  input: "array",
  defaults: DEFAULT,
  code: [
    "function mergeSort(a, lo = 0, hi = a.length - 1) {",
    "  if (lo >= hi) return;",
    "  const mid = Math.floor((lo + hi) / 2);",
    "  mergeSort(a, lo, mid);",
    "  mergeSort(a, mid + 1, hi);",
    "  merge(a, lo, mid, hi);",
    "}",
    "function merge(a, lo, mid, hi) {",
    "  const left = a.slice(lo, mid + 1), right = a.slice(mid + 1, hi + 1);",
    "  let i = 0, j = 0, k = lo;",
    "  while (i < left.length && j < right.length)",
    "    a[k++] = left[i] <= right[j] ? left[i++] : right[j++];",
    "  while (i < left.length) a[k++] = left[i++];",
    "  while (j < right.length) a[k++] = right[j++];",
    "}",
  ],
  complexity: { best: "O(n log n)", avg: "O(n log n)", worst: "O(n log n)", space: "O(n)" },
  run({ array }) {
    const a = [...array];
    const r = new Rec();
    const range = (lo: number, hi: number) => {
      const m: Record<number, Mark> = {};
      for (let x = lo; x <= hi; x++) m[x] = "range";
      return m;
    };
    let depth = 0;
    const sort = (lo: number, hi: number) => {
      r.push({ line: 0, arr: a, vars: { lo, hi, depth }, marks: range(lo, hi), pointers: { lo, hi }, note: n(`[${lo}..${hi}] hissəsini sıralayırıq.`, `Sorting the range [${lo}..${hi}].`) });
      if (lo >= hi) return;
      const mid = Math.floor((lo + hi) / 2);
      r.push({ line: 2, arr: a, vars: { lo, mid, hi }, marks: range(lo, hi), pointers: { lo, mid, hi }, note: n(`Ortadan bölürük: mid = ${mid}.`, `Split in the middle: mid = ${mid}.`) });
      depth++;
      sort(lo, mid);
      sort(mid + 1, hi);
      depth--;
      const left = a.slice(lo, mid + 1);
      const right = a.slice(mid + 1, hi + 1);
      r.push({ line: 8, arr: a, vars: { left: `[${left}]`, right: `[${right}]` }, marks: range(lo, hi), note: n(`İki sıralı hissəni birləşdiririk: [${left}] və [${right}].`, `Merge the two sorted halves: [${left}] and [${right}].`) });
      let i = 0, j = 0, k = lo;
      while (i < left.length && j < right.length) {
        r.cmp++;
        a[k] = left[i] <= right[j] ? left[i++] : right[j++];
        r.ops++;
        r.push({ line: 11, arr: a, vars: { i, j, k }, marks: { ...range(lo, hi), [k]: "write" }, note: n(`Daha kiçik olan ${a[k]} ${k}-ci yerə yazılır.`, `The smaller value ${a[k]} is written to position ${k}.`) });
        k++;
      }
      while (i < left.length) {
        a[k] = left[i++];
        r.ops++;
        r.push({ line: 12, arr: a, vars: { i, k }, marks: { ...range(lo, hi), [k]: "write" }, note: n("Sol hissədən qalanı köçürürük.", "Copy what is left of the left half.") });
        k++;
      }
      while (j < right.length) {
        a[k] = right[j++];
        r.ops++;
        r.push({ line: 13, arr: a, vars: { j, k }, marks: { ...range(lo, hi), [k]: "write" }, note: n("Sağ hissədən qalanı köçürürük.", "Copy what is left of the right half.") });
        k++;
      }
    };
    sort(0, a.length - 1);
    r.push({ line: 6, arr: a, marks: sortedMarks(0, a.length - 1), note: n("Massiv sıralandı.", "The array is sorted.") });
    return r.frames;
  },
};

export const quick: Algorithm = {
  id: "quick",
  category: "sorting",
  title: n("Sürətli sıralama (Quick Sort)", "Quick Sort", "Hızlı Sıralama", "Быстрая сортировка"),
  summary: n("Dayaq (pivot) seçir, kiçikləri sola, böyükləri sağa keçirir, sonra hər tərəfi ayrıca sıralayır.", "Picks a pivot, moves smaller values to its left and larger to its right, then sorts each side."),
  input: "array",
  defaults: DEFAULT,
  code: [
    "function quickSort(a, lo = 0, hi = a.length - 1) {",
    "  if (lo >= hi) return;",
    "  const p = partition(a, lo, hi);",
    "  quickSort(a, lo, p - 1);",
    "  quickSort(a, p + 1, hi);",
    "}",
    "function partition(a, lo, hi) {",
    "  const pivot = a[hi];",
    "  let i = lo;",
    "  for (let j = lo; j < hi; j++) {",
    "    if (a[j] < pivot) {",
    "      [a[i], a[j]] = [a[j], a[i]];",
    "      i++;",
    "    }",
    "  }",
    "  [a[i], a[hi]] = [a[hi], a[i]];",
    "  return i;",
    "}",
  ],
  complexity: { best: "O(n log n)", avg: "O(n log n)", worst: "O(n²)", space: "O(log n)" },
  run({ array }) {
    const a = [...array];
    const r = new Rec();
    const done = new Set<number>();
    const doneMarks = () => Object.fromEntries([...done].map((x) => [x, "sorted" as Mark]));
    const sort = (lo: number, hi: number) => {
      r.push({ line: 0, arr: a, vars: { lo, hi }, marks: doneMarks(), pointers: { lo, hi }, note: n(`[${lo}..${hi}] hissəsi.`, `Range [${lo}..${hi}].`) });
      if (lo >= hi) {
        if (lo === hi) done.add(lo);
        return;
      }
      const pivot = a[hi];
      r.push({ line: 7, arr: a, vars: { lo, hi, pivot }, marks: { ...doneMarks(), [hi]: "pivot" }, note: n(`Dayaq: ${pivot} (sonuncu element).`, `Pivot: ${pivot} (the last element).`) });
      let i = lo;
      for (let j = lo; j < hi; j++) {
        r.cmp++;
        r.push({ line: 10, arr: a, vars: { i, j, pivot }, marks: { ...doneMarks(), [hi]: "pivot", [j]: "compare" }, pointers: { i, j }, note: n(`${a[j]} < ${pivot}?`, `Is ${a[j]} < ${pivot}?`) });
        if (a[j] < pivot) {
          [a[i], a[j]] = [a[j], a[i]];
          r.ops++;
          r.push({ line: 11, arr: a, vars: { i, j, pivot }, marks: { ...doneMarks(), [hi]: "pivot", [i]: "swap", [j]: "swap" }, pointers: { i, j }, note: n(`${a[i]} sol tərəfə keçir.`, `${a[i]} moves to the left side.`) });
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      r.ops++;
      done.add(i);
      r.push({ line: 15, arr: a, vars: { p: i, pivot }, marks: { ...doneMarks(), [i]: "found" }, note: n(`Dayaq ${pivot} öz yerinə (${i}) qoyuldu: solda kiçiklər, sağda böyüklər.`, `Pivot ${pivot} lands at its final position ${i}: smaller on the left, larger on the right.`) });
      sort(lo, i - 1);
      sort(i + 1, hi);
    };
    sort(0, a.length - 1);
    r.push({ line: 5, arr: a, marks: sortedMarks(0, a.length - 1), note: n("Massiv sıralandı.", "The array is sorted.") });
    return r.frames;
  },
};

export const heap: Algorithm = {
  id: "heap",
  category: "sorting",
  title: n("Yığın sıralaması (Heap Sort)", "Heap Sort", "Yığın Sıralaması", "Пирамидальная сортировка"),
  summary: n("Massivi maksimum-yığına çevirir, sonra ən böyüyü dəfələrlə sona köçürür.", "Turns the array into a max-heap, then repeatedly moves the largest element to the end."),
  input: "array",
  defaults: DEFAULT,
  code: [
    "function heapSort(a) {",
    "  const n = a.length;",
    "  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) heapify(a, n, i);",
    "  for (let end = n - 1; end > 0; end--) {",
    "    [a[0], a[end]] = [a[end], a[0]];",
    "    heapify(a, end, 0);",
    "  }",
    "}",
    "function heapify(a, n, i) {",
    "  let big = i; const l = 2 * i + 1, r = 2 * i + 2;",
    "  if (l < n && a[l] > a[big]) big = l;",
    "  if (r < n && a[r] > a[big]) big = r;",
    "  if (big !== i) {",
    "    [a[i], a[big]] = [a[big], a[i]];",
    "    heapify(a, n, big);",
    "  }",
    "}",
  ],
  complexity: { best: "O(n log n)", avg: "O(n log n)", worst: "O(n log n)", space: "O(1)" },
  run({ array }) {
    const a = [...array];
    const r = new Rec();
    const len = a.length;
    const heapify = (size: number, i: number) => {
      let big = i;
      const l = 2 * i + 1, rr = 2 * i + 2;
      if (l < size) {
        r.cmp++;
        r.push({ line: 10, arr: a, vars: { i, l, big }, marks: { ...sortedMarks(size, len - 1), [l]: "compare", [big]: "compare" }, note: n(`Sol uşaq ${a[l]} > ${a[big]}?`, `Left child ${a[l]} > ${a[big]}?`) });
        if (a[l] > a[big]) big = l;
      }
      if (rr < size) {
        r.cmp++;
        r.push({ line: 11, arr: a, vars: { i, r: rr, big }, marks: { ...sortedMarks(size, len - 1), [rr]: "compare", [big]: "compare" }, note: n(`Sağ uşaq ${a[rr]} > ${a[big]}?`, `Right child ${a[rr]} > ${a[big]}?`) });
        if (a[rr] > a[big]) big = rr;
      }
      if (big !== i) {
        [a[i], a[big]] = [a[big], a[i]];
        r.ops++;
        r.push({ line: 13, arr: a, vars: { i, big }, marks: { ...sortedMarks(size, len - 1), [i]: "swap", [big]: "swap" }, note: n("Böyük uşaq yuxarı qalxır.", "The larger child moves up.") });
        heapify(size, big);
      }
    };
    r.push({ line: 0, arr: a, note: n("Başlanğıc massiv. Massiv ağac kimi oxunur: i-nin uşaqları 2i+1 və 2i+2.", "The starting array, read as a tree: the children of i are 2i+1 and 2i+2.") });
    for (let i = Math.floor(len / 2) - 1; i >= 0; i--) {
      r.push({ line: 2, arr: a, vars: { i }, marks: { [i]: "pivot" }, note: n(`Yığın qururuq: ${i}-ci düyün.`, `Building the heap: node ${i}.`) });
      heapify(len, i);
    }
    r.push({ line: 3, arr: a, marks: { 0: "found" }, note: n(`Maksimum-yığın hazırdır: ən böyük (${a[0]}) zirvədədir.`, `The max-heap is ready: the largest (${a[0]}) is at the top.`) });
    for (let end = len - 1; end > 0; end--) {
      [a[0], a[end]] = [a[end], a[0]];
      r.ops++;
      r.push({ line: 4, arr: a, vars: { end }, marks: { ...sortedMarks(end, len - 1) }, note: n(`${a[end]} sona köçür və yerində qalır.`, `${a[end]} moves to the end and stays there.`) });
      heapify(end, 0);
    }
    r.push({ line: 7, arr: a, marks: sortedMarks(0, len - 1), note: n("Massiv sıralandı.", "The array is sorted.") });
    return r.frames;
  },
};

export const SORTING = [bubble, selection, insertion, merge, quick, heap];
