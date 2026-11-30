import type { Algorithm, Frame, Mark, TreeNode } from "./types";
import { n, Rec } from "./rec";

export interface Op {
  verb: string;
  args: string[];
}

export function parseOps(text: string): Op[] {
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim().split(/\s+/).filter(Boolean))
    .filter((p) => p.length)
    .map(([verb, ...args]) => ({ verb: verb.toLowerCase(), args }));
}

const num = (s: string | undefined) => {
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
};
const bad = (op: Op) => n(`Naməlum və ya səhv əmr: "${op.verb} ${op.args.join(" ")}".`, `Unknown or invalid command: "${op.verb} ${op.args.join(" ")}".`);

// ---------------------------------------------------------------- array
export const arrayOps: Algorithm = {
  id: "array",
  category: "structures",
  title: n("Massiv (Array)", "Array", "Dizi", "Массив"),
  summary: n("Elementlər yaddaşda yan-yana durur: indekslə oxumaq O(1), ortaya əlavə etmək və silmək isə elementləri sürüşdürdüyü üçün O(n).", "Elements sit next to each other in memory: reading by index is O(1), inserting or deleting in the middle is O(n) because elements must shift."),
  input: "ops",
  defaults: { array: [10, 20, 30, 40, 50], ops: "get 2, insert 1 15, delete 3, set 0 5" },
  code: [
    "// insert(i, x): shift right, then write",
    "function insert(a, i, x) {",
    "  for (let k = a.length; k > i; k--) a[k] = a[k - 1];",
    "  a[i] = x;",
    "}",
    "function remove(a, i) {",
    "  for (let k = i; k < a.length - 1; k++) a[k] = a[k + 1];",
    "  a.length--;",
    "}",
    "const get = (a, i) => a[i];      // O(1)",
    "const set = (a, i, x) => (a[i] = x); // O(1)",
  ],
  complexity: { best: "O(1) get/set", avg: "O(n) insert/delete", worst: "O(n)", space: "O(n)" },
  run({ array, ops }) {
    const a = [...array];
    const r = new Rec();
    r.push({ line: 0, arr: a, note: n("Başlanğıc massiv.", "The starting array.") });
    for (const op of parseOps(ops)) {
      const i = num(op.args[0]);
      const x = num(op.args[1]);
      if (op.verb === "get" && i !== null && i >= 0 && i < a.length) {
        r.ops++;
        r.push({ line: 9, arr: a, vars: { i, "a[i]": a[i] }, marks: { [i]: "found" }, note: n(`a[${i}] = ${a[i]} — bir addımda (O(1)).`, `a[${i}] = ${a[i]} — in one step (O(1)).`) });
      } else if (op.verb === "set" && i !== null && x !== null && i >= 0 && i < a.length) {
        a[i] = x;
        r.ops++;
        r.push({ line: 10, arr: a, vars: { i, x }, marks: { [i]: "write" }, note: n(`a[${i}] = ${x}.`, `a[${i}] = ${x}.`) });
      } else if (op.verb === "insert" && i !== null && x !== null && i >= 0 && i <= a.length && a.length < 16) {
        a.push(a[a.length - 1] ?? 0);
        for (let k = a.length - 1; k > i; k--) {
          a[k] = a[k - 1];
          r.ops++;
          r.push({ line: 2, arr: a, vars: { k, i, x }, marks: { [k]: "write" }, note: n(`a[${k}] ← a[${k - 1}] (sağa sürüşdürmə).`, `a[${k}] ← a[${k - 1}] (shift right).`) });
        }
        a[i] = x;
        r.ops++;
        r.push({ line: 3, arr: a, vars: { i, x }, marks: { [i]: "found" }, note: n(`${x} ${i}-ci yerə yazıldı.`, `${x} written at index ${i}.`) });
      } else if (op.verb === "delete" && i !== null && i >= 0 && i < a.length) {
        r.push({ line: 5, arr: a, vars: { i }, marks: { [i]: "swap" }, note: n(`a[${i}] = ${a[i]} silinir.`, `Removing a[${i}] = ${a[i]}.`) });
        for (let k = i; k < a.length - 1; k++) {
          a[k] = a[k + 1];
          r.ops++;
          r.push({ line: 6, arr: a, vars: { k }, marks: { [k]: "write" }, note: n(`a[${k}] ← a[${k + 1}] (sola sürüşdürmə).`, `a[${k}] ← a[${k + 1}] (shift left).`) });
        }
        a.pop();
        r.push({ line: 7, arr: a, note: n("Uzunluq bir azaldı.", "The length shrinks by one.") });
      } else r.push({ line: 0, arr: a, note: bad(op) });
    }
    return r.frames;
  },
};

