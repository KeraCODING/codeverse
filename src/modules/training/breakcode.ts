import type { L } from "../../content/types";
import { l } from "../../content/l";
import type { Level } from "./reading";

export type BugKind = "syntax" | "logic" | "runtime" | "type" | "algorithm" | "query" | "integration";

export interface BugChallenge {
  id: string;
  lang: "javascript" | "typescript" | "python" | "sql";
  kind: BugKind;
  level: Level;
  title: L;
  task: L;
  buggy: string;
  /** JS/TS/Python: test calls using check(name, () => condition). SQL: expected result table. */
  tests: string;
  testCount: number;
  hints: L[];
  explain: L;
  solution: string;
}

/** Appended after the learner's code. Function declarations are hoisted (JS), so tests can use them. */
export const JS_HARNESS = `
;function check(name, fn) {
  try { const ok = fn(); console.log((ok ? "✓ " : "✗ ") + name); }
  catch (e) { console.log("✗ " + name + " — " + (e && e.name) + ": " + (e && e.message)); }
}
`;
export const PY_HARNESS = `

def check(name, fn):
    try:
        print(("✓ " if fn() else "✗ ") + name)
    except Exception as e:
        print("✗ " + name + " — " + type(e).__name__ + ": " + str(e))
`;

export function buildTestProgram(c: BugChallenge, code: string): string {
  if (c.lang === "python") return `${code}\n${PY_HARNESS}\n${c.tests}\n`;
  if (c.lang === "sql") return code;
  return `${code}\n${JS_HARNESS}\n${c.tests}\n`;
}

export interface TestReport {
  passed: number;
  failed: string[];
  total: number;
  ok: boolean;
}

export function readReport(c: BugChallenge, output: string, runOk: boolean): TestReport {
  if (c.lang === "sql") {
    const norm = (s: string) => s.trim().split("\n").map((x) => x.trimEnd()).join("\n");
    const ok = runOk && norm(output) === norm(c.tests);
    return { passed: ok ? 1 : 0, failed: ok ? [] : ["result"], total: 1, ok };
  }
  const lines = output.split("\n");
  const passed = lines.filter((x) => x.startsWith("✓ ")).length;
  const failed = lines.filter((x) => x.startsWith("✗ ")).map((x) => x.slice(2));
  return { passed, failed, total: c.testCount, ok: runOk && failed.length === 0 && passed === c.testCount };
}

