import { l } from "../../content/l";
import { build, highlights, hops, terminal, typing, type Animation, type Diagram, type Frame } from "./engine";

const FN_CODE = `function greet(name) {
  const text = "Salam, " + name;
  return text + "!";
}

const message = greet("Aysel");
console.log(message);`;

const typingAnim: Animation = {
  id: "typing",
  kind: "typing",
  title: l("Yazı animasiyası: kod necə yaranır", "Typing animation: how code takes shape", "Yazma animasyonu: kod nasıl oluşur", "Анимация набора: как появляется код"),
  summary: l("Kod sətir-sətir yazılır, hər sətrin nə etdiyi izah olunur.", "Code is typed line by line, with an explanation for each line."),
  lang: "javascript",
  frames: typing(FN_CODE, "line", {
    0: l("function açar sözü yeni funksiya elan edir; name parametrdir.", "The function keyword declares a function; name is its parameter."),
    1: l("const dəyişməyən dəyişən yaradır; + mətnləri birləşdirir.", "const creates a variable that won't be reassigned; + joins strings."),
    2: l("return nəticəni çağırana qaytarır.", "return sends the result back to the caller."),
    3: l("Funksiyanın gövdəsi bağlanır.", "The function body closes."),
    5: l("Funksiya çağırılır və nəticə message-ə yazılır.", "The function is called and its result stored in message."),
    6: l("Nəticə konsola çap olunur.", "The result is printed to the console."),
  }),
};

const charTyping: Animation = {
  id: "typing-char",
  kind: "typing",
  title: l("Simvol-simvol yazı: bir sətirlik Python", "Character-by-character: one line of Python", "Karakter karakter: tek satır Python", "Посимвольно: одна строка Python"),
  summary: l("Kiçik kod parçası simvol-simvol görünür — dərsliklərdə və təqdimatlarda istifadə olunur.", "A short snippet appears one character at a time — handy for tutorials and talks."),
  lang: "python",
  frames: typing('print(sum(x * x for x in range(5)))', "char"),
};

const terminalAnim: Animation = {
  id: "terminal",
  kind: "terminal",
  title: l("Terminal animasiyası: yeni layihə", "Terminal animation: a new project", "Terminal animasyonu: yeni proje", "Анимация терминала: новый проект"),
  summary: l("Əmrlər yazılır və nəticələri canlı görünür: layihə yaratmaq, asılılıq quraşdırmaq, işə salmaq.", "Commands are typed and their output appears live: create a project, install dependencies, run it."),
  frames: terminal([
    { cmd: "npm create vite@latest my-app -- --template react", out: ["Scaffolding project in ./my-app...", "Done. Now run:", "  cd my-app", "  npm install"], note: l("Vite React şablonu ilə yeni layihə yaradır.", "Creates a new project from the Vite React template.") },
    { cmd: "cd my-app && npm install", out: ["added 213 packages in 9s"], note: l("package.json-dakı asılılıqları node_modules-a yükləyir.", "Installs the dependencies listed in package.json into node_modules.") },
    { cmd: "npm run dev", out: ["  VITE v5  ready in 312 ms", "  ➜  Local:   http://localhost:5173/"], note: l("İnkişaf serverini işə salır; kod dəyişəndə səhifə dərhal yenilənir.", "Starts the dev server; the page reloads instantly when code changes.") },
    { cmd: "git status", out: ["fatal: not a git repository"], err: true, note: l("Xəta: bu qovluq hələ Git repozitoriyası deyil — əvvəl git init lazımdır.", "Error: this folder is not a Git repository yet — run git init first.") },
  ]),
};

