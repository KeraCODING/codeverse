import type { L } from "../../content/types";
import { l } from "../../content/l";

export type Role = "developer" | "tester" | "lead" | "pm";
export type TaskType = "feature" | "bug" | "review" | "test" | "release" | "plan";

export type Challenge =
  | { kind: "choice"; prompt: L; code?: string; options: L[]; answer: number; explain: L }
  | { kind: "multi"; prompt: L; code?: string; options: L[]; answers: number[]; explain: L }
  | { kind: "order"; prompt: L; steps: L[]; explain: L };

export interface Task {
  id: string;
  title: L;
  type: TaskType;
  points: number;
  role: Role;
  desc: L;
  challenge: Challenge;
  dependsOn?: string[];
  /** Appears only when an event adds it. */
  unplanned?: boolean;
}

export interface GameEvent {
  sprint: number;
  day: number;
  text: L;
  effect: { addTask?: string; capacity?: number; scope?: string };
}

export interface Project {
  id: string;
  name: L;
  pitch: L;
  stack: string;
  tasks: Task[];
  events: GameEvent[];
}

export const ROLES: Record<Role, { icon: string; name: L; job: L }> = {
  developer: { icon: "👩‍💻", name: l("Proqramçı", "Developer"), job: l("Funksiyaları yazır və bugları düzəldir.", "Writes features and fixes bugs.") },
  tester: { icon: "🧪", name: l("Tester (QA)", "Tester (QA)"), job: l("Test ssenariləri qurur və keyfiyyəti qoruyur.", "Designs test cases and guards quality.") },
  lead: { icon: "🧭", name: l("Texniki lider", "Tech lead"), job: l("Kod baxışı edir, texniki qərarlar verir, buraxılışı idarə edir.", "Reviews code, makes technical decisions and runs releases.") },
  pm: { icon: "📋", name: l("Məhsul meneceri", "Product manager"), job: l("Prioritetləri və tələbləri müəyyən edir.", "Sets priorities and requirements.") },
};

const ch = {
  choice: (prompt: L, options: L[], answer: number, explain: L, code?: string): Challenge => ({ kind: "choice", prompt, options, answer, explain, code }),
  multi: (prompt: L, options: L[], answers: number[], explain: L, code?: string): Challenge => ({ kind: "multi", prompt, options, answers, explain, code }),
  order: (prompt: L, steps: L[], explain: L): Challenge => ({ kind: "order", prompt, steps, explain }),
};

const RELEASE_ORDER = ch.order(
  l("Buraxılış addımlarını düzgün sıraya düz.", "Put the release steps in the right order."),
  [
    l("Bütün testlər main budağında keçir", "All tests pass on the main branch"),
    l("Versiya nömrəsi və CHANGELOG yenilənir", "Bump the version and update the CHANGELOG"),
    l("Staging mühitinə yerləşdirilir və yoxlanılır", "Deploy to staging and verify"),
    l("Production-a mərhələli (canary) yerləşdirmə", "Staged (canary) production rollout"),
    l("Metriklər və xətalar izlənilir, lazım olsa geri qaytarılır", "Watch metrics and errors, roll back if needed"),
  ],
  l("Əvvəl keyfiyyət, sonra versiya, sonra təhlükəsiz mühitdə yoxlama, sonra tədricən istifadəçilərə — və həmişə geri qaytarma planı ilə.", "Quality first, then the version, then a safe environment, then users gradually — always with a rollback plan."),
);

