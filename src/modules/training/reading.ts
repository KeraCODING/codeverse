import type { CodeLang, L } from "../../content/types";
import { l } from "../../content/l";

export type Level = "beginner" | "intermediate" | "advanced" | "professional";

export type ReadingQuestion =
  | { kind: "choice"; prompt: L; options: (string | L)[]; answer: number; explain: L }
  | { kind: "output"; prompt: L; answer: string; explain: L }
  | { kind: "order"; prompt: L; items: string[]; answer: number[]; explain: L };

export interface ReadingExercise {
  id: string;
  lang: CodeLang;
  level: Level;
  title: L;
  code: string;
  questions: ReadingQuestion[];
  /** When set, tests run the code and require exactly this output (JS/TS/Python/SQL only). */
  verified?: string;
}

const Q = {
  does: l("Bu kod nə edir?", "What does this code do?", "Bu kod ne yapar?", "Что делает этот код?"),
  output: l("Kod nə çap edəcək? (dəqiq yazın)", "What will the code print? (type it exactly)", "Kod ne yazdıracak? (aynen yazın)", "Что напечатает код? (точно)"),
  vars: l("Hansı dəyişənlər dəyişir?", "Which variables change?", "Hangi değişkenler değişir?", "Какие переменные меняются?"),
  order: l("Funksiyalar hansı ardıcıllıqla işləyir? Düzgün sıra ilə seçin.", "In what order do the functions run? Click them in order.", "Fonksiyonlar hangi sırayla çalışır? Sırayla seçin.", "В каком порядке выполняются функции? Выберите по порядку."),
  time: l("Zaman mürəkkəbliyi nədir?", "What is the time complexity?", "Zaman karmaşıklığı nedir?", "Какова временная сложность?"),
  space: l("Əlavə yaddaş mürəkkəbliyi nədir?", "What is the extra space complexity?", "Ek bellek karmaşıklığı nedir?", "Какова сложность по дополнительной памяти?"),
  bug: l("Kodda məntiqi xəta varmı?", "Is there a logical error?", "Kodda mantık hatası var mı?", "Есть ли логическая ошибка?"),
  ifChange: l("Dəyər dəyişsə nə olar?", "What happens if a value changes?", "Bir değer değişirse ne olur?", "Что будет, если изменить значение?"),
};