// ---------------------------------------------------------------- stack & queue
const cells = (items: string[], mark?: { i: number; m: Mark }) => items.map((label, i) => ({ id: `${i}:${label}`, label, mark: mark && mark.i === i ? mark.m : undefined }));

export const stack: Algorithm = {
  id: "stack",
  category: "structures",
  title: n("Stek (Stack)", "Stack", "Yığıt (Stack)", "Стек"),
  summary: n("Son girən ilk çıxır (LIFO) — boşqab qalağı kimi. Geri al (undo), funksiya çağırışları və mötərizə yoxlaması stekdir.", "Last in, first out (LIFO) — like a pile of plates. Undo, function calls and bracket matching all use stacks."),
  input: "ops",
  defaults: { ops: "push 3, push 7, push 1, peek, pop, push 9, pop, pop" },
  code: [
    "class Stack {",
    "  items = [];",
    "  push(x) { this.items.push(x); }",
    "  pop() { return this.items.pop(); }",
    "  peek() { return this.items[this.items.length - 1]; }",
    "}",
  ],
  complexity: { best: "O(1)", avg: "O(1)", worst: "O(1)", space: "O(n)" },
  run({ ops }) {
    const s: string[] = [];
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, mark?: { i: number; m: Mark }, vars?: Frame["vars"]) => r.push({ line, note, cells: cells(s, mark), cellsKind: "stack", vars: { size: s.length, ...vars } });
    f(1, n("Boş stek.", "An empty stack."));
    for (const op of parseOps(ops)) {
      r.ops++;
      if (op.verb === "push" && op.args[0] && s.length < 12) {
        s.push(op.args[0]);
        f(2, n(`${op.args[0]} zirvəyə qoyuldu.`, `${op.args[0]} is placed on top.`), { i: s.length - 1, m: "found" });
      } else if (op.verb === "pop") {
        if (!s.length) f(3, n("Stek boşdur — pop undefined qaytarır.", "The stack is empty — pop returns undefined."));
        else {
          f(3, n(`Zirvədəki ${s[s.length - 1]} çıxarılır.`, `${s[s.length - 1]} is taken off the top.`), { i: s.length - 1, m: "swap" });
          const v = s.pop();
          f(3, n(`pop() → ${v}.`, `pop() → ${v}.`), undefined, { returned: v ?? null });
        }
      } else if (op.verb === "peek") f(4, n(s.length ? `Zirvəyə baxırıq: ${s[s.length - 1]} (çıxarmırıq).` : "Stek boşdur.", s.length ? `Look at the top: ${s[s.length - 1]} (without removing).` : "The stack is empty."), s.length ? { i: s.length - 1, m: "compare" } : undefined);
      else f(0, bad(op));
    }
    return r.frames;
  },
};

export const queue: Algorithm = {
  id: "queue",
  category: "structures",
  title: n("Növbə (Queue)", "Queue", "Kuyruk", "Очередь"),
  summary: n("İlk girən ilk çıxır (FIFO) — kassadakı növbə kimi. Tapşırıq növbələri, BFS, printer növbəsi.", "First in, first out (FIFO) — like a line at the checkout. Task queues, BFS, print queues."),
  input: "ops",
  defaults: { ops: "enqueue A, enqueue B, enqueue C, dequeue, front, enqueue D, dequeue" },
  code: [
    "class Queue {",
    "  items = [];",
    "  enqueue(x) { this.items.push(x); }",
    "  dequeue() { return this.items.shift(); }",
    "  front() { return this.items[0]; }",
    "}",
  ],
  complexity: { best: "O(1)", avg: "O(1)*", worst: "O(n) shift", space: "O(n)" },
  run({ ops }) {
    const q: string[] = [];
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, mark?: { i: number; m: Mark }, vars?: Frame["vars"]) => r.push({ line, note, cells: cells(q, mark), cellsKind: "queue", vars: { size: q.length, ...vars } });
    f(1, n("Boş növbə.", "An empty queue."));
    for (const op of parseOps(ops)) {
      r.ops++;
      if ((op.verb === "enqueue" || op.verb === "push") && op.args[0] && q.length < 12) {
        q.push(op.args[0]);
        f(2, n(`${op.args[0]} növbənin sonuna.`, `${op.args[0]} joins the back.`), { i: q.length - 1, m: "found" });
      } else if (op.verb === "dequeue" || op.verb === "pop") {
        if (!q.length) f(3, n("Növbə boşdur.", "The queue is empty."));
        else {
          f(3, n(`Öndəki ${q[0]} çıxır.`, `${q[0]} leaves from the front.`), { i: 0, m: "swap" });
          const v = q.shift();
          f(3, n(`dequeue() → ${v}.`, `dequeue() → ${v}.`), undefined, { returned: v ?? null });
        }
      } else if (op.verb === "front" || op.verb === "peek") f(4, n(q.length ? `Öndə ${q[0]} var.` : "Növbə boşdur.", q.length ? `${q[0]} is at the front.` : "The queue is empty."), q.length ? { i: 0, m: "compare" } : undefined);
      else f(0, bad(op));
    }
    return r.frames;
  },
};