export const BUGS: BugChallenge[] = [
  {
    id: "js-syntax-brace",
    lang: "javascript",
    kind: "syntax",
    level: "beginner",
    title: l("Çatışmayan mötərizə", "A missing brace", "Eksik süslü parantez", "Пропущенная скобка"),
    task: l("sum funksiyası massivdəki ədədləri toplamalıdır, amma kod heç işə düşmür.", "sum should add up the numbers in an array, but the code does not even start.", "sum dizideki sayıları toplamalı ama kod hiç çalışmıyor.", "sum должна складывать числа массива, но код даже не запускается."),
    buggy: "function sum(nums) {\n  let total = 0;\n  for (const n of nums) {\n    total += n;\n  return total;\n}",
    tests: 'check("sum([1, 2, 3]) === 6", () => sum([1, 2, 3]) === 6);\ncheck("sum([]) === 0", () => sum([]) === 0);',
    testCount: 2,
    hints: [l("Hər { üçün bir } olmalıdır.", "Every { needs a }."), l("for dövrünün bağlanan mötərizəsini tapın.", "Look for where the for loop should close.")],
    explain: l("for blokunun } işarəsi yoxdur, ona görə return dövrün içində qalır və funksiyanın özü də bağlanmır — SyntaxError.", "The for block's } is missing, so return ends up inside the loop and the function never closes — SyntaxError."),
    solution: "function sum(nums) {\n  let total = 0;\n  for (const n of nums) {\n    total += n;\n  }\n  return total;\n}",
  },
  {
    id: "js-logic-average",
    lang: "javascript",
    kind: "logic",
    level: "beginner",
    title: l("Səhv orta qiymət", "A wrong average", "Yanlış ortalama", "Неверное среднее"),
    task: l("average ədədlərin ortasını qaytarmalıdır. [2, 4, 6] üçün 4 gözlənilir.", "average should return the mean. For [2, 4, 6] we expect 4."),
    buggy: "function average(nums) {\n  let total = 0;\n  for (let i = 1; i < nums.length; i++) total += nums[i];\n  return total / nums.length;\n}",
    tests: 'check("average([2, 4, 6]) === 4", () => average([2, 4, 6]) === 4);\ncheck("average([10]) === 10", () => average([10]) === 10);\ncheck("average([1, 2]) === 1.5", () => average([1, 2]) === 1.5);',
    testCount: 3,
    hints: [l("Hansı element cəmə düşmür?", "Which element is never added?"), l("Massivin ilk indeksi neçədir?", "What is the first index of an array?")],
    explain: l("Dövr 1-dən başlayır və birinci elementi (indeks 0) buraxır. Bu \"bir vahid fərq\" (off-by-one) xətasıdır.", "The loop starts at 1 and skips the first element (index 0). A classic off-by-one error."),
    solution: "function average(nums) {\n  let total = 0;\n  for (let i = 0; i < nums.length; i++) total += nums[i];\n  return total / nums.length;\n}",
  },
  {
    id: "js-runtime-find",
    lang: "javascript",
    kind: "runtime",
    level: "intermediate",
    title: l("Tapılmayan istifadəçi", "A user that is not found", "Bulunamayan kullanıcı", "Пользователь не найден"),
    task: l("nameOf(id) istifadəçinin adını, tapılmasa \"naməlum\" qaytarmalıdır.", "nameOf(id) should return the user's name, or \"unknown\" when there is no such user."),
    buggy: 'const users = [{ id: 1, name: "Aysel" }, { id: 2, name: "Murad" }];\n\nfunction nameOf(id) {\n  return users.find((u) => u.id === id).name;\n}',
    tests: 'check("nameOf(2) === \\"Murad\\"", () => nameOf(2) === "Murad");\ncheck("nameOf(9) === \\"unknown\\"", () => nameOf(9) === "unknown");',
    testCount: 2,
    hints: [l("find tapmayanda nə qaytarır?", "What does find return when nothing matches?"), l("?. və ?? operatorlarına baxın.", "Look at the ?. and ?? operators.")],
    explain: l("find heç nə tapmasa undefined qaytarır və undefined.name TypeError atır. users.find(...)?.name ?? \"unknown\" təhlükəsizdir.", "find returns undefined when nothing matches, and undefined.name throws a TypeError. users.find(...)?.name ?? \"unknown\" is safe."),
    solution: 'const users = [{ id: 1, name: "Aysel" }, { id: 2, name: "Murad" }];\n\nfunction nameOf(id) {\n  return users.find((u) => u.id === id)?.name ?? "unknown";\n}',
  },
  {
    id: "ts-type-total",
    lang: "typescript",
    kind: "type",
    level: "intermediate",
    title: l("Ədəd yerinə mətn", "Text instead of a number", "Sayı yerine metin", "Строка вместо числа"),
    task: l("total səbətdəki qiymətləri toplamalıdır, amma qəribə nəticə verir.", "total should add up the prices in a cart, but the result looks strange."),
    buggy: "interface Item { name: string; price: number }\n\nfunction total(items: Item[]) {\n  return items.reduce((sum, item) => sum + item.price, \"0\");\n}",
    tests: 'check("total of 10 + 20 === 30", () => total([{ name: "a", price: 10 }, { name: "b", price: 20 }]) === 30);\ncheck("empty cart === 0", () => total([]) === 0);',
    testCount: 2,
    hints: [l("reduce-un başlanğıc dəyərinin tipi nədir?", "What type is reduce's starting value?"), l("\"0\" + 10 nə verir?", "What is \"0\" + 10?")],
    explain: l("Başlanğıc dəyər \"0\" mətndir, ona görə + birləşdirmə edir: \"01020\". Başlanğıc 0 (ədəd) olmalıdır. Funksiyaya : number nəticə tipi yazsaydıq, TypeScript bunu dərhal tutardı.", "The start value \"0\" is a string, so + concatenates: \"01020\". It must be the number 0. Annotating the return type as : number would have let TypeScript catch it immediately."),
    solution: "interface Item { name: string; price: number }\n\nfunction total(items: Item[]): number {\n  return items.reduce((sum, item) => sum + item.price, 0);\n}",
  },
  {
    id: "js-algo-binsearch",
    lang: "javascript",
    kind: "algorithm",
    level: "advanced",
    title: l("Son elementi tapmayan ikili axtarış", "Binary search misses the last element", "Son öğeyi bulamayan ikili arama", "Бинарный поиск пропускает последний элемент"),
    task: l("indexOf sıralı massivdə x-in indeksini, yoxdursa -1 qaytarmalıdır.", "indexOf should return x's index in a sorted array, or -1."),
    buggy: "function indexOf(a, x) {\n  let lo = 0, hi = a.length - 1;\n  while (lo < hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (a[mid] === x) return mid;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}",
    tests: 'const a = [1, 3, 5, 7, 9];\ncheck("finds 1", () => indexOf(a, 1) === 0);\ncheck("finds 9 (last)", () => indexOf(a, 9) === 4);\ncheck("finds 7", () => indexOf(a, 7) === 3);\ncheck("missing 4 → -1", () => indexOf(a, 4) === -1);\ncheck("single element", () => indexOf([5], 5) === 0);',
    testCount: 5,
    hints: [l("lo === hi olanda neçə element yoxlanmamış qalır?", "When lo === hi, how many elements are still unchecked?")],
    explain: l("hi daxil olan sərhəddir. lo === hi olanda bir element qalır, amma while (lo < hi) dayanır. while (lo <= hi) olmalıdır.", "hi is inclusive. When lo === hi one element is left, but while (lo < hi) stops. It must be while (lo <= hi)."),
    solution: "function indexOf(a, x) {\n  let lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (a[mid] === x) return mid;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}",
  },
  {
    id: "js-integration-api",
    lang: "javascript",
    kind: "integration",
    level: "intermediate",
    title: l("API cavabının forması dəyişib", "The API response shape changed", "API yanıt biçimi değişti", "Изменился формат ответа API"),
    task: l("Server indi { data: { items: [...] } } qaytarır. titles(json) başlıqların siyahısını verməlidir.", "The server now returns { data: { items: [...] } }. titles(json) should return the list of titles."),
    buggy: 'function titles(json) {\n  const body = JSON.parse(json);\n  return body.items.map((i) => i.title);\n}',
    tests: 'const res = JSON.stringify({ data: { items: [{ title: "A" }, { title: "B" }] } });\ncheck("titles from data.items", () => JSON.stringify(titles(res)) === \'["A","B"]\');\ncheck("empty list", () => titles(JSON.stringify({ data: { items: [] } })).length === 0);\ncheck("missing data → []", () => titles("{}").length === 0);',
    testCount: 3,
    hints: [l("items indi hansı obyektin içindədir?", "Which object holds items now?"), l("Cavabda data olmaya da bilər — ?. və ?? istifadə edin.", "data may be missing — use ?. and ??.")],
    explain: l("İnteqrasiya xətaları iki sistem arasındakı razılaşma pozulanda yaranır. body.data?.items ?? [] həm yeni formatı oxuyur, həm də natamam cavabda çökmür.", "Integration bugs appear when the contract between two systems changes. body.data?.items ?? [] reads the new shape and survives incomplete responses."),
    solution: 'function titles(json) {\n  const body = JSON.parse(json);\n  return (body.data?.items ?? []).map((i) => i.title);\n}',
  },
  {
    id: "js-mutation-sort",
    lang: "javascript",
    kind: "logic",
    level: "advanced",
    title: l("Orijinalı korlayan sıralama", "A sort that ruins the original", "Orijinali bozan sıralama", "Сортировка портит оригинал"),
    task: l("sorted(a) sıralı yeni massiv qaytarmalı, a-ya isə toxunmamalıdır.", "sorted(a) should return a new sorted array and leave a untouched."),
    buggy: "function sorted(a) {\n  return a.sort();\n}",
    tests: 'const src = [10, 9, 1];\nconst out = sorted(src);\ncheck("numeric order [1, 9, 10]", () => JSON.stringify(out) === "[1,9,10]");\ncheck("original unchanged", () => JSON.stringify(src) === "[10,9,1]");',
    testCount: 2,
    hints: [l("sort massivi yerində dəyişir.", "sort changes the array in place."), l("Müqayisə funksiyası olmadan sort ədədləri mətn kimi sıralayır.", "Without a compare function, sort orders numbers as text.")],
    explain: l("İki xəta: sort orijinalı dəyişir və ədədləri mətn kimi müqayisə edir (\"10\" < \"9\"). [...a].sort((x, y) => x - y) və ya a.toSorted((x, y) => x - y).", "Two bugs: sort mutates the original and compares numbers as strings (\"10\" < \"9\"). Use [...a].sort((x, y) => x - y) or a.toSorted((x, y) => x - y)."),
    solution: "function sorted(a) {\n  return [...a].sort((x, y) => x - y);\n}",
  },
  {
    id: "js-runtime-recursion",
    lang: "javascript",
    kind: "runtime",
    level: "beginner",
    title: l("Dayanmayan rekursiya", "Recursion that never stops", "Durmayan özyineleme", "Бесконечная рекурсия"),
    task: l("factorial(n) n! qaytarmalıdır. factorial(0) = 1.", "factorial(n) should return n!. factorial(0) = 1."),
    buggy: "function factorial(n) {\n  return n * factorial(n - 1);\n}",
    tests: 'check("factorial(5) === 120", () => factorial(5) === 120);\ncheck("factorial(0) === 1", () => factorial(0) === 1);',
    testCount: 2,
    hints: [l("Rekursiya nə vaxt dayanmalıdır?", "When should the recursion stop?")],
    explain: l("Baza halı yoxdur, ona görə funksiya özünü sonsuz çağırır və stek dolur (RangeError: Maximum call stack size exceeded).", "There is no base case, so the function calls itself forever until the stack overflows (RangeError: Maximum call stack size exceeded)."),
    solution: "function factorial(n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}",
  },
  {
    id: "py-syntax-colon",
    lang: "python",
    kind: "syntax",
    level: "beginner",
    title: l("Unudulmuş iki nöqtə", "A forgotten colon", "Unutulan iki nokta", "Забытое двоеточие"),
    task: l("greet(name) \"Salam, <ad>!\" qaytarmalıdır.", "greet(name) should return \"Salam, <name>!\"."),
    buggy: 'def greet(name)\n    return f"Salam, {name}!"',
    tests: 'check("greet(\'Aysel\')", lambda: greet("Aysel") == "Salam, Aysel!")',
    testCount: 1,
    hints: [l("Python-da blok açan sətir nə ilə bitir?", "How does a block-opening line end in Python?")],
    explain: l("def, if, for, while sətirləri : ilə bitməlidir. Yoxdursa SyntaxError: expected ':'.", "def, if, for and while lines must end with :. Otherwise SyntaxError: expected ':'."),
    solution: 'def greet(name):\n    return f"Salam, {name}!"',
  },
  {
    id: "py-logic-leap",
    lang: "python",
    kind: "logic",
    level: "intermediate",
    title: l("Uzun il qaydası", "The leap-year rule", "Artık yıl kuralı", "Правило високосного года"),
    task: l("is_leap(year) Qriqorian qaydasına uyğun olmalıdır: 4-ə bölünən, amma 100-ə bölünənlər yalnız 400-ə də bölünürsə.", "is_leap(year) must follow the Gregorian rule: divisible by 4, except centuries, which must also be divisible by 400."),
    buggy: "def is_leap(year):\n    return year % 4 == 0",
    tests: 'check("2024 is leap", lambda: is_leap(2024))\ncheck("2023 is not", lambda: not is_leap(2023))\ncheck("1900 is not", lambda: not is_leap(1900))\ncheck("2000 is leap", lambda: is_leap(2000))',
    testCount: 4,
    hints: [l("1900 4-ə bölünür, amma uzun il deyil.", "1900 is divisible by 4 but is not a leap year.")],
    explain: l("Tam qayda: (year % 4 == 0 and year % 100 != 0) or year % 400 == 0. Testlər kənar halları (1900, 2000) tutur.", "The full rule: (year % 4 == 0 and year % 100 != 0) or year % 400 == 0. The tests cover the edge cases (1900, 2000)."),
    solution: "def is_leap(year):\n    return (year % 4 == 0 and year % 100 != 0) or year % 400 == 0",
  },
  {
    id: "py-runtime-key",
    lang: "python",
    kind: "runtime",
    level: "beginner",
    title: l("Olmayan açar", "A missing key", "Olmayan anahtar", "Отсутствующий ключ"),
    task: l("stock(item) anbardakı sayı, olmayan mal üçün 0 qaytarmalıdır.", "stock(item) should return the stock count, or 0 for unknown items."),
    buggy: 'STOCK = {"alma": 12, "armud": 0}\n\ndef stock(item):\n    return STOCK[item]',
    tests: 'check("alma → 12", lambda: stock("alma") == 12)\ncheck("gilas → 0", lambda: stock("gilas") == 0)',
    testCount: 2,
    hints: [l("Lüğətdə olmayan açar KeyError verir.", "A key that is not in the dict raises KeyError."), l("dict.get-in ikinci arqumenti var.", "dict.get takes a second argument.")],
    explain: l("STOCK[item] olmayan açarda KeyError atır. STOCK.get(item, 0) standart dəyər qaytarır.", "STOCK[item] raises KeyError for unknown keys. STOCK.get(item, 0) returns a default instead."),
    solution: 'STOCK = {"alma": 12, "armud": 0}\n\ndef stock(item):\n    return STOCK.get(item, 0)',
  },
  {
    id: "py-type-concat",
    lang: "python",
    kind: "type",
    level: "beginner",
    title: l("Mətnə ədəd yapışdırmaq", "Gluing a number to text", "Metne sayı eklemek", "Склейка текста и числа"),
    task: l("receipt(total) \"Cəmi: 25 AZN\" kimi mətn qaytarmalıdır.", "receipt(total) should return text like \"Cəmi: 25 AZN\"."),
    buggy: 'def receipt(total):\n    return "Cəmi: " + total + " AZN"',
    tests: 'check("receipt(25)", lambda: receipt(25) == "Cəmi: 25 AZN")\ncheck("receipt(7.5)", lambda: receipt(7.5) == "Cəmi: 7.5 AZN")',
    testCount: 2,
    hints: [l("Python str ilə int-i avtomatik birləşdirmir.", "Python does not join str and int automatically.")],
    explain: l("TypeError: can only concatenate str (not \"int\") to str. f-sətir istifadə edin: f\"Cəmi: {total} AZN\".", "TypeError: can only concatenate str (not \"int\") to str. Use an f-string: f\"Cəmi: {total} AZN\"."),
    solution: 'def receipt(total):\n    return f"Cəmi: {total} AZN"',
  },
  {
    id: "py-algo-bubble",
    lang: "python",
    kind: "algorithm",
    level: "intermediate",
    title: l("Yarımçıq qabarcıq sıralaması", "A half-finished bubble sort", "Yarım kalmış kabarcık sıralaması", "Недоделанная сортировка пузырьком"),
    task: l("bubble(a) siyahını artan sıra ilə qaytarmalıdır.", "bubble(a) should return the list in ascending order."),
    buggy: "def bubble(a):\n    a = list(a)\n    n = len(a)\n    for i in range(n):\n        for j in range(n - 2 - i):\n            if a[j] > a[j + 1]:\n                a[j], a[j + 1] = a[j + 1], a[j]\n    return a",
    tests: 'check("[3, 1, 2]", lambda: bubble([3, 1, 2]) == [1, 2, 3])\ncheck("[5, 4, 3, 2, 1]", lambda: bubble([5, 4, 3, 2, 1]) == [1, 2, 3, 4, 5])\ncheck("[2, 1]", lambda: bubble([2, 1]) == [1, 2])',
    testCount: 3,
    hints: [l("İç dövr hansı indeksə qədər getməlidir ki, a[j + 1] son elementə çatsın?", "How far must the inner loop go so that a[j + 1] can reach the last element?")],
    explain: l("range(n - 2 - i) son cütü heç vaxt müqayisə etmir. Düzgünü range(n - 1 - i).", "range(n - 2 - i) never compares the last pair. It should be range(n - 1 - i)."),
    solution: "def bubble(a):\n    a = list(a)\n    n = len(a)\n    for i in range(n):\n        for j in range(n - 1 - i):\n            if a[j] > a[j + 1]:\n                a[j], a[j + 1] = a[j + 1], a[j]\n    return a",
  },
  {
    id: "py-integration-csv",
    lang: "python",
    kind: "integration",
    level: "advanced",
    title: l("Başlıq sətri olan CSV", "A CSV with a header row", "Başlık satırı olan CSV", "CSV со строкой заголовка"),
    task: l("Mühasibat sistemi CSV göndərir. total_price(csv_text) price sütununu toplamalıdır.", "The accounting system sends a CSV. total_price(csv_text) should add up the price column."),
    buggy: 'def total_price(csv_text):\n    total = 0\n    for line in csv_text.strip().splitlines():\n        name, price = line.split(",")\n        total += float(price)\n    return total',
    tests: 'data = "name,price\\nalma,1.5\\narmud,2.0\\n"\ncheck("sum = 3.5", lambda: total_price(data) == 3.5)\ncheck("only header → 0", lambda: total_price("name,price\\n") == 0)',
    testCount: 2,
    hints: [l("Birinci sətir nədir?", "What is the first line?"), l("csv modulu və ya [1:] kəsiyi.", "The csv module, or a [1:] slice.")],
    explain: l("Birinci sətir başlıqdır və float(\"price\") ValueError verir. Başlığı atlayın; real layihədə csv.DictReader istifadə edin.", "The first line is the header and float(\"price\") raises ValueError. Skip the header; in real projects use csv.DictReader."),
    solution: 'def total_price(csv_text):\n    total = 0\n    for line in csv_text.strip().splitlines()[1:]:\n        name, price = line.split(",")\n        total += float(price)\n    return total',
  },
  {
    id: "sql-join-key",
    lang: "sql",
    kind: "query",
    level: "intermediate",
    title: l("Səhv birləşmə sütunu", "The wrong join column", "Yanlış birleştirme sütunu", "Неверный столбец соединения"),
    task: l("Hər sifariş üçün məhsulu və alıcının adını göstərin, sifariş nömrəsinə görə sıralı.", "Show each order's product and buyer name, ordered by order id."),
    buggy: "SELECT o.product, u.name\nFROM orders o\nJOIN users u ON u.id = o.id\nORDER BY o.id;",
    tests: "product  | name\nNotebook | Aysel\nPen      | Aysel\nBackpack | Murad\nNotebook | Leyla",
    testCount: 1,
    hints: [l("Sifarişi istifadəçiyə hansı sütun bağlayır?", "Which column links an order to its user?")],
    explain: l("u.id = o.id sifariş nömrəsini istifadəçi nömrəsi ilə müqayisə edir — tamam başqa şeydir. Xarici açar o.user_id-dir.", "u.id = o.id compares the order number with the user number — unrelated things. The foreign key is o.user_id."),
    solution: "SELECT o.product, u.name\nFROM orders o\nJOIN users u ON u.id = o.user_id\nORDER BY o.id;",
  },
  {
    id: "sql-null",
    lang: "sql",
    kind: "query",
    level: "beginner",
    title: l("NULL ilə bərabərlik", "Equality with NULL", "NULL ile eşitlik", "Сравнение с NULL"),
    task: l("Yaşı bilinməyən istifadəçilərin adını göstərin.", "Show the names of users whose age is unknown."),
    buggy: "SELECT name FROM users WHERE age = NULL;",
    tests: "name\nElvin",
    testCount: 1,
    hints: [l("NULL \"naməlum\" deməkdir — heç nə ona bərabər deyil.", "NULL means \"unknown\" — nothing equals it.")],
    explain: l("age = NULL həmişə NULL (yalan deyil, naməlum) verir, ona görə heç bir sətir qayıtmır. IS NULL istifadə edin.", "age = NULL always yields NULL (unknown), so no rows come back. Use IS NULL."),
    solution: "SELECT name FROM users WHERE age IS NULL;",
  },
  {
    id: "sql-group",
    lang: "sql",
    kind: "query",
    level: "advanced",
    title: l("Qruplaşdırmadan sonra süzmə", "Filtering after grouping", "Gruplamadan sonra filtreleme", "Фильтр после группировки"),
    task: l("Birdən çox sifarişi olan istifadəçilərin adını və sifariş sayını göstərin.", "Show the name and order count of users with more than one order."),
    buggy: "SELECT u.name, COUNT(*) AS n\nFROM users u\nJOIN orders o ON o.user_id = u.id\nWHERE COUNT(*) > 1\nGROUP BY u.id;",
    tests: "name  | n\nAysel | 2",
    testCount: 1,
    hints: [l("WHERE qruplaşdırmadan əvvəl işləyir.", "WHERE runs before grouping."), l("Qruplara şərt üçün başqa açar söz var.", "There is another keyword for conditions on groups.")],
    explain: l("Aqreqat funksiyalar (COUNT) WHERE-də istifadə oluna bilməz, çünki qruplar hələ yoxdur. HAVING COUNT(*) > 1 GROUP BY-dan sonra yazılır.", "Aggregates like COUNT cannot appear in WHERE because the groups do not exist yet. HAVING COUNT(*) > 1 goes after GROUP BY."),
    solution: "SELECT u.name, COUNT(*) AS n\nFROM users u\nJOIN orders o ON o.user_id = u.id\nGROUP BY u.id\nHAVING COUNT(*) > 1;",
  },
];
