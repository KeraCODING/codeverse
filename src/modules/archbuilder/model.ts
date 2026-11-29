import type { L } from "../../content/types";
import { l } from "../../content/l";

export type CompKind = "web" | "mobile" | "desktop" | "cdn" | "lb" | "gateway" | "service" | "monolith" | "function" | "db" | "nosql" | "cache" | "queue" | "storage" | "auth" | "search" | "external" | "worker" | "monitor";
export type Protocol = "HTTP/REST" | "GraphQL" | "gRPC" | "WebSocket" | "SQL" | "AMQP/Kafka" | "Events" | "TCP" | "File/Blob";

export interface Comp {
  id: string;
  kind: CompKind;
  name: string;
  tech: string;
  x: number;
  y: number;
  notes: string;
}
export interface Link {
  id: string;
  from: string;
  to: string;
  protocol: Protocol;
  label: string;
  async: boolean;
}
export interface Diagram {
  id: string;
  name: string;
  comps: Comp[];
  links: Link[];
  template?: string;
  updatedAt: number;
}

export const KIND_INFO: Record<CompKind, { icon: string; label: L; tip: L; tier: "client" | "edge" | "app" | "data" | "ops" }> = {
  web: { icon: "🖥", label: l("Veb müştəri", "Web client"), tip: l("Brauzerdə işləyən tətbiq (SPA və ya server renderli).", "An app running in the browser (SPA or server-rendered)."), tier: "client" },
  mobile: { icon: "📱", label: l("Mobil tətbiq", "Mobile app"), tip: l("iOS/Android müştərisi — zəif şəbəkəyə və köhnə versiyalara hazır olmalıdır.", "An iOS/Android client — must cope with flaky networks and old versions."), tier: "client" },
  desktop: { icon: "💻", label: l("Masaüstü tətbiq", "Desktop app"), tip: l("Tauri/Electron/.NET kimi masaüstü müştəri.", "A desktop client such as Tauri, Electron or .NET."), tier: "client" },
  cdn: { icon: "🌐", label: l("CDN", "CDN"), tip: l("Statik faylları istifadəçiyə yaxın serverlərdən paylayır.", "Serves static files from servers close to users."), tier: "edge" },
  lb: { icon: "⚖", label: l("Yük balanslaşdırıcı", "Load balancer"), tip: l("Trafiki bir neçə nüsxə arasında bölür və sağlamlığı yoxlayır.", "Spreads traffic over several instances and checks their health."), tier: "edge" },
  gateway: { icon: "🚪", label: l("API Gateway", "API gateway"), tip: l("Tək giriş nöqtəsi: marşrutlaşdırma, autentifikasiya, limitlər.", "A single entry point: routing, auth and rate limits."), tier: "edge" },
  service: { icon: "⚙", label: l("Servis", "Service"), tip: l("Bir biznes sahəsinə cavabdeh, müstəqil yerləşdirilən servis.", "An independently deployed service owning one business area."), tier: "app" },
  monolith: { icon: "🏛", label: l("Monolit tətbiq", "Monolith"), tip: l("Bütün funksiyalar bir tətbiqdə — sadə, amma böyüdükcə çətinləşir.", "All features in one application — simple, harder as it grows."), tier: "app" },
  function: { icon: "λ", label: l("Serverless funksiya", "Serverless function"), tip: l("Hadisəyə görə işə düşür, istifadəyə görə ödənilir, vəziyyətsizdir.", "Runs on events, pay-per-use and stateless."), tier: "app" },
  worker: { icon: "🛠", label: l("Fon işçisi", "Background worker"), tip: l("Növbədən tapşırıq götürüb uzun işləri görür.", "Takes jobs from a queue and does long work."), tier: "app" },
  db: { icon: "🗄", label: l("SQL bazası", "SQL database"), tip: l("Relyasion məlumat, tranzaksiyalar (PostgreSQL, MySQL).", "Relational data with transactions (PostgreSQL, MySQL)."), tier: "data" },
  nosql: { icon: "📄", label: l("NoSQL bazası", "NoSQL database"), tip: l("Sənəd və ya açar-dəyər modeli (MongoDB, DynamoDB).", "Document or key-value model (MongoDB, DynamoDB)."), tier: "data" },
  cache: { icon: "⚡", label: l("Keş", "Cache"), tip: l("Tez-tez oxunan məlumat üçün yaddaş (Redis).", "In-memory store for hot data (Redis)."), tier: "data" },
  queue: { icon: "📬", label: l("Növbə / broker", "Queue / broker"), tip: l("Servisləri asinxron əlaqələndirir (RabbitMQ, Kafka, SQS).", "Connects services asynchronously (RabbitMQ, Kafka, SQS)."), tier: "data" },
  storage: { icon: "🪣", label: l("Fayl saxlama", "Object storage"), tip: l("Şəkil, video, fayllar (S3, Blob Storage).", "Images, videos and files (S3, Blob Storage)."), tier: "data" },
  search: { icon: "🔎", label: l("Axtarış mühərriki", "Search engine"), tip: l("Tam mətn axtarışı (Elasticsearch, Meilisearch).", "Full-text search (Elasticsearch, Meilisearch)."), tier: "data" },
  auth: { icon: "🔐", label: l("Kimlik provayderi", "Identity provider"), tip: l("Giriş, tokenlər, OAuth/OIDC (Keycloak, Auth0).", "Login, tokens and OAuth/OIDC (Keycloak, Auth0)."), tier: "edge" },
  external: { icon: "🔌", label: l("Xarici API", "External API"), tip: l("Ödəniş, xəritə, e-poçt kimi üçüncü tərəf xidmət.", "A third-party service such as payments, maps or email."), tier: "ops" },
  monitor: { icon: "📈", label: l("Monitorinq", "Monitoring"), tip: l("Loqlar, metriklər, izləmə və xəbərdarlıqlar.", "Logs, metrics, tracing and alerts."), tier: "ops" },
};
export const KINDS = Object.keys(KIND_INFO) as CompKind[];
export const PROTOCOLS: Protocol[] = ["HTTP/REST", "GraphQL", "gRPC", "WebSocket", "SQL", "AMQP/Kafka", "Events", "TCP", "File/Blob"];