// ---------------------------------------------------------------- linked list
export const linkedList: Algorithm = {
  id: "linkedlist",
  category: "structures",
  title: n("Əlaqəli siyahı (Linked List)", "Linked List", "Bağlı Liste", "Связный список"),
  summary: n("Hər düyün dəyəri və növbətinin ünvanını saxlayır. Başa əlavə O(1), axtarış isə zəncir boyunca gəzdiyi üçün O(n).", "Each node stores a value and a pointer to the next one. Adding at the head is O(1); searching walks the chain, O(n)."),
  input: "ops",
  defaults: { ops: "last 10, last 20, first 5, last 30, find 20, remove 10" },
  code: [
    "class Node { constructor(value, next = null) { this.value = value; this.next = next; } }",
    "class LinkedList {",
    "  head = null;",
    "  addFirst(x) { this.head = new Node(x, this.head); }",
    "  addLast(x) {",
    "    let cur = this.head;",
    "    if (!cur) { this.head = new Node(x); return; }",
    "    while (cur.next) cur = cur.next;",
    "    cur.next = new Node(x);",
    "  }",
    "  remove(x) {",
    "    if (this.head?.value === x) { this.head = this.head.next; return; }",
    "    let cur = this.head;",
    "    while (cur?.next && cur.next.value !== x) cur = cur.next;",
    "    if (cur?.next) cur.next = cur.next.next;",
    "  }",
    "}",
  ],
  complexity: { best: "O(1) head", avg: "O(n) search", worst: "O(n)", space: "O(n)" },
  run({ ops }) {
    const list: string[] = [];
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, mark?: { i: number; m: Mark }, vars?: Frame["vars"]) => r.push({ line, note, cells: cells(list, mark), cellsKind: "list", vars: { length: list.length, ...vars } });
    f(2, n("Boş siyahı: head = null.", "An empty list: head = null."));
    for (const op of parseOps(ops)) {
      const x = op.args[0];
      if (op.verb === "first" && x && list.length < 10) {
        list.unshift(x);
        r.ops++;
        f(3, n(`Yeni düyün ${x} başa qoyuldu — heç nə sürüşmədi (O(1)).`, `New node ${x} becomes the head — nothing shifts (O(1)).`), { i: 0, m: "found" });
      } else if (op.verb === "last" && x && list.length < 10) {
        for (let i = 0; i < list.length; i++) {
          r.cmp++;
          f(7, n(`Sona qədər gəzirik: ${list[i]}.`, `Walking to the end: ${list[i]}.`), { i, m: "compare" });
        }
        list.push(x);
        r.ops++;
        f(8, n(`${x} sona bağlandı.`, `${x} is linked at the end.`), { i: list.length - 1, m: "found" });
      } else if (op.verb === "find" && x) {
        let hit = -1;
        for (let i = 0; i < list.length; i++) {
          r.cmp++;
          if (list[i] === x) {
            hit = i;
            f(13, n(`${x} tapıldı (${i + 1}-ci düyün).`, `Found ${x} (node ${i + 1}).`), { i, m: "found" });
            break;
          }
          f(13, n(`${list[i]} ≠ ${x}, növbəti düyünə.`, `${list[i]} ≠ ${x}, follow next.`), { i, m: "compare" });
        }
        if (hit < 0) f(13, n(`${x} siyahıda yoxdur.`, `${x} is not in the list.`));
      } else if (op.verb === "remove" && x) {
        const i = list.indexOf(x);
        for (let k = 0; k <= (i < 0 ? list.length - 1 : i); k++) {
          r.cmp++;
          f(k === 0 ? 11 : 13, n(`${list[k]} yoxlanır.`, `Checking ${list[k]}.`), { i: k, m: "compare" });
        }
        if (i < 0) f(14, n(`${x} tapılmadı — dəyişiklik yoxdur.`, `${x} not found — nothing changes.`));
        else {
          f(14, n(`Əvvəlki düyünün next-i ${x}-dən sonrakına yönəldilir.`, `The previous node's next now skips ${x}.`), { i, m: "swap" });
          list.splice(i, 1);
          r.ops++;
          f(14, n(`${x} silindi.`, `${x} removed.`));
        }
      } else f(1, bad(op));
    }
    return r.frames;
  },
};