export const READING: ReadingExercise[] = [
  // ------------------------------------------------------------------ beginner
  {
    id: "js-swap",
    lang: "javascript",
    level: "beginner",
    title: l("Köməkçi dəyişənsiz yerdəyişmə", "Swap without a temp variable", "Geçici değişkensiz takas", "Обмен без временной переменной"),
    code: "let a = 3, b = 5;\na = a + b;\nb = a - b;\na = a - b;\nconsole.log(a, b);",
    verified: "5 3",
    questions: [
      { kind: "output", prompt: Q.output, answer: "5 3", explain: l("a=8, sonra b=8-5=3, sonra a=8-3=5.", "a=8, then b=8-5=3, then a=8-3=5.") },
      { kind: "choice", prompt: Q.does, options: [l("a və b-ni toplayır", "Adds a and b"), l("a və b-nin yerini dəyişir", "Swaps a and b"), l("Hər ikisini sıfırlayır", "Resets both to zero")], answer: 1, explain: l("Cəm və fərqdən istifadə edərək iki dəyişənin yerini dəyişir. Müasir JS-də daha aydın yol: [a, b] = [b, a].", "It swaps the two values using their sum and differences. The clearer modern way: [a, b] = [b, a].") },
    ],
  },
  {
    id: "py-even-sum",
    lang: "python",
    level: "beginner",
    title: l("Cüt ədədlərin cəmi", "Sum of even numbers", "Çift sayıların toplamı", "Сумма чётных чисел"),
    code: "total = 0\nfor i in range(1, 5):\n    if i % 2 == 0:\n        total += i\nprint(total)",
    verified: "6",
    questions: [
      { kind: "output", prompt: Q.output, answer: "6", explain: l("range(1, 5) = 1, 2, 3, 4. Cütlər 2 və 4: 2 + 4 = 6. 5 daxil deyil.", "range(1, 5) is 1, 2, 3, 4. The evens are 2 and 4: 2 + 4 = 6. 5 is not included.") },
      { kind: "choice", prompt: Q.vars, options: ["total", "i, total", "i"], answer: 1, explain: l("i hər addımda yeni dəyər alır, total isə cüt ədədlərdə artır.", "i takes a new value on every pass, and total grows on even numbers.") },
      { kind: "choice", prompt: l("range(1, 5) əvəzinə range(1, 7) yazsaq nəticə nə olar?", "What if range(1, 5) becomes range(1, 7)?"), options: ["6", "12", "21"], answer: 1, explain: l("2 + 4 + 6 = 12.", "2 + 4 + 6 = 12.") },
    ],
  },
  {
    id: "js-palindrome",
    lang: "javascript",
    level: "beginner",
    title: l("Sözü tərsinə yoxlamaq", "Checking a word backwards", "Kelimeyi tersten kontrol", "Проверка слова наоборот"),
    code: 'const s = "level";\nconst r = s.split("").reverse().join("");\nconsole.log(r, s === r);',
    verified: "level true",
    questions: [
      { kind: "choice", prompt: Q.does, options: [l("Sözün uzunluğunu sayır", "Counts the letters"), l("Sözün palindrom olub-olmadığını yoxlayır", "Checks whether the word is a palindrome"), l("Hərfləri sıralayır", "Sorts the letters")], answer: 1, explain: l("Sözü hərflərə bölür, tərsinə çevirir, yenidən birləşdirir və əvvəlki ilə müqayisə edir.", "It splits the word into letters, reverses them, joins them back and compares with the original.") },
      { kind: "output", prompt: Q.output, answer: "level true", explain: l("\"level\" tərsinə də \"level\"-dir.", "\"level\" reads the same backwards.") },
    ],
  },
  {
    id: "py-list-end",
    lang: "python",
    level: "beginner",
    title: l("Siyahının sonu", "The end of a list", "Listenin sonu", "Конец списка"),
    code: "nums = [4, 8, 15]\nnums.append(16)\nprint(nums[-1], len(nums))",
    verified: "16 4",
    questions: [
      { kind: "output", prompt: Q.output, answer: "16 4", explain: l("append sona əlavə edir; [-1] sonuncu elementdir; uzunluq 4 olur.", "append adds at the end; [-1] is the last element; the length becomes 4.") },
      { kind: "choice", prompt: l("nums[4] yazsaq nə olar?", "What does nums[4] give?"), options: ["16", "None", "IndexError"], answer: 2, explain: l("İndekslər 0–3-dür; 4 mövcud deyil, IndexError baş verir.", "Indexes are 0–3; index 4 does not exist, so IndexError.") },
    ],
  },
  {
    id: "c-int-div",
    lang: "c",
    level: "beginner",
    title: l("Tam ədəd bölməsi", "Integer division", "Tam sayı bölmesi", "Целочисленное деление"),
    code: '#include <stdio.h>\n\nint main(void) {\n    int a = 7, b = 2;\n    printf("%d %d %.1f\\n", a / b, a % b, (double)a / b);\n    return 0;\n}',
    questions: [
      { kind: "choice", prompt: Q.output, options: ["3.5 1 3.5", "3 1 3.5", "3 1 3.0"], answer: 1, explain: l("İki int bölünəndə kəsr hissə atılır (7/2 = 3). % qalıqdır (1). (double) çevirmə kəsr bölməni məcbur edir: 3.5.", "Dividing two ints drops the fraction (7/2 = 3). % is the remainder (1). Casting to double forces real division: 3.5.") },
    ],
  },
  {
    id: "sql-top-city",
    lang: "sql",
    level: "beginner",
    title: l("Ən çox istifadəçisi olan şəhər", "The city with the most users", "En çok kullanıcısı olan şehir", "Город с наибольшим числом пользователей"),
    code: "SELECT city, COUNT(*) AS n\nFROM users\nGROUP BY city\nORDER BY n DESC, city\nLIMIT 1;",
    verified: "city | n\nBaku | 2",
    questions: [
      { kind: "choice", prompt: Q.does, options: [l("Bütün şəhərləri siyahılayır", "Lists every city"), l("Ən çox istifadəçisi olan şəhəri tapır", "Finds the city with the most users"), l("İstifadəçiləri silir", "Deletes users")], answer: 1, explain: l("Şəhərə görə qruplaşdırır, sayır, ən böyük say birinci gəlir və yalnız 1 sətir qalır.", "Groups by city, counts, puts the biggest count first and keeps 1 row.") },
      { kind: "choice", prompt: l("LIMIT 1 silinsə neçə sətir qayıdar? (users: Baku×2, Ganja, Shaki)", "Without LIMIT 1, how many rows come back? (users: Baku×2, Ganja, Shaki)"), options: ["1", "3", "4"], answer: 1, explain: l("Üç fərqli şəhər — üç qrup.", "Three distinct cities — three groups.") },
    ],
  },
  // ------------------------------------------------------------------ intermediate
  {
    id: "js-closure",
    lang: "javascript",
    level: "intermediate",
    title: l("Qapanma (closure) sayğacı", "A closure counter", "Kapanış (closure) sayacı", "Счётчик на замыкании"),
    code: "function makeCounter() {\n  let c = 0;\n  return () => ++c;\n}\nconst a = makeCounter();\nconst b = makeCounter();\na();\na();\nconsole.log(a(), b());",
    verified: "3 1",
    questions: [
      { kind: "output", prompt: Q.output, answer: "3 1", explain: l("Hər makeCounter() çağırışı öz c dəyişənini yaradır. a üç dəfə, b bir dəfə çağırılıb.", "Each makeCounter() call creates its own c. a was called three times, b once.") },
      { kind: "choice", prompt: l("Niyə b() 1 qaytarır?", "Why does b() return 1?"), options: [l("c qlobal dəyişəndir", "c is global"), l("b-nin öz ayrıca c-si var", "b has its own separate c"), l("++c sıfırlanır", "++c resets")], answer: 1, explain: l("Qaytarılan funksiya yarandığı mühiti \"xatırlayır\" — buna closure deyilir.", "The returned function \"remembers\" the scope it was created in — that is a closure.") },
    ],
  },
  {
    id: "py-mutable-default",
    lang: "python",
    level: "intermediate",
    title: l("Dəyişkən standart arqument", "A mutable default argument", "Değiştirilebilir varsayılan argüman", "Изменяемый аргумент по умолчанию"),
    code: "def add(x, items=[]):\n    items.append(x)\n    return items\n\nprint(add(1))\nprint(add(2))",
    verified: "[1]\n[1, 2]",
    questions: [
      { kind: "output", prompt: Q.output, answer: "[1]\n[1, 2]", explain: l("Standart [] funksiya elan olunanda bir dəfə yaranır və bütün çağırışlar onu paylaşır.", "The default [] is created once, when the function is defined, and every call shares it.") },
      { kind: "choice", prompt: Q.bug, options: [l("Yoxdur", "No"), l("Bəli: items=None yazıb funksiyanın içində yeni siyahı yaratmaq lazımdır", "Yes: use items=None and create a new list inside"), l("Bəli: append əvəzinə + yazılmalıdır", "Yes: + should replace append")], answer: 1, explain: l("Düzgün şablon: def add(x, items=None): items = [] if items is None else items.", "The correct pattern: def add(x, items=None): items = [] if items is None else items.") },
    ],
  },
  {
    id: "js-call-order",
    lang: "javascript",
    level: "intermediate",
    title: l("Arqumentlər nə vaxt hesablanır?", "When are arguments evaluated?", "Argümanlar ne zaman hesaplanır?", "Когда вычисляются аргументы?"),
    code: 'function a() { console.log("a"); return 1; }\nfunction b() { console.log("b"); return 2; }\nfunction c(x, y) { console.log("c"); return x + y; }\nconsole.log(c(a(), b()));',
    verified: "a\nb\nc\n3",
    questions: [
      { kind: "order", prompt: Q.order, items: ["c", "a", "console.log", "b"], answer: [1, 3, 0, 2], explain: l("Funksiya çağırılmazdan əvvəl arqumentləri soldan sağa hesablanır: a, b, sonra c, sonda console.log nəticəni çap edir.", "Arguments are evaluated left to right before the call: a, b, then c, and finally console.log prints the result.") },
      { kind: "output", prompt: Q.output, answer: "a\nb\nc\n3", explain: l("Hər funksiya öz adını çap edir, sonra cəm 3 çıxır.", "Each function prints its name, then the sum 3 is printed.") },
    ],
  },
  {
    id: "py-word-count",
    lang: "python",
    level: "intermediate",
    title: l("Ən çox işlənən söz", "The most frequent word", "En sık kullanılan kelime", "Самое частое слово"),
    code: 'counts = {}\nfor w in "to be or not to be".split():\n    counts[w] = counts.get(w, 0) + 1\nbest = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[0]\nprint(best)',
    verified: "('be', 2)",
    questions: [
      { kind: "output", prompt: Q.output, answer: "('be', 2)", explain: l("\"to\" və \"be\" ikisi də 2 dəfədir; bərabərlikdə əlifba sırası işləyir — \"be\" birincidir.", "\"to\" and \"be\" both appear twice; ties are broken alphabetically, so \"be\" wins.") },
      { kind: "choice", prompt: Q.time, options: ["O(n)", "O(n log n)", "O(n²)"], answer: 1, explain: l("Saymaq O(n), amma sorted O(k log k) — k fərqli söz sayıdır. Ən pis halda O(n log n). max() istifadə etsək O(n) olardı.", "Counting is O(n), but sorted is O(k log k) for k distinct words — O(n log n) in the worst case. Using max() would make it O(n).") },
    ],
  },
  {
    id: "java-equals",
    lang: "java",
    level: "intermediate",
    title: l("== və equals", "== versus equals", "== ve equals", "== и equals"),
    code: 'String a = new String("hi");\nString b = "hi";\nSystem.out.println(a == b);\nSystem.out.println(a.equals(b));',
    questions: [
      { kind: "choice", prompt: Q.output, options: ["true / true", "false / true", "false / false"], answer: 1, explain: l("== obyektlərin eyni olub-olmadığını (istinad), equals isə məzmunu müqayisə edir. new String yeni obyekt yaradır.", "== compares references (same object?), equals compares contents. new String creates a separate object.") },
    ],
  },
  {
    id: "js-event-loop",
    lang: "javascript",
    level: "intermediate",
    title: l("Hadisə dövrü (event loop)", "The event loop", "Olay döngüsü", "Цикл событий"),
    code: "console.log(1);\nsetTimeout(() => console.log(2), 0);\nPromise.resolve().then(() => console.log(3));\nconsole.log(4);",
    questions: [
      { kind: "output", prompt: Q.output, answer: "1\n4\n3\n2", explain: l("Əvvəl sinxron kod (1, 4). Sonra mikrotapşırıqlar — Promise (3). Ən sonda makrotapşırıq — setTimeout (2), 0 ms olsa belə.", "First the synchronous code (1, 4). Then microtasks — the promise (3). Last the macrotask — setTimeout (2), even with 0 ms.") },
    ],
  },
  // ------------------------------------------------------------------ advanced
  {
    id: "py-double-recursion",
    lang: "python",
    level: "advanced",
    title: l("İkiqat rekursiya", "Double recursion", "Çift özyineleme", "Двойная рекурсия"),
    code: "calls = 0\ndef f(n):\n    global calls\n    calls += 1\n    if n <= 1:\n        return 1\n    return f(n - 1) + f(n - 1)\n\nprint(f(4), calls)",
    verified: "8 15",
    questions: [
      { kind: "output", prompt: Q.output, answer: "8 15", explain: l("Hər səviyyədə çağırışlar ikiqat artır: 1 + 2 + 4 + 8 = 15 çağırış; nəticə 2³ = 8.", "Calls double at each level: 1 + 2 + 4 + 8 = 15 calls; the result is 2³ = 8.") },
      { kind: "choice", prompt: Q.time, options: ["O(n)", "O(n²)", "O(2ⁿ)"], answer: 2, explain: l("Hər çağırış iki çağırış yaradır. f(n-1)-i bir dəfə hesablayıb 2-yə vurmaq O(n) edərdi.", "Each call spawns two. Computing f(n-1) once and doubling it would make it O(n).") },
      { kind: "choice", prompt: Q.space, options: ["O(1)", "O(n)", "O(2ⁿ)"], answer: 1, explain: l("Eyni anda stekdə ən çox n çağırış olur (dərinlik).", "At most n calls are on the stack at once (the depth).") },
    ],
  },
  {
    id: "js-binsearch-bug",
    lang: "javascript",
    level: "advanced",
    title: l("İkili axtarışda gizli xəta", "A hidden binary search bug", "İkili aramada gizli hata", "Скрытая ошибка бинарного поиска"),
    code: "function find(a, x) {\n  let lo = 0, hi = a.length - 1;\n  while (lo < hi) {\n    const mid = (lo + hi) >> 1;\n    if (a[mid] === x) return mid;\n    if (a[mid] < x) lo = mid + 1; else hi = mid - 1;\n  }\n  return -1;\n}\nconsole.log(find([1, 3, 5, 7], 7), find([1, 3, 5, 7], 3));",
    verified: "-1 1",
    questions: [
      { kind: "output", prompt: Q.output, answer: "-1 1", explain: l("7 axtaranda lo = hi = 3 olur, amma while (lo < hi) dayanır və a[3] heç yoxlanmır.", "Searching for 7, lo and hi both become 3, but while (lo < hi) stops and a[3] is never checked.") },
      { kind: "choice", prompt: l("Düzəliş hansıdır?", "Which fix is right?"), options: ["while (lo <= hi)", "hi = a.length", "mid = lo + hi"], answer: 0, explain: l("hi daxil olan sərhəddir, ona görə lo === hi olanda da bir element qalır.", "hi is an inclusive bound, so when lo === hi one element is still left to check.") },
    ],
  },
  {
    id: "py-generator",
    lang: "python",
    level: "advanced",
    title: l("Tənbəl generator", "A lazy generator", "Tembel üreteç", "Ленивый генератор"),
    code: 'def gen():\n    for i in range(3):\n        print("give", i)\n        yield i * i\n\ng = gen()\nprint(next(g))\nprint(sum(g))',
    verified: "give 0\n0\ngive 1\ngive 2\n5",
    questions: [
      { kind: "output", prompt: Q.output, answer: "give 0\n0\ngive 1\ngive 2\n5", explain: l("Generator yalnız dəyər istənəndə işləyir. next ilk dəyəri (0) verir; sum qalanları (1 + 4 = 5) götürür.", "A generator runs only when a value is requested. next takes the first value (0); sum consumes the rest (1 + 4 = 5).") },
    ],
  },
  {
    id: "go-slice-share",
    lang: "go",
    level: "advanced",
    title: l("Paylaşılan massiv (slice)", "A shared backing array", "Paylaşılan dizi", "Общий массив под срезом"),
    code: 'a := []int{1, 2, 3}\nb := a[:2]\nb = append(b, 99)\nfmt.Println(a, b)',
    questions: [
      { kind: "choice", prompt: Q.output, options: ["[1 2 3] [1 2 99]", "[1 2 99] [1 2 99]", "[1 2 3] [1 2]"], answer: 1, explain: l("b a ilə eyni massivi paylaşır və tutumu (cap=3) yetərlidir, ona görə append a[2]-ni üzərinə yazır.", "b shares a's backing array and has enough capacity (cap 3), so append overwrites a[2].") },
    ],
  },
  {
    id: "js-pairs",
    lang: "javascript",
    level: "advanced",
    title: l("Cəmi hədəf olan cüt", "A pair that sums to a target", "Toplamı hedef olan çift", "Пара с заданной суммой"),
    code: "function hasPair(a, target) {\n  for (let i = 0; i < a.length; i++)\n    for (let j = i + 1; j < a.length; j++)\n      if (a[i] + a[j] === target) return true;\n  return false;\n}\nconsole.log(hasPair([3, 8, 1, 5], 9), hasPair([3, 8, 1, 5], 2));",
    verified: "true false",
    questions: [
      { kind: "output", prompt: Q.output, answer: "true false", explain: l("8 + 1 = 9; cəmi 2 olan cüt yoxdur (1 + 1 icazəli deyil, çünki j > i).", "8 + 1 = 9; no pair sums to 2 (1 + 1 is not allowed because j > i).") },
      { kind: "choice", prompt: Q.time, options: ["O(n)", "O(n log n)", "O(n²)"], answer: 2, explain: l("İç-içə iki dövr.", "Two nested loops.") },
      { kind: "choice", prompt: l("Daha sürətli yol?", "A faster approach?"), options: [l("Set ilə görülənləri saxlamaq — O(n)", "Keep seen values in a Set — O(n)"), l("Üç dövr", "Three loops"), l("Rekursiya", "Recursion")], answer: 0, explain: l("Hər x üçün target - x-in əvvəllər görülüb-görülmədiyini Set-də O(1)-də yoxlayırıq.", "For each x, check in O(1) whether target - x was already seen in a Set.") },
    ],
  },
  {
    id: "sql-left-where",
    lang: "sql",
    level: "advanced",
    title: l("LEFT JOIN-u WHERE pozur", "WHERE breaks the LEFT JOIN", "WHERE, LEFT JOIN'i bozar", "WHERE ломает LEFT JOIN"),
    code: "SELECT u.name\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE o.amount > 10\nORDER BY u.name;",
    verified: "name\nAysel\nLeyla\nMurad",
    questions: [
      { kind: "choice", prompt: l("Neçə sətir qayıdır?", "How many rows come back?"), options: ["3", "4", "5"], answer: 0, explain: l("Elvin-in sifarişi yoxdur — o.amount NULL-dur, WHERE onu atır. Nəticə INNER JOIN kimi olur.", "Elvin has no orders — o.amount is NULL, so WHERE drops him. It behaves like an INNER JOIN.") },
      { kind: "choice", prompt: l("Elvin-i saxlamaq üçün?", "To keep Elvin?"), options: [l("Şərti ON-a köçürmək", "Move the condition into ON"), l("RIGHT JOIN", "RIGHT JOIN"), l("ORDER BY silmək", "Remove ORDER BY")], answer: 0, explain: l("ON ... AND o.amount > 10 — sol cədvəlin bütün sətirləri qalır.", "ON ... AND o.amount > 10 — every left-table row stays.") },
    ],
  },
  // ------------------------------------------------------------------ professional
  {
    id: "js-this",
    lang: "javascript",
    level: "professional",
    title: l("this itəndə", "When this gets lost", "this kaybolduğunda", "Когда теряется this"),
    code: 'const obj = {\n  title: "A",\n  get() { return this?.title; },\n};\nconst f = obj.get;\nconsole.log(obj.get(), f());',
    verified: "A undefined",
    questions: [
      { kind: "output", prompt: Q.output, answer: "A undefined", explain: l("this çağırış anında təyin olunur: obj.get() — this = obj; f() — obyekt yoxdur, this undefined (ciddi rejim) və ya qlobal obyektdir.", "this is decided at call time: obj.get() — this is obj; f() — no object, so this is undefined (strict) or the global object.") },
      { kind: "choice", prompt: l("f-nin obj ilə işləməsi üçün?", "How to make f work with obj?"), options: ["const f = obj.get.bind(obj)", "const f = new obj.get()", "const f = () => obj.get"], answer: 0, explain: l("bind this-i daimi olaraq obj-ə bağlayan yeni funksiya qaytarır.", "bind returns a new function with this permanently set to obj.") },
    ],
  },
  {
    id: "py-late-binding",
    lang: "python",
    level: "professional",
    title: l("Gec bağlanma (late binding)", "Late binding in lambdas", "Lambda'larda geç bağlama", "Позднее связывание в lambda"),
    code: "fs = [lambda: i for i in range(3)]\nprint([f() for f in fs])\ngs = [lambda i=i: i for i in range(3)]\nprint([g() for g in gs])",
    verified: "[2, 2, 2]\n[0, 1, 2]",
    questions: [
      { kind: "output", prompt: Q.output, answer: "[2, 2, 2]\n[0, 1, 2]", explain: l("Lambda i-ni çağırılanda oxuyur — o zaman i artıq 2-dir. i=i standart dəyəri yaranma anındakı dəyəri saxlayır.", "The lambda reads i when it is called — by then i is 2. The default i=i captures the value at creation time.") },
    ],
  },
  {
    id: "js-float",
    lang: "javascript",
    level: "professional",
    title: l("Kəsr ədədlərin dəqiqliyi", "Floating-point precision", "Kayan nokta hassasiyeti", "Точность чисел с плавающей точкой"),
    code: "const sum = 0.1 + 0.2;\nconsole.log(sum === 0.3, Math.abs(sum - 0.3) < Number.EPSILON, (10 + 20) / 100 === 0.3);",
    verified: "false true true",
    questions: [
      { kind: "output", prompt: Q.output, answer: "false true true", explain: l("0.1 və 0.2 ikilik sistemdə dəqiq yazılmır. Kəsrləri ya kiçik xəta həddi ilə müqayisə edin, ya da tam ədədlərlə (qəpiklərlə) hesablayın.", "0.1 and 0.2 have no exact binary form. Compare floats with a tolerance, or compute in whole units (cents).") },
    ],
  },
  {
    id: "rust-move",
    lang: "rust",
    level: "professional",
    title: l("Köçürülmüş dəyər", "A moved value", "Taşınmış değer", "Перемещённое значение"),
    code: 'let s = String::from("hi");\nlet t = s;\nprintln!("{} {}", s, t);',
    questions: [
      { kind: "choice", prompt: l("Nə baş verir?", "What happens?"), options: [l("hi hi çap olunur", "Prints hi hi"), l("Kompilyasiya xətası: s köçürülüb (borrow of moved value)", "Compile error: s was moved (borrow of moved value)"), l("İşləyəndə çökür", "Crashes at run time")], answer: 1, explain: l("String-in sahibliyi t-yə keçir və s artıq istifadə oluna bilməz. Həll: let t = s.clone(); və ya &s ilə borc vermək.", "Ownership of the String moves to t, so s can no longer be used. Fix: let t = s.clone(); or lend it with &s.") },
    ],
  },
  {
    id: "py-lru",
    lang: "python",
    level: "professional",
    title: l("Yaddaşlama (memoization)", "Memoization with lru_cache", "lru_cache ile önbellekleme", "Мемоизация с lru_cache"),
    code: "from functools import lru_cache\ncalls = 0\n\n@lru_cache(maxsize=None)\ndef fib(n):\n    global calls\n    calls += 1\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\n\nprint(fib(30), calls)",
    verified: "832040 31",
    questions: [
      { kind: "output", prompt: Q.output, answer: "832040 31", explain: l("Keşlə hər fib(k) (k = 0..30) yalnız bir dəfə hesablanır: 31 çağırış. Keşsiz 2.6 milyondan çox olardı.", "With the cache each fib(k) for k = 0..30 runs once: 31 calls. Without it there would be over 2.6 million.") },
      { kind: "choice", prompt: Q.time, options: ["O(2ⁿ)", "O(n)", "O(log n)"], answer: 1, explain: l("Hər alt məsələ bir dəfə.", "Each sub-problem once.") },
    ],
  },
  {
    id: "ts-structural",
    lang: "typescript",
    level: "professional",
    title: l("Struktur tipləşdirmə", "Structural typing", "Yapısal tipleme", "Структурная типизация"),
    code: "interface Point { x: number }\nconst raw = { x: 1, y: 2 };\nconst p: Point = raw;\nconsole.log(p.x);\n// console.log(p.y);  // ?",
    verified: "1",
    questions: [
      { kind: "choice", prompt: l("const p: Point = raw; sətri haqqında hansı doğrudur?", "Which is true about const p: Point = raw;?"), options: [l("Xətadır: y artıq xassədir", "Error: y is an excess property"), l("Qəbul olunur: raw-da Point-in tələb etdiyi x var", "Allowed: raw has the x that Point requires"), l("Yalnız any ilə işləyir", "Only works with any")], answer: 1, explain: l("TS tipləri adla yox, quruluşla müqayisə edir. Artıq xassə yoxlaması yalnız obyekt literalını birbaşa mənimsədəndə işləyir.", "TS compares types by shape, not by name. The excess-property check only applies when assigning an object literal directly.") },
      { kind: "choice", prompt: l("Şərhdəki p.y sətri açılsa?", "If the commented p.y line is enabled?"), options: [l("2 çap olunur, xəta yoxdur", "Prints 2, no error"), l("Tip xətası: Point-də y yoxdur (amma JS-də 2 olardı)", "Type error: y does not exist on Point (though JS would print 2)"), l("undefined", "undefined")], answer: 1, explain: l("Tip yoxlanması kompilyasiya zamanıdır; işləmə zamanı obyektdə y hələ də var.", "Type checks happen at compile time; at run time the object still has y.") },
    ],
  },
];