const flowDiagram: Diagram = {
  w: 620,
  h: 420,
  nodes: [
    { id: "start", label: "start", x: 310, y: 30, shape: "round", info: l("Proqram başlayır.", "The program starts.") },
    { id: "input", label: "n = 7", x: 310, y: 100, info: l("Giriş dəyəri.", "The input value.") },
    { id: "check", label: "n % 2 === 0 ?", x: 310, y: 180, shape: "diamond", info: l("Şərt: ədəd cütdür?", "Condition: is the number even?") },
    { id: "even", label: 'print("cüt")', x: 140, y: 270, info: l("Doğru budaq.", "The true branch.") },
    { id: "odd", label: 'print("tək")', x: 480, y: 270, info: l("Yalan budaq.", "The false branch.") },
    { id: "end", label: "end", x: 310, y: 370, shape: "round", info: l("Proqram bitir.", "The program ends.") },
  ],
  edges: [
    { from: "start", to: "input" },
    { from: "input", to: "check" },
    { from: "check", to: "even", label: "true" },
    { from: "check", to: "odd", label: "false" },
    { from: "even", to: "end" },
    { from: "odd", to: "end" },
  ],
};
const flowAnim: Animation = {
  id: "flow",
  kind: "flow",
  title: l("Axın animasiyası: if/else", "Flow animation: if/else", "Akış animasyonu: if/else", "Анимация потока: if/else"),
  summary: l("Oxlar proqramın hansı yolla getdiyini göstərir. Şərt doğru və ya yalan olduqda fərqli budaq işləyir.", "Arrows show the path the program takes. A different branch runs when the condition is true or false."),
  diagram: flowDiagram,
  frames: hops([
    { from: "start", to: "input", label: "→", note: l("Proqram başlayır və n = 7 alır.", "The program starts and gets n = 7.") },
    { from: "input", to: "check", label: "7", note: l("Şərt yoxlanır: 7 % 2 = 1, 0 deyil.", "The condition is checked: 7 % 2 = 1, not 0.") },
    { from: "check", to: "odd", label: "false", note: l("Şərt yalandır → \"tək\" budağı işləyir. Cüt budaq heç işə düşmür.", "The condition is false → the \"odd\" branch runs. The even branch never executes.") },
    { from: "odd", to: "end", label: "→", note: l("Hər iki budaq eyni yerdə birləşir və proqram bitir.", "Both branches meet again and the program ends.") },
  ]),
};

const highlightAnim: Animation = {
  id: "highlight",
  kind: "highlight",
  title: l("Sintaksis vurğusu: bir sətrin anatomiyası", "Syntax highlight: anatomy of a line", "Sözdizimi vurgusu: bir satırın anatomisi", "Подсветка синтаксиса: анатомия строки"),
  summary: l("Kodun vacib hissələri növbə ilə vurğulanır: açar sözlər, adlar, operatorlar, dəyərlər.", "Important parts of the code light up one by one: keywords, names, operators, values."),
  lang: "javascript",
  frames: highlights('const total = prices.filter((p) => p > 10).reduce((s, p) => s + p, 0);', [
    { find: "const", note: l("Açar söz: dəyişən elan edir.", "Keyword: declares a variable.") },
    { find: "total", note: l("Dəyişənin adı (identifikator).", "The variable's name (an identifier).") },
    { find: "=", note: l("Mənimsətmə operatoru: sağdakı nəticə sola yazılır.", "Assignment: the result on the right is stored on the left.") },
    { find: "prices", note: l("Mövcud massivə müraciət.", "A reference to an existing array.") },
    { find: ".filter", note: l("Metod: şərti ödəyən elementləri saxlayır.", "Method: keeps the elements that pass a test.") },
    { find: "(p) => p > 10", note: l("Ox funksiyası (callback): hər element üçün çağırılır.", "Arrow function (callback): called for each element.") },
    { find: ".reduce", note: l("Metod: massivi bir dəyərə yığır.", "Method: folds the array into one value.") },
    { find: "0", nth: 1, note: l("Başlanğıc dəyər: cəm 0-dan başlayır.", "The starting value: the sum begins at 0.") },
    { find: ";", note: l("İfadənin sonu.", "The end of the statement.") },
  ]),
};