// ---------------------------------------------------------------- hash table
export const HASH_SIZE = 7;
export const hashKey = (key: string) => {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % HASH_SIZE;
  return h;
};

export const hashTable: Algorithm = {
  id: "hashtable",
  category: "structures",
  title: n("Heş cədvəli (Hash Table)", "Hash Table", "Hash Tablosu", "Хеш-таблица"),
  summary: n("Heş funksiyası açarı qutu nömrəsinə çevirir, ona görə axtarış orta hesabla O(1)-dir. Eyni qutuya düşən açarlar zəncir (siyahı) şəklində saxlanır — buna toqquşma deyilir.", "A hash function turns a key into a bucket number, so lookups are O(1) on average. Keys landing in the same bucket are chained in a list — a collision."),
  input: "ops",
  defaults: { ops: "add apple, add pear, add plum, add kiwi, add fig, has pear, has mango, delete apple" },
  code: [
    "class HashSet {",
    "  buckets = Array.from({ length: 7 }, () => []);",
    "  hash(key) { let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 7; return h; }",
    "  add(key) {",
    "    const b = this.buckets[this.hash(key)];",
    "    if (!b.includes(key)) b.push(key);",
    "  }",
    "  has(key) { return this.buckets[this.hash(key)].includes(key); }",
    "  delete(key) {",
    "    const b = this.buckets[this.hash(key)];",
    "    if (b.includes(key)) b.splice(b.indexOf(key), 1);",
    "  }",
    "}",
  ],
  complexity: { best: "O(1)", avg: "O(1)", worst: "O(n)", space: "O(n)" },
  run({ ops }) {
    const buckets: string[][] = Array.from({ length: HASH_SIZE }, () => []);
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, hi?: { b: number; key?: string; m: Mark }, vars?: Frame["vars"]) =>
      r.push({ line, note, vars, buckets: buckets.map((b, bi) => [{ key: `#${bi}`, mark: hi && hi.b === bi && !hi.key ? hi.m : undefined }, ...b.map((key) => ({ key, mark: hi && hi.b === bi && hi.key === key ? hi.m : undefined }))]) });
    f(1, n("7 boş qutu.", "Seven empty buckets."));
    for (const op of parseOps(ops)) {
      const key = op.args[0];
      if (!key || !["add", "has", "delete"].includes(op.verb)) {
        f(0, bad(op));
        continue;
      }
      const h = hashKey(key);
      r.ops++;
      f(2, n(`hash("${key}") = ${h}.`, `hash("${key}") = ${h}.`), { b: h, m: "compare" }, { key, hash: h });
      const b = buckets[h];
      if (op.verb === "add") {
        r.cmp += b.length;
        if (b.includes(key)) f(5, n("Artıq var — əlavə edilmir.", "Already present — nothing added."), { b: h, key, m: "compare" });
        else {
          const collision = b.length > 0;
          b.push(key);
          f(5, collision ? n(`Toqquşma! ${h}-cü qutuda artıq ${b.length - 1} açar var; "${key}" zəncirə əlavə olundu.`, `Collision! Bucket ${h} already holds ${b.length - 1} key(s); "${key}" is chained.`) : n(`"${key}" ${h}-cü qutuya qoyuldu.`, `"${key}" goes into bucket ${h}.`), { b: h, key, m: "found" });
        }
      } else if (op.verb === "has") {
        r.cmp += Math.max(1, b.indexOf(key) + 1 || b.length);
        f(7, b.includes(key) ? n(`"${key}" var → true. Yalnız bir qutuya baxdıq.`, `"${key}" is present → true. We looked in one bucket only.`) : n(`"${key}" yoxdur → false.`, `"${key}" is absent → false.`), b.includes(key) ? { b: h, key, m: "found" } : { b: h, m: "gone" });
      } else {
        if (b.includes(key)) {
          f(10, n(`"${key}" silinir.`, `Deleting "${key}".`), { b: h, key, m: "swap" });
          b.splice(b.indexOf(key), 1);
          f(10, n("Silindi.", "Deleted."), { b: h, m: "compare" });
        } else f(10, n(`"${key}" yoxdur — dəyişiklik yoxdur.`, `"${key}" is absent — nothing changes.`), { b: h, m: "gone" });
      }
    }
    return r.frames;
  },
};