let seq = 0;
export const newId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

const c = (id: string, kind: CompKind, name: string, tech: string, x: number, y: number, notes = ""): Comp => ({ id, kind, name, tech, x, y, notes });
const k = (from: string, to: string, protocol: Protocol, label = "", async = false): Link => ({ id: `${from}-${to}`, from, to, protocol, label, async });

export interface Template {
  id: string;
  name: L;
  why: L;
  pros: L[];
  cons: L[];
  comps: Comp[];
  links: Link[];
}

export const TEMPLATES: Template[] = [
  {
    id: "monolith",
    name: l("Monolit", "Monolithic"),
    why: l("Bütün kod bir tətbiqdə və bir bazada. Kiçik komanda və yeni məhsul üçün ən sürətli başlanğıc.", "All code in one app and one database. The fastest start for a small team and a new product."),
    pros: [l("Sadə yerləşdirmə və debug", "Simple deployment and debugging"), l("Tranzaksiyalar asan", "Easy transactions")],
    cons: [l("Böyüdükcə yavaşlayan buraxılışlar", "Releases slow down as it grows"), l("Bir hissə bütün sistemi çökdürə bilər", "One part can take the whole system down")],
    comps: [c("w", "web", "Web app", "React", 80, 160), c("lb", "lb", "Load balancer", "Nginx", 300, 160), c("app", "monolith", "Shop app", "Django", 520, 160), c("db", "db", "Database", "PostgreSQL", 760, 160)],
    links: [k("w", "lb", "HTTP/REST"), k("lb", "app", "HTTP/REST"), k("app", "db", "SQL")],
  },
  {
    id: "three-tier",
    name: l("Üç qatlı", "Three-tier"),
    why: l("Təqdimat, biznes məntiqi və məlumat ayrı qatlardadır — hər qat ayrıca miqyaslana və dəyişdirilə bilər.", "Presentation, business logic and data live in separate tiers — each can scale and change on its own."),
    pros: [l("Aydın məsuliyyət bölgüsü", "Clear separation of concerns"), l("Qatları ayrıca miqyaslamaq", "Scale tiers independently")],
    cons: [l("Hər sorğu bütün qatlardan keçir", "Every request crosses every tier")],
    comps: [c("w", "web", "Presentation", "Angular", 100, 160), c("api", "service", "Business logic", "ASP.NET Core", 400, 160), c("db", "db", "Data", "SQL Server", 700, 160)],
    links: [k("w", "api", "HTTP/REST"), k("api", "db", "SQL")],
  },
  {
    id: "client-server",
    name: l("Müştəri–server", "Client–server"),
    why: l("Çox müştəri (veb, mobil, masaüstü) eyni mərkəzi serverə qoşulur. Klassik model.", "Many clients (web, mobile, desktop) connect to one central server. The classic model."),
    pros: [l("Mərkəzi nəzarət və məlumat", "Central control and data")],
    cons: [l("Server tək nasazlıq nöqtəsidir", "The server is a single point of failure")],
    comps: [c("w", "web", "Browser", "Vue", 100, 60), c("m", "mobile", "Mobile", "Flutter", 100, 180), c("d", "desktop", "Desktop", "Tauri", 100, 300), c("s", "service", "API server", "Node.js", 420, 180), c("db", "db", "Database", "PostgreSQL", 700, 180)],
    links: [k("w", "s", "HTTP/REST"), k("m", "s", "HTTP/REST"), k("d", "s", "WebSocket"), k("s", "db", "SQL")],
  },
  {
    id: "microservices",
    name: l("Mikroservislər", "Microservices"),
    why: l("Hər biznes sahəsi öz servisi və öz bazası ilə. Komandalar müstəqil buraxılış edir, amma paylanmış sistemin mürəkkəbliyi gəlir.", "Each business area gets its own service and database. Teams ship independently, at the cost of distributed-system complexity."),
    pros: [l("Müstəqil yerləşdirmə və miqyas", "Independent deployment and scaling"), l("Nasazlıq izolyasiyası", "Fault isolation")],
    cons: [l("Şəbəkə gecikməsi və şəbəkə xətaları", "Network latency and failures"), l("Paylanmış tranzaksiyalar çətindir", "Distributed transactions are hard"), l("Monitorinq mütləqdir", "Monitoring is mandatory")],
    comps: [c("w", "web", "Web", "Next.js", 60, 200), c("gw", "gateway", "API gateway", "Kong", 260, 200), c("auth", "auth", "Auth", "Keycloak", 260, 60), c("u", "service", "Users", "Go", 480, 70), c("o", "service", "Orders", "Java", 480, 200), c("p", "service", "Payments", "C#", 480, 330), c("udb", "db", "Users DB", "PostgreSQL", 720, 70), c("odb", "db", "Orders DB", "PostgreSQL", 720, 200), c("pay", "external", "Payment provider", "Stripe", 720, 330), c("mon", "monitor", "Observability", "Prometheus + Grafana", 480, 440)],
    links: [k("w", "gw", "HTTP/REST"), k("gw", "auth", "HTTP/REST", "verify token"), k("gw", "u", "gRPC"), k("gw", "o", "gRPC"), k("o", "p", "gRPC"), k("u", "udb", "SQL"), k("o", "odb", "SQL"), k("p", "pay", "HTTP/REST"), k("o", "mon", "TCP", "metrics", true)],
  },
  {
    id: "event-driven",
    name: l("Hadisə yönümlü", "Event-driven"),
    why: l("Servislər bir-birini birbaşa çağırmır: hadisələr dərc edir və abunə olur. Zəif bağlılıq və yüksək ötürmə qabiliyyəti.", "Services don't call each other directly: they publish and subscribe to events. Loose coupling and high throughput."),
    pros: [l("Yeni istehlakçı əlavə etmək asandır", "Easy to add new consumers"), l("Yük zirvələrini növbə udur", "The queue absorbs load spikes")],
    cons: [l("Son nəticə gec uyğunlaşır (eventual consistency)", "Eventual consistency"), l("Axını izləmək çətindir", "Flows are harder to trace")],
    comps: [c("w", "web", "Shop", "React", 60, 180), c("o", "service", "Order service", "Node.js", 280, 180), c("q", "queue", "Event bus", "Kafka", 500, 180), c("e", "worker", "Email sender", "Python", 720, 60), c("i", "worker", "Inventory", "Go", 720, 180), c("a", "worker", "Analytics", "Spark", 720, 300), c("db", "db", "Orders DB", "PostgreSQL", 280, 330)],
    links: [k("w", "o", "HTTP/REST"), k("o", "db", "SQL"), k("o", "q", "AMQP/Kafka", "OrderPlaced", true), k("q", "e", "Events", "", true), k("q", "i", "Events", "", true), k("q", "a", "Events", "", true)],
  },
  {
    id: "serverless",
    name: l("Serverless", "Serverless"),
    why: l("Server idarə etmirsiniz: funksiyalar hadisəyə görə işə düşür, saxlama və baza idarə olunan xidmətlərdir. Az trafik üçün çox ucuzdur.", "No servers to manage: functions run on events and storage/database are managed services. Very cheap at low traffic."),
    pros: [l("Avtomatik miqyas, istifadəyə görə ödəniş", "Automatic scaling, pay-per-use")],
    cons: [l("Soyuq başlanğıc gecikməsi", "Cold-start latency"), l("Provayderdən asılılıq", "Vendor lock-in")],
    comps: [c("w", "web", "Static site", "Astro", 60, 180), c("cdn", "cdn", "CDN", "CloudFront", 260, 60), c("gw", "gateway", "API gateway", "AWS API GW", 260, 180), c("f1", "function", "createOrder", "Lambda", 480, 120), c("f2", "function", "resizeImage", "Lambda", 480, 280), c("db", "nosql", "Orders", "DynamoDB", 720, 120), c("s3", "storage", "Images", "S3", 720, 280)],
    links: [k("w", "cdn", "HTTP/REST"), k("w", "gw", "HTTP/REST"), k("gw", "f1", "Events"), k("f1", "db", "TCP"), k("s3", "f2", "Events", "upload", true), k("f2", "s3", "File/Blob")],
  },
  {
    id: "distributed",
    name: l("Paylanmış (çox region)", "Distributed (multi-region)"),
    why: l("Sistem bir neçə regionda işləyir: istifadəçiyə yaxın, bir region çöksə digəri davam edir. Replikasiya və konsistentlik seçimləri vacibdir (CAP).", "The system runs in several regions: close to users and surviving a region outage. Replication and consistency choices matter (CAP)."),
    pros: [l("Yüksək əlçatanlıq", "High availability"), l("Aşağı gecikmə", "Low latency")],
    cons: [l("Məlumat replikasiyası mürəkkəbdir", "Data replication is complex"), l("Bahalıdır", "Expensive")],
    comps: [c("u", "web", "Users", "Global", 60, 200), c("dns", "lb", "Geo DNS", "Route 53", 240, 200), c("e1", "service", "EU cluster", "Kubernetes", 460, 90), c("a1", "service", "Asia cluster", "Kubernetes", 460, 310), c("d1", "db", "EU DB (primary)", "PostgreSQL", 700, 90), c("d2", "db", "Asia DB (replica)", "PostgreSQL", 700, 310), c("ca", "cache", "Edge cache", "Redis", 460, 200)],
    links: [k("u", "dns", "HTTP/REST"), k("dns", "e1", "HTTP/REST"), k("dns", "a1", "HTTP/REST"), k("e1", "d1", "SQL"), k("a1", "d2", "SQL"), k("d1", "d2", "TCP", "replication", true), k("e1", "ca", "TCP"), k("a1", "ca", "TCP")],
  },
];