export const PROJECTS: Project[] = [
  {
    id: "todo",
    name: l("Komanda tapşırıq tətbiqi", "Team to-do app"),
    pitch: l("Kiçik komandalar üçün paylaşılan tapşırıq siyahısı: giriş, siyahılar, son tarix xatırlatmaları.", "A shared to-do list for small teams: sign-in, lists and due-date reminders."),
    stack: "React · Node.js · PostgreSQL",
    tasks: [
      {
        id: "t-stories", title: l("İstifadəçi hekayələrini prioritetləşdir", "Prioritise user stories"), type: "plan", points: 2, role: "pm",
        desc: l("MVP üçün ən vacib hekayəni seç.", "Choose the most important story for the MVP."),
        challenge: ch.choice(l("MVP-nin ilk sprintində hansı hekayə olmalıdır?", "Which story belongs in the first MVP sprint?"), [l("Tünd tema", "Dark theme"), l("İstifadəçi tapşırıq yarada və tamamlandı kimi işarələyə bilər", "A user can create a task and mark it done"), l("Tapşırıqları PDF-ə ixrac", "Export tasks to PDF"), l("Emoji reaksiyaları", "Emoji reactions")], 1, l("MVP əsas dəyəri sübut etməlidir: tapşırıq yarat və bitir. Qalanları sonra gəlir.", "An MVP must prove the core value: create and finish a task. Everything else comes later.")),
      },
      {
        id: "t-api", title: l("Tapşırıqlar üçün REST API", "REST API for tasks"), type: "feature", points: 5, role: "developer", dependsOn: ["t-stories"],
        desc: l("Tapşırıq yaratmaq üçün endpoint dizayn et.", "Design the endpoint that creates a task."),
        challenge: ch.choice(l("Yeni tapşırıq yaratmaq üçün ən düzgün endpoint hansıdır?", "Which endpoint is the right way to create a task?"), [l("GET /createTask?title=…", "GET /createTask?title=…"), l("POST /tasks — gövdədə JSON, cavab 201 Created", "POST /tasks — JSON body, responds 201 Created"), l("PUT /tasks/new", "PUT /tasks/new"), l("POST /tasks — cavab 200 və boş gövdə", "POST /tasks — responds 200 with an empty body")], 1, l("Resurs yaratmaq POST ilə kolleksiyaya edilir; 201 və yaradılan obyekt (və ya Location başlığı) qaytarılır. GET heç vaxt vəziyyəti dəyişməməlidir.", "Creating a resource is a POST to the collection, answered with 201 and the created object (or a Location header). GET must never change state.")),
      },
      {
        id: "t-ui", title: l("Tapşırıq siyahısı ekranı", "Task list screen"), type: "feature", points: 3, role: "developer", dependsOn: ["t-api"],
        desc: l("Siyahını render edən React komponentindəki xətanı tap.", "Find the mistake in the React list component."),
        challenge: ch.choice(l("Bu komponentdə nə səhvdir?", "What is wrong with this component?"), [l("map istifadə etmək olmaz", "map cannot be used"), l("Siyahı elementlərinin sabit key-i yoxdur — indeks key kimi istifadə olunur", "List items lack a stable key — the index is used as the key"), l("useState burada işləmir", "useState does not work here"), l("JSX-də onClick yazmaq olmaz", "onClick is not allowed in JSX")], 1, l("İndeks key kimi istifadə olunanda element silinəndə və ya sıralananda React vəziyyəti səhv elementə bağlaya bilər. key={task.id} istifadə et.", "With the index as key, React can attach state to the wrong item when items are removed or reordered. Use key={task.id}."), "tasks.map((task, i) => (\n  <li key={i}>\n    <input type=\"checkbox\" defaultChecked={task.done} />\n    {task.title}\n  </li>\n))"),
      },
      {
        id: "t-review", title: l("Giriş kodunun baxışı", "Review the login code"), type: "review", points: 2, role: "lead", dependsOn: ["t-api"],
        desc: l("Pull request-də təhlükəsizlik problemlərini tap.", "Find the security problems in the pull request."),
        challenge: ch.multi(l("Bu kodda hansı problemlər var? (bir neçəsini seç)", "Which problems does this code have? (pick all)"), [l("SQL injection — istifadəçi mətni sorğuya birbaşa yapışdırılır", "SQL injection — user text is pasted into the query"), l("Parol açıq mətn kimi müqayisə olunur (hash yoxdur)", "The password is compared as plain text (no hash)"), l("async funksiya istifadə olunub", "An async function is used"), l("Xəta mesajı hansı sahənin səhv olduğunu açır", "The error message reveals which field was wrong")], [0, 1, 3], l("Parametrli sorğu, bcrypt/argon2 ilə hash və ümumi 'e-poçt və ya parol səhvdir' mesajı lazımdır. async problem deyil.", "Use parameterised queries, bcrypt/argon2 hashing and a generic 'email or password is wrong' message. async is fine."), "app.post('/login', async (req, res) => {\n  const u = await db.query(\n    `SELECT * FROM users WHERE email = '${req.body.email}'`);\n  if (!u) return res.status(401).send('No such email');\n  if (u.password !== req.body.password)\n    return res.status(401).send('Wrong password');\n  res.send(token(u));\n});"),
      },
      {
        id: "t-tests", title: l("Son tarix üçün test ssenariləri", "Test cases for due dates"), type: "test", points: 3, role: "tester", dependsOn: ["t-api"],
        desc: l("Son tarix sahəsi üçün ən faydalı testləri seç.", "Pick the most valuable tests for the due-date field."),
        challenge: ch.multi(l("Hansı testlər sərhəd hallarını yoxlayır?", "Which tests check edge cases?"), [l("Bu gün bitən tapşırıq 'gecikmiş' sayılmır", "A task due today is not 'overdue'"), l("29 fevral (uzun il) tarixi qəbul olunur", "29 February in a leap year is accepted"), l("Başqa saat qurşağındakı istifadəçi üçün gecə yarısı", "Midnight for a user in another time zone"), l("Düymənin rəngi mavidir", "The button is blue")], [0, 1, 2], l("Tarixlərdə sərhədlər (bu gün), təqvim qəribəlikləri və saat qurşaqları ən çox bug yaradır. Rəng testi funksional risk deyil.", "With dates, boundaries (today), calendar quirks and time zones cause most bugs. Button colour is not a functional risk.")),
      },
      {
        id: "t-bug", title: l("Bug: tamamlanan tapşırıqlar geri qayıdır", "Bug: completed tasks come back"), type: "bug", points: 3, role: "developer", unplanned: true,
        desc: l("İstifadəçilər deyir ki, səhifəni yeniləyəndə tamamlanmış tapşırıqlar yenidən açıq görünür.", "Users say completed tasks show as open again after a refresh."),
        challenge: ch.choice(l("Səbəb nədir?", "What is the cause?"), [l("Brauzer keşi", "Browser cache"), l("PATCH sorğusu 'done' sahəsini göndərmir, server köhnə dəyəri saxlayır", "The PATCH request does not send 'done', so the server keeps the old value"), l("PostgreSQL boolean saxlaya bilmir", "PostgreSQL cannot store booleans"), l("React çox yavaşdır", "React is too slow")], 1, l("UI vəziyyəti yalnız yerli olaraq dəyişib, serverə göndərilməyib. Sorğu gövdəsini və şəbəkə panelini yoxla.", "The UI changed only local state; it never reached the server. Check the request body in the network panel."), "async function toggle(task) {\n  setTasks(ts => ts.map(t => t.id === task.id ? { ...t, done: !t.done } : t));\n  await fetch(`/tasks/${task.id}`, {\n    method: 'PATCH',\n    body: JSON.stringify({ title: task.title }),\n  });\n}"),
      },
      { id: "t-release", title: l("v1.0 buraxılışı", "Release v1.0"), type: "release", points: 2, role: "lead", dependsOn: ["t-ui", "t-review", "t-tests"], desc: l("Buraxılışı təhlükəsiz şəkildə et.", "Ship the release safely."), challenge: RELEASE_ORDER },
    ],
    events: [
      { sprint: 1, day: 4, text: l("Erkən istifadəçi bug bildirdi: tamamlanmış tapşırıqlar geri qayıdır.", "An early user reported a bug: completed tasks come back."), effect: { addTask: "t-bug" } },
      { sprint: 1, day: 6, text: l("Komanda üzvü 2 gün xəstədir — gündəlik güc azaldı.", "A teammate is sick for 2 days — daily capacity is lower."), effect: { capacity: -2 } },
    ],
  },
  {
    id: "shop",
    name: l("Onlayn mağaza ödənişi", "Online shop checkout"),
    pitch: l("Səbət, kupon və kartla ödəniş axını olan e-ticarət ödəniş səhifəsi.", "An e-commerce checkout with a cart, coupons and card payment."),
    stack: "Next.js · Express · Stripe · Redis",
    tasks: [
      {
        id: "s-scope", title: l("Sprint məqsədini müəyyən et", "Define the sprint goal"), type: "plan", points: 2, role: "pm",
        desc: l("Yaxşı sprint məqsədini seç.", "Choose a good sprint goal."),
        challenge: ch.choice(l("Hansı ən yaxşı sprint məqsədidir?", "Which is the best sprint goal?"), [l("Çox kod yazmaq", "Write a lot of code"), l("Qonaq istifadəçi səbətdən kartla ödəniş edə bilir", "A guest can pay for their cart by card"), l("Bütün bugları düzəltmək", "Fix all bugs"), l("Yeni framework-ü sınamaq", "Try a new framework")], 1, l("Yaxşı məqsəd istifadəçi dəyəri ilə ifadə olunur və sprint sonunda yoxlana bilir.", "A good goal states user value and can be checked at the end of the sprint.")),
      },
      {
        id: "s-cart", title: l("Səbət cəmi hesablaması", "Cart total calculation"), type: "feature", points: 3, role: "developer", dependsOn: ["s-scope"],
        desc: l("Pul hesablamasındakı problemi tap.", "Find the problem in the money calculation."),
        challenge: ch.choice(l("Bu kodda hansı risk var?", "What is the risk in this code?"), [l("reduce yavaşdır", "reduce is slow"), l("Pul onluq kəsrlərlə (float) hesablanır — 0.1 + 0.2 ≠ 0.3 kimi yuvarlaqlaşdırma xətaları", "Money uses floating point — rounding errors like 0.1 + 0.2 ≠ 0.3"), l("const istifadə olunmamalıdır", "const must not be used"), l("Heç bir problem yoxdur", "There is no problem")], 1, l("Pulu qəpiklərlə tam ədəd kimi (və ya decimal tipi ilə) saxla və yalnız göstərərkən formatla.", "Store money as integer cents (or a decimal type) and format it only for display."), "const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);\n// price: 19.99, 0.1, 5.3 …\nshowTotal(total.toFixed(2));"),
      },
      {
        id: "s-pay", title: l("Ödəniş inteqrasiyası", "Payment integration"), type: "feature", points: 5, role: "developer", dependsOn: ["s-cart"],
        desc: l("Kartla ödənişi təhlükəsiz qur.", "Set up card payment securely."),
        challenge: ch.choice(l("Kart məlumatı ilə necə işləməliyik?", "How should we handle card data?"), [l("Kart nömrəsini bazamızda saxlayaq", "Store card numbers in our database"), l("Ödəniş provayderinin formasını/SDK-sını istifadə edək; serverimiz yalnız token və webhook ilə təsdiq alır", "Use the provider's form/SDK; our server only gets a token and confirms via webhook"), l("Kart nömrəsini e-poçtla göndərək", "Email the card number"), l("Kartı localStorage-da saxlayaq", "Keep the card in localStorage")], 1, l("Kart məlumatı serverinə toxunmasa PCI tələbləri çox azalır. Ödənişin uğurunu brauzerə yox, imzalı webhook-a etibar et.", "If card data never touches your server, PCI scope shrinks dramatically. Trust a signed webhook, not the browser, for payment success.")),
      },
      {
        id: "s-review", title: l("Kupon kodunun baxışı", "Review the coupon code"), type: "review", points: 2, role: "lead", dependsOn: ["s-cart"],
        desc: l("Kupon tətbiq edən kodu yoxla.", "Review the code that applies coupons."),
        challenge: ch.multi(l("Bu kodda hansı problemlər var?", "Which problems does this code have?"), [l("Endirim brauzerdən gəlir — istifadəçi istədiyi faizi göndərə bilər", "The discount comes from the browser — a user can send any percentage"), l("Kuponun bitmə tarixi yoxlanmır", "The coupon's expiry is not checked"), l("Eyni kupon dəfələrlə istifadə edilə bilər", "The same coupon can be used again and again"), l("Funksiya adı çox uzundur", "The function name is too long")], [0, 1, 2], l("Qiymət və endirim həmişə serverdə, bazadakı kupon qaydalarına görə hesablanmalıdır.", "Prices and discounts must always be computed on the server from the stored coupon rules."), "app.post('/apply-coupon', (req, res) => {\n  const { cartId, code, percent } = req.body;\n  const cart = carts.get(cartId);\n  cart.discount = percent;   // from the client\n  res.json(cart);\n});"),
      },
      {
        id: "s-tests", title: l("Ödəniş testləri", "Checkout tests"), type: "test", points: 3, role: "tester", dependsOn: ["s-pay"],
        desc: l("Ödəniş axını üçün testləri seç.", "Choose tests for the payment flow."),
        challenge: ch.multi(l("Hansı ssenarilər mütləq yoxlanmalıdır?", "Which scenarios must be tested?"), [l("Kart rədd ediləndə sifariş 'ödənilib' olmur", "A declined card does not mark the order paid"), l("İstifadəçi 'Ödə' düyməsini iki dəfə basanda iki dəfə pul çıxılmır", "Double-clicking 'Pay' does not charge twice"), l("Webhook gecikəndə sifariş statusu sonra düzgün yenilənir", "When the webhook is late, the order status still updates correctly"), l("Logo düzgün ölçüdədir", "The logo has the right size")], [0, 1, 2], l("Ödənişdə ən təhlükəli hallar: rədd, təkrar sorğu (idempotentlik açarı) və asinxron təsdiq.", "The riskiest payment cases are declines, duplicate requests (idempotency keys) and asynchronous confirmation.")),
      },
      {
        id: "s-bug", title: l("Bug: Black Friday-də səbət yavaşdır", "Bug: cart is slow on Black Friday"), type: "bug", points: 3, role: "developer", unplanned: true,
        desc: l("Yük altında səbət endpoint-i 4 saniyəyə cavab verir.", "Under load the cart endpoint takes 4 seconds."),
        challenge: ch.choice(l("Profilləmə göstərir ki, hər məhsul üçün ayrıca sorğu gedir. Bu nə adlanır və necə düzəlir?", "Profiling shows one query per product. What is this and how do we fix it?"), [l("Yaddaş sızması — serveri yenidən başlat", "Memory leak — restart the server"), l("N+1 sorğu problemi — məhsulları bir sorğuda (WHERE id IN …) və ya JOIN ilə götür", "N+1 query problem — load products in one query (WHERE id IN …) or with a JOIN"), l("CSS çox böyükdür", "CSS is too large"), l("Daha çox server əlavə et, başqa heç nə", "Add more servers and nothing else")], 1, l("N+1: 1 sorğu səbət üçün + N sorğu məhsullar üçün. Bir toplu sorğu və ya keş problemi kökündən həll edir.", "N+1: 1 query for the cart plus N for products. A single batched query or a cache fixes the root cause.")),
      },
      { id: "s-release", title: l("Ödənişi buraxmaq", "Ship checkout"), type: "release", points: 2, role: "lead", dependsOn: ["s-pay", "s-review", "s-tests"], desc: l("Ödəniş funksiyasını təhlükəsiz buraxın.", "Ship the checkout safely."), challenge: RELEASE_ORDER },
    ],
    events: [
      { sprint: 1, day: 3, text: l("Marketinq: 'Kupon dəstəyi bu sprintdə vacibdir!' — əhatə dəyişdi.", "Marketing: 'Coupons are a must this sprint!' — scope changed."), effect: { scope: "s-review" } },
      { sprint: 1, day: 7, text: l("Yük testində səbət çox yavaş çıxdı.", "The load test shows the cart is very slow."), effect: { addTask: "s-bug" } },
    ],
  },
  {
    id: "bank",
    name: l("Mobil bank köçürmələri", "Mobile banking transfers"),
    pitch: l("Mobil tətbiqdə hesablar arası pul köçürməsi: təsdiq, limitlər, tarixçə.", "Money transfers between accounts in a mobile app: confirmation, limits, history."),
    stack: "React Native · Java Spring · PostgreSQL · Kafka",
    tasks: [
      {
        id: "b-req", title: l("Tələbləri dəqiqləşdir", "Clarify requirements"), type: "plan", points: 2, role: "pm",
        desc: l("Qəbul meyarını seç.", "Choose the acceptance criterion."),
        challenge: ch.choice(l("Hansı qəbul meyarı ən yaxşı yoxlanılandır?", "Which acceptance criterion is the most testable?"), [l("Köçürmə rahat olmalıdır", "Transfers should be convenient"), l("Gündəlik limitdən (5 000 ₼) çox köçürmə xəta mesajı ilə rədd edilir və balans dəyişmir", "A transfer above the daily limit (5,000) is rejected with an error and the balance does not change"), l("Tətbiq sürətli olmalıdır", "The app should be fast"), l("İstifadəçilər məmnun olmalıdır", "Users should be happy")], 1, l("Yaxşı qəbul meyarı konkret, ölçülə bilən və test edilə biləndir.", "A good acceptance criterion is concrete, measurable and testable.")),
      },
      {
        id: "b-tx", title: l("Köçürmə tranzaksiyası", "Transfer transaction"), type: "feature", points: 5, role: "developer", dependsOn: ["b-req"],
        desc: l("Köçürmə kodundakı ciddi problemi tap.", "Find the serious problem in the transfer code."),
        challenge: ch.choice(l("Nə səhvdir?", "What is wrong?"), [l("Dəyişən adları qısadır", "Variable names are short"), l("İki UPDATE ayrı-ayrılıqdadır — arada xəta olsa pul itir; tranzaksiya və sətir kilidi lazımdır", "The two UPDATEs are separate — a crash between them loses money; use a transaction with row locks"), l("SQL-də UPDATE olmaz", "UPDATE is not allowed in SQL"), l("Balans mənfi ola bilər, bu normaldır", "Balances may go negative, that's fine")], 1, l("Pul köçürməsi atomik olmalıdır: BEGIN; SELECT … FOR UPDATE; balans yoxla; iki UPDATE; COMMIT.", "A transfer must be atomic: BEGIN; SELECT … FOR UPDATE; check the balance; two UPDATEs; COMMIT."), "void transfer(long from, long to, BigDecimal amount) {\n  db.update(\"UPDATE accounts SET balance = balance - ? WHERE id = ?\", amount, from);\n  notifyAudit(from, amount);   // may throw\n  db.update(\"UPDATE accounts SET balance = balance + ? WHERE id = ?\", amount, to);\n}"),
      },
      {
        id: "b-review", title: l("Arxitektura qərarı", "Architecture decision"), type: "review", points: 3, role: "lead", dependsOn: ["b-req"],
        desc: l("Bildirişlər üçün yanaşma seç.", "Choose an approach for notifications."),
        challenge: ch.choice(l("Köçürmədən sonra SMS və push bildiriş göndərilməlidir. Ən yaxşı yanaşma?", "After a transfer, SMS and push notifications must be sent. Best approach?"), [l("Köçürmə sorğusunun içində SMS API-ni sinxron çağırmaq", "Call the SMS API synchronously inside the transfer request"), l("Köçürmə tamamlandıqdan sonra Kafka-ya 'TransferCompleted' hadisəsi yazmaq; bildiriş servisi onu oxuyur (outbox pattern ilə)", "Publish a 'TransferCompleted' event to Kafka after commit; a notification service consumes it (with the outbox pattern)"), l("Bildirişləri gecə toplu göndərmək", "Send notifications in a nightly batch"), l("Mobil tətbiq hər saniyə serveri yoxlasın", "Have the app poll the server every second")], 1, l("SMS provayderi yavaşlasa köçürmə dayanmamalıdır. Hadisə + outbox həm etibarlı, həm də zəif bağlı həlldir.", "A slow SMS provider must not block transfers. An event plus an outbox is reliable and loosely coupled.")),
      },
      {
        id: "b-tests", title: l("Limit testləri", "Limit tests"), type: "test", points: 3, role: "tester", dependsOn: ["b-tx"],
        desc: l("Gündəlik limit üçün sərhəd dəyərlərini seç.", "Choose boundary values for the daily limit."),
        challenge: ch.multi(l("Limit 5 000-dirsə, hansı dəyərlər sərhəd testləridir?", "If the limit is 5,000, which values are boundary tests?"), [l("4 999.99", "4,999.99"), l("5 000.00", "5,000.00"), l("5 000.01", "5,000.01"), l("2 500", "2,500")], [0, 1, 2], l("Sərhəd dəyər analizi: limitin bir az altı, tam özü və bir az üstü. Ortadakı dəyər az şey öyrədir.", "Boundary value analysis: just below, exactly at and just above the limit. A middle value teaches little.")),
      },
      {
        id: "b-bug", title: l("Bug: eyni köçürmə iki dəfə", "Bug: the same transfer twice"), type: "bug", points: 3, role: "developer", unplanned: true,
        desc: l("Zəif şəbəkədə istifadəçi 'Göndər'i bir dəfə basıb, pul iki dəfə çıxılıb.", "On a bad network a user tapped 'Send' once and was charged twice."),
        challenge: ch.choice(l("Ən etibarlı həll hansıdır?", "What is the most reliable fix?"), [l("Düyməni 2 saniyəlik söndürmək", "Disable the button for 2 seconds"), l("Hər köçürməyə müştəri tərəfində unikal idempotentlik açarı vermək; server eyni açarı ikinci dəfə icra etmir", "Give each transfer a client-generated idempotency key; the server never executes the same key twice"), l("Timeout-u artırmaq", "Increase the timeout"), l("İstifadəçiyə xəbərdarlıq yazmaq", "Show the user a warning")], 1, l("Mobil şəbəkə sorğunu avtomatik təkrarlaya bilər. Yalnız server tərəfində idempotentlik təkrarlanan əməliyyatı tam bağlayır.", "Mobile networks retry requests on their own. Only server-side idempotency fully stops duplicate operations.")),
      },
      { id: "b-release", title: l("Mağazalara buraxılış", "Store release"), type: "release", points: 2, role: "lead", dependsOn: ["b-tx", "b-review", "b-tests"], desc: l("Yeni versiyanı təhlükəsiz buraxın.", "Ship the new version safely."), challenge: RELEASE_ORDER },
    ],
    events: [
      { sprint: 1, day: 5, text: l("Dəstək xidməti: bir müştəridən iki dəfə pul çıxılıb!", "Support: a customer was charged twice!"), effect: { addTask: "b-bug" } },
      { sprint: 2, day: 3, text: l("Tənzimləyici yeni hesabat tələb edir — komandanın bir hissəsi 2 gün məşğuldur.", "The regulator wants a new report — part of the team is busy for 2 days."), effect: { capacity: -2 } },
    ],
  },
];

export const RETRO: { id: string; text: L; effect: { capacity?: number; quality?: number } }[] = [
  { id: "tests", text: l("CI-də avtomatik testləri gücləndirmək", "Strengthen automated tests in CI"), effect: { quality: 10 } },
  { id: "wip", text: l("Eyni anda daha az tapşırıq (WIP limiti)", "Fewer tasks at once (WIP limit)"), effect: { capacity: 2 } },
  { id: "overtime", text: l("Əlavə iş saatları", "Overtime"), effect: { capacity: 3, quality: -10 } },
];