// ---------------------------------------------------------------- BST
interface BNode {
  v: number;
  l: BNode | null;
  r: BNode | null;
}
export const bstToTree = (b: BNode | null, mark?: Map<number, Mark>): TreeNode | null =>
  b ? { id: String(b.v), label: String(b.v), mark: mark?.get(b.v), children: b.l || b.r ? [bstToTree(b.l, mark), bstToTree(b.r, mark)] : [] } : null;

export const bst: Algorithm = {
  id: "bst",
  category: "structures",
  title: n("İkili axtarış ağacı (BST)", "Binary Search Tree", "İkili Arama Ağacı", "Двоичное дерево поиска"),
  summary: n("Hər düyünün solunda kiçiklər, sağında böyüklər durur. Balanslı ağacda axtarış O(log n), sıralı daxiletmədə isə ağac zəncirə çevrilir (O(n)).", "Smaller values live in the left subtree and larger in the right. Balanced trees search in O(log n); inserting sorted data degrades into a chain (O(n))."),
  input: "ops",
  defaults: { ops: "insert 50, insert 30, insert 70, insert 20, insert 40, insert 60, insert 80, search 60, search 35" },
  code: [
    "function insert(node, x) {",
    "  if (!node) return { value: x, left: null, right: null };",
    "  if (x < node.value) node.left = insert(node.left, x);",
    "  else if (x > node.value) node.right = insert(node.right, x);",
    "  return node;",
    "}",
    "function search(node, x) {",
    "  if (!node || node.value === x) return node;",
    "  return x < node.value ? search(node.left, x) : search(node.right, x);",
    "}",
  ],
  complexity: { best: "O(log n)", avg: "O(log n)", worst: "O(n)", space: "O(n)" },
  run({ ops }) {
    let root: BNode | null = null;
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, marks?: [number, Mark][], vars?: Frame["vars"]) => r.push({ line, note, vars, tree: bstToTree(root, new Map(marks)) });
    f(0, n("Boş ağac.", "An empty tree."));
    let count = 0;
    for (const op of parseOps(ops)) {
      const x = num(op.args[0]);
      if (x === null || (op.verb !== "insert" && op.verb !== "search")) {
        f(0, bad(op));
        continue;
      }
      if (op.verb === "insert") {
        if (count >= 15) continue;
        if (!root) {
          root = { v: x, l: null, r: null };
          count++;
          f(1, n(`${x} kök olur.`, `${x} becomes the root.`), [[x, "found"]], { x });
          continue;
        }
        let cur: BNode = root;
        for (;;) {
          r.cmp++;
          if (x === cur.v) {
            f(4, n(`${x} artıq var.`, `${x} is already in the tree.`), [[cur.v, "compare"]], { x });
            break;
          }
          const goLeft = x < cur.v;
          f(goLeft ? 2 : 3, n(`${x} ${goLeft ? "<" : ">"} ${cur.v} → ${goLeft ? "sola" : "sağa"}.`, `${x} ${goLeft ? "<" : ">"} ${cur.v} → go ${goLeft ? "left" : "right"}.`), [[cur.v, "compare"]], { x, node: cur.v });
          const nextNode: BNode | null = goLeft ? cur.l : cur.r;
          if (!nextNode) {
            const nn = { v: x, l: null, r: null };
            if (goLeft) cur.l = nn;
            else cur.r = nn;
            count++;
            r.ops++;
            f(1, n(`Boş yer tapıldı — ${x} buraya yerləşdi.`, `Empty spot found — ${x} is placed here.`), [[x, "found"]], { x });
            break;
          }
          cur = nextNode;
        }
      } else {
        let cur: BNode | null = root;
        for (;;) {
          r.cmp++;
          if (!cur) {
            f(7, n(`${x} tapılmadı (null-a çatdıq).`, `${x} not found (reached null).`), [], { x });
            break;
          }
          if (cur.v === x) {
            f(7, n(`${x} tapıldı!`, `Found ${x}!`), [[x, "found"]], { x });
            break;
          }
          f(8, n(`${x} ${x < cur.v ? "<" : ">"} ${cur.v} → ${x < cur.v ? "sola" : "sağa"}.`, `${x} ${x < cur.v ? "<" : ">"} ${cur.v} → go ${x < cur.v ? "left" : "right"}.`), [[cur.v, "compare"]], { x, node: cur.v });
          cur = x < cur.v ? cur.l : cur.r;
        }
      }
    }
    return r.frames;
  },
};