export interface Warning {
  level: "warn" | "info";
  text: L;
  ids: string[];
}

/** Architecture review: common mistakes and suggestions for the current diagram. */
export function review(d: Diagram): Warning[] {
  const out: Warning[] = [];
  const kind = new Map(d.comps.map((x) => [x.id, x.kind]));
  const name = (id: string) => d.comps.find((x) => x.id === id)?.name ?? id;
  for (const lk of d.links) {
    const a = kind.get(lk.from), b = kind.get(lk.to);
    if ((a === "web" || a === "mobile" || a === "desktop") && (b === "db" || b === "nosql" || b === "cache"))
      out.push({ level: "warn", ids: [lk.from, lk.to], text: l(`${name(lk.from)} bazaya birbaşa qoşulur — müştəri heç vaxt baza parolunu daşımamalıdır. Arada API servisi olsun.`, `${name(lk.from)} talks to the database directly — clients must never hold database credentials. Put an API in between.`) });
    if (b === "db" && lk.protocol !== "SQL" && lk.protocol !== "TCP") out.push({ level: "info", ids: [lk.id], text: l(`${name(lk.from)} → ${name(lk.to)}: SQL bazası üçün protokol adətən SQL/TCP olur.`, `${name(lk.from)} → ${name(lk.to)}: a SQL database is usually reached over SQL/TCP.`) });
  }
  const dbUsers = new Map<string, Set<string>>();
  for (const lk of d.links) if (kind.get(lk.to) === "db" && kind.get(lk.from) === "service") dbUsers.set(lk.to, new Set([...(dbUsers.get(lk.to) ?? []), lk.from]));
  for (const [db, users] of dbUsers) if (users.size > 1) out.push({ level: "warn", ids: [db, ...users], text: l(`${users.size} servis eyni bazanı paylaşır (${name(db)}) — mikroservislərdə hər servisin öz bazası olmalıdır, yoxsa onlar gizli şəkildə bağlı qalır.`, `${users.size} services share one database (${name(db)}) — in microservices each service should own its data, otherwise they stay secretly coupled.`) });
  const services = d.comps.filter((x) => x.kind === "service").length;
  if (services >= 3 && !d.comps.some((x) => x.kind === "gateway" || x.kind === "lb")) out.push({ level: "info", ids: [], text: l("Çox servis var, amma giriş nöqtəsi yoxdur. API Gateway və ya yük balanslaşdırıcı əlavə edin.", "Several services but no entry point. Add an API gateway or a load balancer.") });
  if (services >= 3 && !d.comps.some((x) => x.kind === "monitor")) out.push({ level: "info", ids: [], text: l("Paylanmış sistemdə monitorinq (loqlar, metriklər, izləmə) olmadan nasazlığı tapmaq çətindir.", "In a distributed system, finding failures without monitoring (logs, metrics, tracing) is hard.") });
  for (const x of d.comps) if (!d.links.some((lk) => lk.from === x.id || lk.to === x.id) && d.comps.length > 1) out.push({ level: "info", ids: [x.id], text: l(`${x.name} heç nəyə qoşulmayıb.`, `${x.name} is not connected to anything.`) });
  const workers = d.comps.filter((x) => x.kind === "worker");
  for (const w of workers) if (!d.links.some((lk) => lk.to === w.id && kind.get(lk.from) === "queue")) out.push({ level: "info", ids: [w.id], text: l(`${w.name} fon işçisidir, amma növbədən tapşırıq almır.`, `${w.name} is a background worker but receives no jobs from a queue.`) });
  return out;
}

/** Shortest request path between two components (BFS over links, both directions for display). */
export function requestPath(d: Diagram, from: string, to?: string): string[] {
  const adj = new Map<string, string[]>();
  for (const lk of d.links) adj.set(lk.from, [...(adj.get(lk.from) ?? []), lk.to]);
  const prev = new Map<string, string | null>([[from, null]]);
  const q = [from];
  let last = from;
  while (q.length) {
    const cur = q.shift()!;
    last = cur;
    if (to && cur === to) break;
    for (const n of adj.get(cur) ?? []) if (!prev.has(n)) (prev.set(n, cur), q.push(n));
  }
  const end = to && prev.has(to) ? to : last;
  const path: string[] = [];
  for (let c: string | null | undefined = end; c; c = prev.get(c)) path.unshift(c);
  return path;
}