// ------------------------------------------------------------------ function calls
const CALL_CODE = `function square(x) {
  return x * x;
}
function sumOfSquares(a, b) {
  return square(a) + square(b);
}
console.log(sumOfSquares(3, 4));`;
const callFrames: Frame[] = (() => {
  const f = (marks: number[], stack: Frame["stack"], note: Frame["note"]): Frame => ({ code: CALL_CODE, marks: marks.map((line) => ({ line, kind: "hi" as const })), stack, note });
  return [
    f([6], [{ fn: "main", args: "" }], l("Proqram 7-ci sətirdən başlayır: sumOfSquares(3, 4) çağırılır.", "Execution starts at line 7: sumOfSquares(3, 4) is called.")),
    f([3], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4" }], l("Yeni kadr (frame) stekə əlavə olunur: a = 3, b = 4.", "A new frame is pushed onto the stack: a = 3, b = 4.")),
    f([4], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4" }], l("square(a) çağırılmalıdır.", "square(a) must be called first.")),
    f([0, 1], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4" }, { fn: "square", args: "x = 3" }], l("square(3) — stekin zirvəsində yeni kadr.", "square(3) — a new frame on top of the stack.")),
    f([1], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4" }, { fn: "square", args: "x = 3", ret: "9" }], l("return 9 — kadr stekdən çıxır, nəticə çağırana qayıdır.", "return 9 — the frame is popped and the value goes back to the caller.")),
    f([0, 1], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4  (9 + …)" }, { fn: "square", args: "x = 4" }], l("İndi square(4).", "Now square(4).")),
    f([1], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4  (9 + …)" }, { fn: "square", args: "x = 4", ret: "16" }], l("return 16.", "return 16.")),
    f([4], [{ fn: "main", args: "" }, { fn: "sumOfSquares", args: "a = 3, b = 4", ret: "25" }], l("9 + 16 = 25 qaytarılır.", "9 + 16 = 25 is returned.")),
    f([6], [{ fn: "main", args: "", ret: "console.log(25)" }], l("Stekdə yalnız əsas proqram qaldı; 25 çap olunur.", "Only the main program is left on the stack; 25 is printed.")),
  ];
})();
const callsAnim: Animation = {
  id: "calls",
  kind: "calls",
  title: l("Funksiya çağırışları və çağırış steki", "Function calls and the call stack", "Fonksiyon çağrıları ve çağrı yığını", "Вызовы функций и стек вызовов"),
  summary: l("Parametrlər, qaytarılan dəyərlər və icra ardıcıllığı: hər çağırış stekə kadr qoyur, return onu götürür.", "Parameters, return values and execution order: every call pushes a frame, every return pops one."),
  lang: "javascript",
  frames: callFrames,
};

// ------------------------------------------------------------------ database
const dbDiagram: Diagram = {
  w: 760,
  h: 240,
  nodes: [
    { id: "app", label: "App (Node.js)", x: 80, y: 120, info: l("Tətbiq kodunuz: məsələn, Express route.", "Your application code, e.g. an Express route.") },
    { id: "orm", label: "ORM / driver", x: 250, y: 120, info: l("Sorğunu verilənlər bazasının protokoluna çevirir (pg, mysql2, Prisma).", "Turns your query into the database's wire protocol (pg, mysql2, Prisma).") },
    { id: "pool", label: "Connection pool", x: 420, y: 120, info: l("Açıq bağlantıları təkrar istifadə edir — hər sorğuya yeni bağlantı açmaq bahadır.", "Reuses open connections — opening a new one per query is expensive.") },
    { id: "db", label: "PostgreSQL", x: 610, y: 120, shape: "db", info: l("Sorğunu planlayır, indeksdən istifadə edir, nəticəni qaytarır.", "Plans the query, uses indexes and returns rows.") },
  ],
  edges: [
    { from: "app", to: "orm" },
    { from: "orm", to: "pool" },
    { from: "pool", to: "db" },
  ],
};
const dbAnim: Animation = {
  id: "database",
  kind: "database",
  title: l("Tətbiq verilənlər bazası ilə necə danışır", "How an app talks to a database", "Uygulama veritabanıyla nasıl konuşur", "Как приложение общается с БД"),
  summary: l("Sorğu tətbiqdən sürücüyə, bağlantı hovuzuna və bazaya gedir; nəticə eyni yolla qayıdır.", "A query travels from the app through the driver and the pool to the database; rows come back the same way."),
  diagram: dbDiagram,
  frames: hops([
    { from: "app", to: "orm", label: "users.find(id=7)", note: l("Tətbiq istifadəçini istəyir.", "The app asks for a user."), log: "app: findUser(7)" },
    { from: "orm", to: "pool", label: "SELECT … WHERE id = $1", note: l("Sürücü parametrli SQL hazırlayır — SQL injection-dan qoruyur.", "The driver prepares parameterised SQL — this prevents SQL injection."), log: "driver: prepared statement" },
    { from: "pool", to: "db", label: "conn #3", note: l("Hovuz boş bağlantı #3-ü verir.", "The pool hands out idle connection #3."), log: "pool: borrowed conn #3" },
    { from: "db", to: "pool", label: "1 row (2 ms)", back: true, note: l("Baza indeks ilə sətri tapır və qaytarır.", "The database finds the row via an index and returns it."), log: "db: index scan users_pkey" },
    { from: "pool", to: "orm", label: "conn #3 → idle", back: true, note: l("Bağlantı hovuza qaytarılır, bağlanmır.", "The connection goes back to the pool instead of closing."), log: "pool: released conn #3" },
    { from: "orm", to: "app", label: "{ id: 7, name: 'Leyla' }", back: true, note: l("Sətir JS obyektinə çevrilir.", "The row is mapped to a JS object."), log: "app: got user" },
  ]),
};

// ------------------------------------------------------------------ api
const apiDiagram: Diagram = {
  w: 780,
  h: 260,
  nodes: [
    { id: "client", label: "Browser", x: 70, y: 130, info: l("fetch('/api/orders') çağırır.", "Calls fetch('/api/orders').") },
    { id: "dns", label: "DNS", x: 210, y: 50, shape: "round", info: l("Domeni IP ünvana çevirir.", "Turns the domain into an IP address.") },
    { id: "lb", label: "Load balancer", x: 250, y: 190, info: l("Sorğunu sağlam serverlərdən birinə göndərir.", "Sends the request to a healthy server.") },
    { id: "api", label: "API server", x: 430, y: 130, info: l("Marşrutu tapır, autentifikasiyanı yoxlayır, biznes məntiqini işlədir.", "Matches the route, checks authentication, runs business logic.") },
    { id: "cache", label: "Redis", x: 600, y: 50, shape: "db", info: l("Tez-tez istənən məlumat üçün yaddaşda keş.", "An in-memory cache for frequently requested data.") },
    { id: "db", label: "Database", x: 640, y: 200, shape: "db", info: l("Davamlı saxlanma.", "Durable storage.") },
  ],
  edges: [
    { from: "client", to: "dns" },
    { from: "client", to: "lb" },
    { from: "lb", to: "api" },
    { from: "api", to: "cache" },
    { from: "api", to: "db" },
  ],
};
const apiAnim: Animation = {
  id: "api",
  kind: "api",
  title: l("API sorğusunun həyat dövrü", "The life of an API request", "Bir API isteğinin yaşam döngüsü", "Жизненный цикл API-запроса"),
  summary: l("DNS, TCP/TLS, yük balansı, server emalı, keş, baza və cavab — HTTP sorğusunun bütün yolu.", "DNS, TCP/TLS, load balancing, server processing, cache, database and the response — the whole journey of an HTTP request."),
  diagram: apiDiagram,
  frames: hops([
    { from: "client", to: "dns", label: "shop.az ?", note: l("Brauzer əvvəlcə domenin IP ünvanını soruşur.", "The browser first asks for the domain's IP address."), log: "DNS lookup 12 ms" },
    { from: "dns", to: "client", label: "93.184.216.34", back: true, note: l("DNS cavab verir (və nəticə keşlənir).", "DNS answers (and the result is cached)."), log: "TCP + TLS handshake 40 ms" },
    { from: "client", to: "lb", label: "GET /api/orders", note: l("TCP bağlantısı və TLS şifrələnməsindən sonra HTTP sorğusu gedir: metod, yol, başlıqlar (Authorization).", "After the TCP connection and TLS encryption, the HTTP request goes out: method, path, headers (Authorization)."), log: "→ GET /api/orders" },
    { from: "lb", to: "api", label: "server-2", note: l("Balanslaşdırıcı yükü serverlər arasında bölür.", "The load balancer spreads the load across servers."), log: "lb: routed to server-2" },
    { from: "api", to: "cache", label: "GET orders:42", note: l("Server əvvəlcə keşə baxır.", "The server checks the cache first."), log: "cache MISS" },
    { from: "cache", to: "api", label: "MISS", back: true, note: l("Keşdə yoxdur.", "Not in the cache.") },
    { from: "api", to: "db", label: "SELECT …", note: l("Bazadan oxunur.", "Read from the database."), log: "db query 8 ms" },
    { from: "db", to: "api", label: "3 rows", back: true, note: l("Nəticə gəlir və keşə yazılır (növbəti dəfə tez olsun).", "Rows come back and are written to the cache for next time."), log: "cache SET orders:42 (60 s)" },
    { from: "api", to: "lb", label: "200 OK · JSON", back: true, note: l("Cavab: status kodu, başlıqlar və JSON gövdə.", "The response: status code, headers and a JSON body."), log: "← 200 OK 1.2 KB" },
    { from: "lb", to: "client", label: "200 OK", back: true, note: l("Brauzer JSON-u oxuyur və səhifəni yeniləyir. Cəmi ~70 ms.", "The browser parses the JSON and updates the page. About 70 ms in total.") },
  ]),
};

// ------------------------------------------------------------------ git
const gitFrames: Frame[] = (() => {
  const commits: NonNullable<Frame["git"]>["commits"] = [];
  const heads: Record<string, string> = {};
  let head = "main";
  const out: Frame[] = [];
  const snap = (note: Frame["note"]) => out.push({ git: { commits: commits.map((c) => ({ ...c })), heads: { ...heads }, head }, note });
  const commit = (id: string, msg: string, note: Frame["note"]) => {
    commits.push({ id, branch: head, parents: heads[head] ? [heads[head]] : [], msg });
    heads[head] = id;
    snap(note);
  };
  commit("a1", "init", l("İlk commit: git init + git commit.", "The first commit: git init + git commit."));
  commit("b2", "add login page", l("main-də ikinci commit.", "A second commit on main."));
  heads.feature = heads.main;
  head = "feature";
  snap(l("git switch -c feature — yeni budaq eyni commit-ə işarə edir.", "git switch -c feature — a new branch pointing at the same commit."));
  commit("c3", "add cart", l("feature budağında iş: main dəyişmir.", "Work on the feature branch; main is untouched."));
  commit("d4", "cart tests", l("Daha bir commit.", "Another commit."));
  head = "main";
  snap(l("git switch main — HEAD main-ə qayıdır.", "git switch main — HEAD moves back to main."));
  commit("e5", "fix typo", l("Bu arada main-də də düzəliş olur — tarixçə ayrılır.", "Meanwhile main gets a fix too — history diverges."));
  commits.push({ id: "m6", branch: "main", parents: [heads.main, heads.feature], msg: "merge feature" });
  heads.main = "m6";
  snap(l("git merge feature — iki valideynli birləşmə commit-i yaranır.", "git merge feature — a merge commit with two parents is created."));
  return out;
})();
const gitAnim: Animation = {
  id: "git",
  kind: "git",
  title: l("Git budaqları: branch, commit, merge", "Git branches: branch, commit, merge", "Git dalları: branch, commit, merge", "Ветки Git: branch, commit, merge"),
  summary: l("Budaq yaratmaq, ayrı-ayrı commit-lər və birləşmə — tarixçə qrafı canlı böyüyür.", "Creating a branch, separate commits and a merge — the history graph grows live."),
  frames: gitFrames,
};

// ------------------------------------------------------------------ errors
const ERR_CODE = `def average(nums):
    total = 0
    for n in nums:
        total += n
    return total / len(nums)

scores = []
print(average(scores))`;
const errorAnim: Animation = {
  id: "error",
  kind: "error",
  title: l("Xəta aşkarlanması: ZeroDivisionError", "Error detection: ZeroDivisionError", "Hata tespiti: ZeroDivisionError", "Обнаружение ошибки: ZeroDivisionError"),
  summary: l("İcra izlənir, xətanın baş verdiyi sətir işarələnir və traceback oxunur.", "Execution is traced, the failing line is marked and the traceback is explained."),
  lang: "python",
  frames: [
    { code: ERR_CODE, marks: [{ line: 6, kind: "hi" }], note: l("scores boş siyahıdır.", "scores is an empty list.") },
    { code: ERR_CODE, marks: [{ line: 7, kind: "hi" }], note: l("average(scores) çağırılır.", "average(scores) is called.") },
    { code: ERR_CODE, marks: [{ line: 2, kind: "hi" }], note: l("Dövr heç işləmir — siyahı boşdur. total = 0 qalır.", "The loop never runs — the list is empty. total stays 0.") },
    { code: ERR_CODE, marks: [{ line: 4, kind: "err" }], errorText: 'Traceback (most recent call last):\n  File "main.py", line 8, in <module>\n  File "main.py", line 5, in average\nZeroDivisionError: division by zero', note: l("len(nums) = 0 → sıfıra bölmə! Traceback aşağıdan yuxarı oxunur: xəta 5-ci sətirdədir, 8-ci sətirdən çağırılıb.", "len(nums) is 0 → division by zero! Read the traceback bottom-up: the error is on line 5, called from line 8.") },
    { code: ERR_CODE.replace("    return total / len(nums)", "    if not nums:\n        return 0\n    return total / len(nums)"), marks: [{ line: 4, kind: "ok" }, { line: 5, kind: "ok" }], note: l("Düzəliş: boş siyahı üçün qoruyucu şərt (guard clause).", "The fix: a guard clause for the empty list.") },
  ],
};

const buildAnim: Animation = {
  id: "build",
  kind: "build",
  title: l("Build prosesi: koddan quraşdırıcıya", "The build: from code to installer", "Derleme süreci: koddan kurulum dosyasına", "Сборка: от кода к установщику"),
  summary: l("Asılılıqlar, yoxlama, kompilyasiya, paketləmə və imzalama — tətbiqin build mərhələləri.", "Dependencies, checks, compilation, bundling and packaging — the stages of an app build."),
  frames: build([
    { name: "Install", detail: "npm ci — 213 packages", note: l("Kilid faylından (package-lock.json) dəqiq versiyalar quraşdırılır.", "Exact versions are installed from the lock file (package-lock.json).") },
    { name: "Type check", detail: "tsc --noEmit — 0 errors", note: l("TypeScript tipləri yoxlayır — işləmədən əvvəl xətaları tutur.", "TypeScript checks the types — catching bugs before anything runs.") },
    { name: "Test", detail: "vitest — 300 passed", note: l("Avtomatik testlər işləyir; biri uğursuz olsa build dayanır.", "Automated tests run; if one fails, the build stops.") },
    { name: "Bundle", detail: "vite build — 42 chunks", note: l("Kod kiçildilir, hissələrə bölünür və tənbəl yüklənən chunk-lar yaranır.", "Code is minified, split, and lazy-loaded chunks are produced.") },
    { name: "Compile", detail: "cargo build --release", note: l("Rust masaüstü qabığı maşın koduna kompilyasiya olunur.", "The Rust desktop shell is compiled to machine code.") },
    { name: "Package", detail: "NSIS installer — 8.4 MB", note: l("Hər şey bir quraşdırıcı faylda paketlənir. Build uğurla bitdi!", "Everything is packed into one installer. Build succeeded!") },
  ]),
};

export const ANIMATIONS: Animation[] = [typingAnim, charTyping, terminalAnim, flowAnim, highlightAnim, callsAnim, dbAnim, apiAnim, gitAnim, errorAnim, buildAnim];