// ---------------------------------------------------------------- tree traversal
export const traversal: Algorithm = {
  id: "traversal",
  category: "structures",
  title: n("Ağacın gəzilməsi (in-order)", "Tree traversal (in-order)", "Ağaç dolaşımı (in-order)", "Обход дерева (in-order)"),
  summary: n("In-order: sol alt ağac → düyün → sağ alt ağac. BST-də dəyərləri sıralı verir. Pre-order və post-order isə düyünü əvvəl və ya sonda ziyarət edir.", "In-order: left subtree → node → right subtree. On a BST it yields the values in sorted order. Pre-order and post-order visit the node first or last."),
  input: "array",
  defaults: { array: [50, 30, 70, 20, 40, 60, 80] },
  code: [
    "function inOrder(node, visit) {",
    "  if (!node) return;",
    "  inOrder(node.left, visit);",
    "  visit(node.value);",
    "  inOrder(node.right, visit);",
    "}",
  ],
  complexity: { best: "O(n)", avg: "O(n)", worst: "O(n)", space: "O(h)" },
  run({ array }) {
    let root: BNode | null = null;
    for (const x of array.slice(0, 15)) {
      if (!root) {
        root = { v: x, l: null, r: null };
        continue;
      }
      let cur: BNode = root;
      for (;;) {
        if (x === cur.v) break;
        const side = x < cur.v ? "l" : "r";
        if (!cur[side]) {
          cur[side] = { v: x, l: null, r: null };
          break;
        }
        cur = cur[side]!;
      }
    }
    const r = new Rec();
    const out: number[] = [];
    const marks = new Map<number, Mark>();
    const f = (line: number, note: ReturnType<typeof n>) => r.push({ line, note, tree: bstToTree(root, new Map(marks)), vars: { output: out.join(", ") || "—" } });
    f(0, n("Massivdən BST quruldu. In-order gəzirik.", "A BST was built from the array. Walking it in-order."));
    const go = (node: BNode | null) => {
      if (!node) return;
      marks.set(node.v, "compare");
      f(2, n(`${node.v}: əvvəl sol alt ağac.`, `${node.v}: first the left subtree.`));
      go(node.l);
      out.push(node.v);
      marks.set(node.v, "found");
      r.ops++;
      f(3, n(`${node.v} ziyarət olunur.`, `Visit ${node.v}.`));
      go(node.r);
      marks.set(node.v, "sorted");
    };
    go(root);
    f(5, n(`Nəticə sıralıdır: ${out.join(", ")}.`, `The result is sorted: ${out.join(", ")}.`));
    return r.frames;
  },
};

// ---------------------------------------------------------------- min-heap
export const heapToTree = (a: number[], i = 0, mark?: Map<number, Mark>): TreeNode | null =>
  i < a.length ? { id: `h${i}`, label: String(a[i]), mark: mark?.get(i), children: 2 * i + 1 < a.length ? [heapToTree(a, 2 * i + 1, mark), heapToTree(a, 2 * i + 2, mark)] : [] } : null;

export const minHeap: Algorithm = {
  id: "minheap",
  category: "structures",
  title: n("Minimum-yığın (Min-Heap)", "Min-Heap", "Min-Yığın", "Мин-куча"),
  summary: n("Hər valideyn uşaqlarından kiçikdir, ona görə ən kiçik element həmişə zirvədədir. Prioritet növbələri, Deykstra və tapşırıq planlayıcıları yığın istifadə edir.", "Every parent is smaller than its children, so the minimum is always on top. Priority queues, Dijkstra and schedulers use heaps."),
  input: "ops",
  defaults: { ops: "push 5, push 3, push 8, push 1, push 9, push 2, pop, pop" },
  code: [
    "class MinHeap {",
    "  a = [];",
    "  push(x) {",
    "    this.a.push(x); let i = this.a.length - 1;",
    "    while (i > 0) {",
    "      const p = (i - 1) >> 1;",
    "      if (this.a[p] <= this.a[i]) break;",
    "      [this.a[p], this.a[i]] = [this.a[i], this.a[p]]; i = p;",
    "    }",
    "  }",
    "  pop() {",
    "    const top = this.a[0], last = this.a.pop();",
    "    if (this.a.length) { this.a[0] = last; this.siftDown(0); }",
    "    return top;",
    "  }",
    "  siftDown(i) {",
    "    for (;;) {",
    "      let m = i; const l = 2 * i + 1, r = l + 1;",
    "      if (l < this.a.length && this.a[l] < this.a[m]) m = l;",
    "      if (r < this.a.length && this.a[r] < this.a[m]) m = r;",
    "      if (m === i) return;",
    "      [this.a[m], this.a[i]] = [this.a[i], this.a[m]]; i = m;",
    "    }",
    "  }",
    "}",
  ],
  complexity: { best: "O(1) peek", avg: "O(log n)", worst: "O(log n)", space: "O(n)" },
  run({ ops }) {
    const a: number[] = [];
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, marks: [number, Mark][] = [], vars?: Frame["vars"]) => {
      const m = new Map(marks);
      r.push({ line, note, vars, arr: a, marks: Object.fromEntries(marks), tree: heapToTree(a, 0, m) });
    };
    f(1, n("Boş yığın.", "An empty heap."));
    for (const op of parseOps(ops)) {
      if (op.verb === "push" && num(op.args[0]) !== null && a.length < 15) {
        const x = num(op.args[0])!;
        a.push(x);
        let i = a.length - 1;
        r.ops++;
        f(3, n(`${x} sona əlavə olundu.`, `${x} is appended at the end.`), [[i, "found"]], { x });
        while (i > 0) {
          const p = (i - 1) >> 1;
          r.cmp++;
          f(6, n(`Valideyn ${a[p]} ≤ ${a[i]}?`, `Parent ${a[p]} ≤ ${a[i]}?`), [[p, "compare"], [i, "compare"]], { i, p });
          if (a[p] <= a[i]) break;
          [a[p], a[i]] = [a[i], a[p]];
          r.ops++;
          f(7, n(`Xeyr — ${a[p]} yuxarı qalxır.`, `No — ${a[p]} moves up.`), [[p, "swap"], [i, "swap"]], { i, p });
          i = p;
        }
      } else if (op.verb === "pop") {
        if (!a.length) {
          f(11, n("Yığın boşdur.", "The heap is empty."));
          continue;
        }
        const top = a[0];
        f(11, n(`Zirvə (minimum) ${top} götürülür.`, `The top (minimum) ${top} is taken.`), [[0, "swap"]], { top });
        const last = a.pop()!;
        r.ops++;
        if (a.length) {
          a[0] = last;
          f(12, n(`Sonuncu element ${last} zirvəyə qoyulur və aşağı sürüşdürülür.`, `The last element ${last} goes to the top and sifts down.`), [[0, "write"]], { top });
          let i = 0;
          for (;;) {
            let m = i;
            const l = 2 * i + 1, rr = l + 1;
            if (l < a.length) {
              r.cmp++;
              if (a[l] < a[m]) m = l;
            }
            if (rr < a.length) {
              r.cmp++;
              if (a[rr] < a[m]) m = rr;
            }
            if (m === i) {
              f(20, n("Yığın qaydası bərpa olundu.", "The heap property holds again."), [[i, "sorted"]]);
              break;
            }
            [a[m], a[i]] = [a[i], a[m]];
            r.ops++;
            f(21, n(`Kiçik uşaq ${a[i]} yuxarı qalxır.`, `The smaller child ${a[i]} moves up.`), [[i, "swap"], [m, "swap"]]);
            i = m;
          }
        }
        f(13, n(`pop() → ${top}.`, `pop() → ${top}.`), [], { returned: top });
      } else f(0, bad(op));
    }
    return r.frames;
  },
};

// ---------------------------------------------------------------- trie
interface TNode {
  kids: Map<string, TNode>;
  end: boolean;
}
const trieToTree = (t: TNode, label = "•", id = "root", hi: Set<string> = new Set()): TreeNode => ({
  id,
  label: t.end && label !== "•" ? `${label}✓` : label,
  mark: hi.has(id) ? "found" : undefined,
  children: [...t.kids.entries()].sort().map(([ch, k]) => trieToTree(k, ch, `${id}/${ch}`, hi)),
});

export const trie: Algorithm = {
  id: "trie",
  category: "structures",
  title: n("Prefiks ağacı (Trie)", "Trie (prefix tree)", "Önek Ağacı (Trie)", "Префиксное дерево (Trie)"),
  summary: n("Sözləri hərf-hərf ağacda saxlayır; ortaq başlanğıclar paylaşılır. Avtomatik tamamlama və orfoqrafiya yoxlaması üçündür. Axtarış sözün uzunluğu qədər addım çəkir.", "Stores words letter by letter in a tree; shared prefixes are shared nodes. Used for autocomplete and spell-checking. Lookups take as many steps as the word is long."),
  input: "ops",
  defaults: { ops: "insert car, insert cat, insert cart, insert dog, prefix ca, prefix do, prefix cow" },
  code: [
    "class Trie {",
    "  root = {};",
    "  insert(word) {",
    "    let node = this.root;",
    "    for (const ch of word) node = node[ch] ??= {};",
    "    node.end = true;",
    "  }",
    "  startsWith(prefix) {",
    "    let node = this.root;",
    "    for (const ch of prefix) { node = node[ch]; if (!node) return false; }",
    "    return true;",
    "  }",
    "}",
  ],
  complexity: { best: "O(L)", avg: "O(L)", worst: "O(L)", space: "O(total letters)" },
  run({ ops }) {
    const root: TNode = { kids: new Map(), end: false };
    const r = new Rec();
    const f = (line: number, note: ReturnType<typeof n>, hi: string[] = [], vars?: Frame["vars"]) => r.push({ line, note, vars, tree: trieToTree(root, "•", "root", new Set(hi)) });
    f(1, n("Boş kök.", "An empty root."));
    for (const op of parseOps(ops)) {
      const w = (op.args[0] ?? "").toLowerCase().slice(0, 10);
      if (!w || !["insert", "prefix", "startswith"].includes(op.verb)) {
        f(0, bad(op));
        continue;
      }
      let node = root;
      let id = "root";
      const path: string[] = [];
      if (op.verb === "insert") {
        for (const ch of w) {
          const existed = node.kids.has(ch);
          if (!existed) node.kids.set(ch, { kids: new Map(), end: false });
          node = node.kids.get(ch)!;
          id = `${id}/${ch}`;
          path.push(id);
          r.ops++;
          f(4, existed ? n(`"${ch}" artıq var — paylaşılır.`, `"${ch}" already exists — shared.`) : n(`"${ch}" üçün yeni düyün.`, `New node for "${ch}".`), [...path], { word: w, ch });
        }
        node.end = true;
        f(5, n(`"${w}" sözünün sonu işarələndi (✓).`, `End of "${w}" is marked (✓).`), [...path], { word: w });
      } else {
        let ok = true;
        for (const ch of w) {
          r.cmp++;
          const nx = node.kids.get(ch);
          if (!nx) {
            ok = false;
            f(9, n(`"${ch}" yoxdur → false.`, `No "${ch}" → false.`), [...path], { prefix: w, ch });
            break;
          }
          node = nx;
          id = `${id}/${ch}`;
          path.push(id);
          f(9, n(`"${ch}" tapıldı.`, `Found "${ch}".`), [...path], { prefix: w, ch });
        }
        if (ok) f(10, n(`"${w}" ilə başlayan söz var → true.`, `Some word starts with "${w}" → true.`), [...path], { prefix: w });
      }
    }
    return r.frames;
  },
};

export const STRUCTURES = [arrayOps, linkedList, stack, queue, hashTable, bst, traversal, minHeap, trie];
