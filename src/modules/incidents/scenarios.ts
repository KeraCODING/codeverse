import type { L } from "../../content/types";
import { l } from "../../content/l";

export type Health = "ok" | "warn" | "down";
export interface Service { id: string; name: string; status: Health }
export interface Metric { id: string; name: L; unit: string; base: number; peak: number; at: number; threshold: number; noise?: number }
export interface LogLine { t: string; svc: string; level: "INFO" | "WARN" | "ERROR"; msg: string }
export interface Action { text: L; kind: "fix" | "neutral" | "harmful"; result: L }

export interface Scenario {
  id: string;
  title: L;
  severity: "SEV1" | "SEV2";
  level: 1 | 2 | 3;
  alert: string;
  startedAt: string;
  services: Service[];
  flow: string[];
  metrics: Metric[];
  logs: LogLine[];
  /** Output of diagnostic commands. Unlisted known commands print `normal`. */
  outputs: Record<string, string>;
  /** Commands whose output contains real evidence. */
  clues: string[];
  causes: L[];
  cause: number;
  actions: Action[];
  lesson: L;
}

/** Every command the terminal knows, with time cost in minutes. */
export const COMMANDS: Record<string, { cost: number; help: L }> = {
  "status": { cost: 1, help: l("Servislərin sağlamlıq vəziyyəti", "Health of all services") },
  "kubectl get pods": { cost: 1, help: l("Konteynerlərin vəziyyəti və yenidən başlamalar", "Pod status and restarts") },
  "kubectl logs api": { cost: 2, help: l("API servisinin son logları", "Recent API service logs") },
  "kubectl logs worker": { cost: 2, help: l("Worker servisinin son logları", "Recent worker logs") },
  "kubectl describe pod worker": { cost: 2, help: l("Worker podunun hadisələri (məs. OOMKilled)", "Worker pod events (e.g. OOMKilled)") },
  "deploys": { cost: 1, help: l("Son yerləşdirmələr (deploy tarixçəsi)", "Recent deployments") },
  "df -h": { cost: 1, help: l("Disk istifadəsi", "Disk usage") },
  "free -m": { cost: 1, help: l("Yaddaş istifadəsi", "Memory usage") },
  "top": { cost: 1, help: l("CPU-nu ən çox istifadə edən proseslər", "Processes using the most CPU") },
  "du -sh /var/log/*": { cost: 2, help: l("Log qovluqlarının ölçüsü", "Size of log folders") },
  "psql -c 'select count(*), state from pg_stat_activity group by state'": { cost: 2, help: l("Verilənlər bazası bağlantıları", "Database connections") },
  "psql -c 'select query, mean_ms from slow_queries limit 3'": { cost: 2, help: l("Ən yavaş sorğular", "Slowest queries") },
  "psql -c '\\d orders'": { cost: 1, help: l("orders cədvəlinin strukturu və indeksləri", "orders table structure and indexes") },
  "redis-cli info stats": { cost: 1, help: l("Redis statistikası (hit/miss)", "Redis stats (hits/misses)") },
  "curl -v https://api.shop.local/health": { cost: 1, help: l("Xarici endpoint-i yoxla (TLS daxil)", "Check the public endpoint (incl. TLS)") },
  "openssl s_client -connect api.shop.local:443": { cost: 2, help: l("TLS sertifikatının təfərrüatları", "TLS certificate details") },
  "journalctl -u certbot --since yesterday": { cost: 2, help: l("Sertifikat yeniləmə xidmətinin logları", "Certificate renewal service logs") },
};

const svc = (api: Health, db: Health, cache: Health, worker: Health, lb: Health = "ok"): Service[] => [
  { id: "lb", name: "Load balancer", status: lb },
  { id: "api", name: "API", status: api },
  { id: "worker", name: "Worker", status: worker },
  { id: "cache", name: "Redis", status: cache },
  { id: "db", name: "PostgreSQL", status: db },
];
const FLOW = ["lb", "api", "cache", "db", "worker"];
const statusOut = (s: Service[]) => s.map((x) => `${x.name.padEnd(14)} ${x.status === "ok" ? "● healthy" : x.status === "warn" ? "▲ degraded" : "✖ down"}`).join("\n");

const M = {
  err: (base: number, peak: number, at = 20): Metric => ({ id: "err", name: l("5xx xəta faizi", "5xx error rate"), unit: "%", base, peak, at, threshold: 2 }),
  lat: (base: number, peak: number, at = 20): Metric => ({ id: "lat", name: l("p95 gecikmə", "p95 latency"), unit: "ms", base, peak, at, threshold: 800 }),
  cpu: (name: L, base: number, peak: number, at = 20): Metric => ({ id: "cpu", name, unit: "%", base, peak, at, threshold: 85 }),
  mem: (base: number, peak: number, at = 10): Metric => ({ id: "mem", name: l("Worker yaddaşı", "Worker memory"), unit: "MB", base, peak, at, threshold: 900 }),
};

export const SCENARIOS: Scenario[] = [
  {
    id: "pool",
    title: l("API 500 xətaları qaytarır", "API is returning 500 errors"),
    severity: "SEV1", level: 1,
    alert: "PagerDuty: HighErrorRate api 5xx > 25% for 5m",
    startedAt: "14:02",
    services: svc("down", "warn", "ok", "ok"),
    flow: FLOW,
    metrics: [M.err(0.3, 38), M.lat(180, 5200), { id: "conn", name: l("DB bağlantıları", "DB connections"), unit: "", base: 40, peak: 98, at: 12, threshold: 95, noise: 2 }],
    logs: [
      { t: "13:41", svc: "deploy", level: "INFO", msg: "api v2.14.0 rolled out (3/3 pods)" },
      { t: "13:58", svc: "api", level: "WARN", msg: "pool: waiting for connection (waited 4012ms)" },
      { t: "14:00", svc: "api", level: "ERROR", msg: "TimeoutError: ResourceRequest timed out acquiring connection" },
      { t: "14:01", svc: "db", level: "ERROR", msg: "FATAL: sorry, too many clients already" },
      { t: "14:02", svc: "api", level: "ERROR", msg: "GET /orders 500 (5003ms)" },
    ],
    outputs: {
      "kubectl logs api": "14:00:12 ERROR TimeoutError: ResourceRequest timed out acquiring connection\n14:00:13 ERROR at OrdersRepo.export (orders.ts:88)\n14:00:13 WARN  pool stats: total=100 idle=0 waiting=57\n14:00:15 ERROR GET /orders/export 500\n# note: orders.ts:88 → `const c = await pool.connect(); if (!rows.length) return [];  // c.release() never called`",
      "deploys": "13:41  api      v2.14.0  \"Add orders CSV export\"   by dev-ana\n09:10  worker   v1.8.2   \"Bump deps\"               by ci\nyesterday web v5.2.0 \"Checkout copy\"            by dev-tom",
      "psql -c 'select count(*), state from pg_stat_activity group by state'": " count |        state\n-------+---------------------\n    97 | idle in transaction\n     3 | active\n(max_connections = 100)",
      "kubectl get pods": "NAME            READY  STATUS   RESTARTS\napi-7c9-abc     1/1    Running  0\napi-7c9-def     1/1    Running  0\napi-7c9-ghi     1/1    Running  0\nworker-55-xyz   1/1    Running  0",
    },
    clues: ["kubectl logs api", "deploys", "psql -c 'select count(*), state from pg_stat_activity group by state'"],
    causes: [l("Verilənlər bazası serveri çöküb", "The database server crashed"), l("Yeni deploy-dakı kod bağlantını hovuza qaytarmır — bağlantı sızması hovuzu tükədib", "New deploy's code never returns connections to the pool — a connection leak exhausted it"), l("DDoS hücumu", "A DDoS attack"), l("Redis yaddaşı dolub", "Redis is out of memory")],
    cause: 1,
    actions: [
      { text: l("api v2.14.0-ı əvvəlki versiyaya geri qaytar (rollback)", "Roll back api v2.14.0 to the previous version"), kind: "fix", result: l("Pod-lar yenidən başladı, bağlantılar azad olundu, xətalar 2 dəqiqəyə normal səviyyəyə düşdü.", "Pods restarted, connections were freed and errors dropped to normal within 2 minutes.") },
      { text: l("max_connections-u 10 000-ə qaldır", "Raise max_connections to 10,000"), kind: "harmful", result: l("Sızma davam etdi, Postgres hər bağlantı üçün yaddaş ayırır — server yaddaşı tükəndi və DB yenidən başladı.", "The leak continued; Postgres allocates memory per connection — the server ran out of memory and restarted.") },
      { text: l("Verilənlər bazasını yenidən başlat", "Restart the database"), kind: "harmful", result: l("Bütün servislər 3 dəqiqə tam dayandı; sızma bir neçə dəqiqəyə yenidən başladı.", "Every service was fully down for 3 minutes; the leak came back minutes later.") },
      { text: l("Status səhifəsində istifadəçiləri məlumatlandır", "Inform users on the status page"), kind: "neutral", result: l("Yaxşı ünsiyyətdir, amma problemi həll etmir.", "Good communication, but it doesn't fix anything.") },
    ],
    lesson: l("Deploy-dan sonra başlayan problemdə ilk sual: 'nə dəyişdi?'. Bağlantını həmişə finally blokunda qaytar və hovuz metriklərinə xəbərdarlıq qur.", "When a problem starts after a deploy, first ask 'what changed?'. Always release connections in a finally block and alert on pool metrics."),
  },
  {
    id: "oom",
    title: l("Fon tapşırıqları gecikir", "Background jobs are delayed"),
    severity: "SEV2", level: 1,
    alert: "Alertmanager: JobQueueLag worker lag > 15m",
    startedAt: "09:20",
    services: svc("ok", "ok", "ok", "warn"),
    flow: FLOW,
    metrics: [M.mem(300, 1024, 6), { id: "lag", name: l("Növbə gecikməsi", "Queue lag"), unit: "min", base: 0.2, peak: 18, at: 22, threshold: 5 }, M.cpu(l("Worker CPU", "Worker CPU"), 30, 55)],
    logs: [
      { t: "08:05", svc: "deploy", level: "INFO", msg: "worker v1.9.0 rolled out" },
      { t: "09:02", svc: "k8s", level: "WARN", msg: "worker-66-a Back-off restarting failed container" },
      { t: "09:15", svc: "worker", level: "INFO", msg: "starting worker, loading image cache…" },
      { t: "09:19", svc: "k8s", level: "WARN", msg: "worker-66-a Back-off restarting failed container" },
    ],
    outputs: {
      "kubectl get pods": "NAME            READY  STATUS            RESTARTS\napi-7c9-abc     1/1    Running           0\nworker-66-a     0/1    CrashLoopBackOff  14\nworker-66-b     1/1    Running           11",
      "kubectl describe pod worker": "Last State:  Terminated\n  Reason:    OOMKilled\n  Exit Code: 137\nLimits:      memory: 1Gi\nEvents:      Container worker exceeded memory limit (1024Mi) — killed",
      "kubectl logs worker": "09:15:02 INFO thumbnail cache size=12 400 items (~880 MB)\n09:15:40 INFO thumbnail cache size=13 900 items (~990 MB)\n# imageCache = new Map()  // v1.9.0: no max size, no eviction",
      "deploys": "08:05  worker  v1.9.0  \"Cache thumbnails in memory for speed\"  by dev-lee\n13:41 (yesterday) api v2.13.2 \"Fix typo\"",
      "free -m": "              total   used   free\nMem:           7982   6120   1862",
    },
    clues: ["kubectl get pods", "kubectl describe pod worker", "kubectl logs worker"],
    causes: [l("Növbə serveri çöküb", "The queue server crashed"), l("Yeni versiyadakı limitsiz yaddaş keşi worker-i yaddaş limitindən keçirir və o, OOMKilled olur", "An unbounded in-memory cache in the new version pushes the worker past its memory limit and it gets OOMKilled"), l("CPU çatışmır", "Not enough CPU"), l("Şəbəkə problemi", "A network problem")],
    cause: 1,
    actions: [
      { text: l("worker v1.9.0-ı geri qaytar, sonra keşə ölçü limiti (LRU) əlavə et", "Roll back worker v1.9.0, then add a size limit (LRU) to the cache"), kind: "fix", result: l("Pod-lar sabitləşdi, növbə 20 dəqiqəyə boşaldı.", "Pods stabilised and the queue drained in 20 minutes.") },
      { text: l("Yaddaş xəbərdarlıqlarını söndür", "Silence the memory alerts"), kind: "harmful", result: l("Problem gizləndi, amma tapşırıqlar işlənmir — müştərilər e-poçtları almır.", "The problem was hidden, but jobs aren't processed — customers get no emails.") },
      { text: l("Yaddaş limitini 1 Gi-dən 1.5 Gi-yə qaldır (müvəqqəti)", "Raise the memory limit from 1Gi to 1.5Gi (temporary)"), kind: "neutral", result: l("Bir neçə saat qazandırır, amma limitsiz keş yenə dolacaq.", "It buys a few hours, but an unbounded cache will fill again.") },
    ],
    lesson: l("Exit code 137 / OOMKilled = yaddaş limiti. Yaddaşda keş həmişə ölçü limiti və çıxarma siyasəti ilə olmalıdır.", "Exit code 137 / OOMKilled means the memory limit. An in-memory cache always needs a size limit and an eviction policy."),
  },
  {
    id: "disk",
    title: l("Sifarişlər saxlanılmır", "Orders are not being saved"),
    severity: "SEV1", level: 2,
    alert: "Datadog: api write errors > 50/min (orders)",
    startedAt: "03:12",
    services: svc("warn", "down", "ok", "ok"),
    flow: FLOW,
    metrics: [{ id: "disk", name: l("DB disk istifadəsi", "DB disk usage"), unit: "%", base: 62, peak: 100, at: 4, threshold: 90 }, M.err(0.2, 31, 30), M.lat(150, 300)],
    logs: [
      { t: "02:40", svc: "db", level: "WARN", msg: "could not write to log file: retrying" },
      { t: "03:11", svc: "db", level: "ERROR", msg: "PANIC: could not write to file \"pg_wal/xlogtemp.1123\": No space left on device" },
      { t: "03:12", svc: "api", level: "ERROR", msg: "POST /orders 500 — connection terminated unexpectedly" },
    ],
    outputs: {
      "df -h": "Filesystem  Size  Used Avail Use% Mounted on\n/dev/nvme1  200G  200G    0  100% /\n/dev/nvme2  500G  210G  290G  42% /backups",
      "du -sh /var/log/*": "142G  /var/log/postgresql\n 0.3G  /var/log/nginx\n 0.1G  /var/log/syslog",
      "kubectl logs api": "03:12:01 ERROR POST /orders 500 — connection terminated unexpectedly\n03:12:04 ERROR POST /orders 500 — the database system is in recovery mode",
      "psql -c 'select count(*), state from pg_stat_activity group by state'": "psql: error: FATAL: the database system is in recovery mode",
      "deploys": "yesterday 18:20  db-config  \"log_min_duration_statement = 0, log_statement = 'all' (debugging slow report)\"  by dev-ana",
    },
    clues: ["df -h", "du -sh /var/log/*", "deploys"],
    causes: [l("Kimsə bazanı silib", "Someone deleted the database"), l("Sazlama üçün açılmış 'bütün sorğuları logla' rejimi diski doldurub; Postgres WAL yaza bilmir", "A debug 'log every statement' setting filled the disk; Postgres can't write its WAL"), l("Yedəkləmə diski dolub", "The backup disk is full"), l("API yaddaş sızması", "API memory leak")],
    cause: 1,
    actions: [
      { text: l("Köhnə Postgres loglarını sıxıb /backups diskinə köçür, log_statement-i 'none'-a qaytar, bazanı başlat", "Compress and move old Postgres logs to /backups, set log_statement back to 'none', start the database"), kind: "fix", result: l("140 GB boşaldı, Postgres bərpa rejimindən çıxdı, yazılar bərpa olundu.", "140 GB freed, Postgres left recovery mode, writes resumed.") },
      { text: l("pg_wal qovluğunu silərək yer aç", "Free space by deleting the pg_wal folder"), kind: "harmful", result: l("WAL faylları bazanın tranzaksiya jurnalıdır — silinməsi məlumat itkisinə və korlanmış bazaya gətirdi.", "WAL files are the database's transaction journal — deleting them caused data loss and a corrupted database.") },
      { text: l("API pod-larını yenidən başlat", "Restart the API pods"), kind: "neutral", result: l("Heç nə dəyişmədi — problem bazanın diskindədir.", "Nothing changed — the problem is on the database disk.") },
    ],
    lesson: l("'No space left on device' gördükdə əvvəl nəyin yer tutduğunu tap (du). Bazanın daxili fayllarını (WAL) heç vaxt əl ilə silmə. Disk 80%-ə çatanda xəbərdarlıq qur.", "On 'No space left on device', first find what uses the space (du). Never delete database internals (WAL) by hand. Alert at 80% disk."),
  },
  {
    id: "tls",
    title: l("Mobil tətbiq serverə qoşula bilmir", "Mobile app can't reach the server"),
    severity: "SEV1", level: 2,
    alert: "Synthetic check: https://api.shop.local/health FAILED (TLS)",
    startedAt: "00:03",
    services: svc("ok", "ok", "ok", "ok", "warn"),
    flow: FLOW,
    metrics: [{ id: "req", name: l("Sorğu sayı / dəq", "Requests / min"), unit: "", base: 1200, peak: 40, at: 25, threshold: 300 }, M.err(0.2, 0.2), M.lat(160, 160)],
    logs: [
      { t: "00:00", svc: "lb", level: "WARN", msg: "SSL_do_handshake() failed: certificate has expired" },
      { t: "00:01", svc: "lb", level: "WARN", msg: "client 10.2.4.8 alert 45 (certificate expired)" },
    ],
    outputs: {
      "status": "",
      "curl -v https://api.shop.local/health": "* Server certificate:\n*  subject: CN=api.shop.local\n*  expire date: Nov 29 00:00:00 2026 GMT\n* SSL certificate problem: certificate has expired\ncurl: (60) SSL certificate problem",
      "openssl s_client -connect api.shop.local:443": "notBefore=Aug 31 00:00:00 2026 GMT\nnotAfter=Nov 29 00:00:00 2026 GMT\nVerify return code: 10 (certificate has expired)",
      "journalctl -u certbot --since yesterday": "Nov 28 03:00 certbot: Attempting renewal of api.shop.local\nNov 28 03:00 certbot: Challenge failed: DNS problem: NXDOMAIN looking up TXT for _acme-challenge.api.shop.local\nNov 28 03:00 certbot: renewal failed (attempt 30 of 30 since Oct 30)",
      "kubectl logs api": "00:02:11 INFO GET /health 200 (internal)\n# API itself is healthy — but almost no external traffic arrives",
    },
    clues: ["curl -v https://api.shop.local/health", "openssl s_client -connect api.shop.local:443", "journalctl -u certbot --since yesterday"],
    causes: [l("API servisi çöküb", "The API service crashed"), l("TLS sertifikatının vaxtı bitib; avtomatik yeniləmə bir aydır DNS problemi səbəbilə uğursuz olurdu", "The TLS certificate expired; auto-renewal had been failing for a month due to a DNS problem"), l("Mobil tətbiqdə bug", "A bug in the mobile app"), l("Load balancer yüklənib", "The load balancer is overloaded")],
    cause: 1,
    actions: [
      { text: l("DNS TXT qeydini düzəlt, sertifikatı yenilə və load balancer-i yenidən yüklə (reload)", "Fix the DNS TXT record, renew the certificate and reload the load balancer"), kind: "fix", result: l("Yeni sertifikat 90 gün etibarlıdır, trafik dərhal qayıtdı.", "The new certificate is valid for 90 days and traffic came back at once.") },
      { text: l("Mobil tətbiqdə sertifikat yoxlanmasını söndürən yeniləmə buraxmaq", "Ship an app update that disables certificate verification"), kind: "harmful", result: l("Bütün istifadəçilər 'man-in-the-middle' hücumlarına açıq qaldı — ciddi təhlükəsizlik insidenti.", "Every user became open to man-in-the-middle attacks — a serious security incident.") },
      { text: l("API-ni HTTP-yə (TLS-siz) keçirmək", "Switch the API to plain HTTP"), kind: "harmful", result: l("Parollar və tokenlər açıq mətnlə ötürülür.", "Passwords and tokens now travel in plain text.") },
    ],
    lesson: l("Sertifikatın bitməsini 30, 14 və 7 gün əvvəl izləyən xəbərdarlıq qur — avtomatik yeniləmənin uğursuzluğu səssiz olur.", "Alert on certificate expiry 30, 14 and 7 days ahead — auto-renewal failures are silent."),
  },
  {
    id: "stampede",
    title: l("Redis yenidən başladıqdan sonra sayt çökür", "Site collapses after a Redis restart"),
    severity: "SEV1", level: 3,
    alert: "PagerDuty: db CPU > 95% for 5m; api p95 > 4s",
    startedAt: "19:31",
    services: svc("warn", "warn", "ok", "ok"),
    flow: FLOW,
    metrics: [M.cpu(l("DB CPU", "DB CPU"), 35, 99, 14), M.lat(120, 4800, 14), { id: "hit", name: l("Keş hit faizi", "Cache hit rate"), unit: "%", base: 96, peak: 3, at: 13, threshold: 50 }],
    logs: [
      { t: "19:25", svc: "ops", level: "INFO", msg: "redis restarted for minor version upgrade (maintenance)" },
      { t: "19:26", svc: "api", level: "WARN", msg: "cache miss product:* (x 14 211 in 60s)" },
      { t: "19:29", svc: "db", level: "WARN", msg: "duration: 6411 ms  statement: SELECT … FROM products p JOIN … (popular products)" },
    ],
    outputs: {
      "redis-cli info stats": "keyspace_hits:1022\nkeyspace_misses:388114\nused_memory_human:48M   # was 6.1G before restart (no persistence configured)",
      "top": "PID   USER      %CPU  COMMAND\n2211  postgres  98.0  postgres: SELECT … popular products\n2212  postgres  97.4  postgres: SELECT … popular products\n2215  postgres  96.9  postgres: SELECT … popular products",
      "psql -c 'select query, mean_ms from slow_queries limit 3'": "query                                 | calls/min | mean_ms\nSELECT … popular products (homepage)  |    9 800 |   6 400\nSELECT … product by id                |   42 000 |     380",
      "kubectl logs api": "19:30:01 WARN cache miss product:123 → loading from db\n19:30:01 WARN cache miss product:123 → loading from db\n19:30:01 WARN cache miss product:123 → loading from db  (x 900 concurrent for the same key)",
      "psql -c 'select count(*), state from pg_stat_activity group by state'": " count | state\n    88 | active\n     4 | idle",
    },
    clues: ["redis-cli info stats", "kubectl logs api", "top"],
    causes: [l("Postgres versiyası köhnədir", "Postgres is outdated"), l("Keş boş başladı və minlərlə sorğu eyni açarı eyni anda bazadan yükləyir (cache stampede)", "The cache started empty and thousands of requests load the same key from the DB at once (cache stampede)"), l("Redis çöküb və işləmir", "Redis crashed and is not running"), l("Bot trafiki", "Bot traffic")],
    cause: 1,
    actions: [
      { text: l("Eyni açar üçün sorğuları birləşdir (single-flight/kilid), populyar məhsulları tədricən keşə yüklə, ana səhifəyə qısa müddətli rate limit qoy", "Coalesce requests per key (single-flight/lock), warm popular products gradually, and briefly rate-limit the homepage"), kind: "fix", result: l("DB CPU 40%-ə düşdü, keş hit faizi 10 dəqiqəyə 90%-dən yuxarı qalxdı.", "DB CPU fell to 40% and the hit rate climbed above 90% within 10 minutes.") },
      { text: l("Redis-i yenidən başlat", "Restart Redis again"), kind: "harmful", result: l("Keş yenidən boşaldı — stampede təkrarlandı.", "The cache emptied again and the stampede repeated.") },
      { text: l("DB serverini daha güclü maşına köçür (miqrasiya)", "Migrate the database to a bigger machine"), kind: "neutral", result: l("Saatlar çəkir və köçürmə zamanı əlavə dayanma olur.", "It takes hours and adds downtime during the move.") },
    ],
    lesson: l("Keşə arxalanan sistemlərdə soyuq başlanğıcı planla: single-flight, TTL-lərə təsadüfi əlavə (jitter), keşin isidilməsi və Redis üçün persistence.", "Plan for cold starts in cache-backed systems: single-flight, randomised TTL jitter, cache warming and Redis persistence."),
  },
  {
    id: "index",
    title: l("Ödəniş səhifəsi çox yavaşdır", "Checkout is very slow"),
    severity: "SEV2", level: 3,
    alert: "Apdex checkout < 0.5",
    startedAt: "11:15",
    services: svc("warn", "warn", "ok", "ok"),
    flow: FLOW,
    metrics: [M.lat(140, 3900, 10), M.cpu(l("DB CPU", "DB CPU"), 30, 78, 10), M.err(0.1, 1.4, 10)],
    logs: [
      { t: "10:50", svc: "deploy", level: "INFO", msg: "migration 2026_11_29_orders_cleanup applied" },
      { t: "11:02", svc: "db", level: "WARN", msg: "duration: 2987 ms statement: SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 20" },
    ],
    outputs: {
      "deploys": "10:50  db-migration  2026_11_29_orders_cleanup  \"Drop unused columns and indexes\"  by dev-tom",
      "psql -c 'select query, mean_ms from slow_queries limit 3'": "SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 20 | 2 950 ms\n(EXPLAIN: Seq Scan on orders (rows=18 400 000) Filter: customer_id = 4411)",
      "psql -c '\\d orders'": "Table \"public.orders\"\n id          | bigint\n customer_id | bigint\n created_at  | timestamptz\n total_cents | integer\nIndexes:\n  \"orders_pkey\" PRIMARY KEY (id)\n# idx_orders_customer_created was dropped by migration 2026_11_29_orders_cleanup",
      "kubectl logs api": "11:14:02 WARN slow request GET /checkout/history 3112ms\n11:14:03 WARN slow request GET /checkout 2890ms",
    },
    clues: ["deploys", "psql -c 'select query, mean_ms from slow_queries limit 3'", "psql -c '\\d orders'"],
    causes: [l("Şəbəkə gecikməsi", "Network latency"), l("Miqrasiya 'istifadə olunmayan' sanılan indeksi silib; sorğu indi 18 milyon sətri tam skan edir", "A migration dropped an index it thought was unused; the query now scans 18 million rows"), l("Ödəniş provayderi yavaşdır", "The payment provider is slow"), l("Redis yavaşdır", "Redis is slow")],
    cause: 1,
    actions: [
      { text: l("İndeksi CREATE INDEX CONCURRENTLY ilə yenidən yarat", "Recreate the index with CREATE INDEX CONCURRENTLY"), kind: "fix", result: l("İndeks cədvəli kilidləmədən 6 dəqiqəyə quruldu, gecikmə 140 ms-ə qayıtdı.", "The index built in 6 minutes without locking the table; latency returned to 140 ms.") },
      { text: l("Pik saatda VACUUM FULL orders işlət", "Run VACUUM FULL orders at peak time"), kind: "harmful", result: l("VACUUM FULL cədvəli tam kilidləyir — ödənişlər 20 dəqiqə tam dayandı.", "VACUUM FULL locks the whole table — checkout stopped completely for 20 minutes.") },
      { text: l("Adi CREATE INDEX (CONCURRENTLY olmadan)", "Plain CREATE INDEX (without CONCURRENTLY)"), kind: "neutral", result: l("İşləyir, amma quruluş zamanı yazılar bloklanır.", "It works, but writes are blocked while it builds.") },
    ],
    lesson: l("İndeksi silməzdən əvvəl istifadəsini (pg_stat_user_indexes) uzun müddət yoxla. Böyük cədvəllərdə indeksi CONCURRENTLY ilə yarat.", "Before dropping an index, check its usage (pg_stat_user_indexes) over a long period. On large tables, build indexes CONCURRENTLY."),
  },
];

for (const s of SCENARIOS) s.outputs.status ||= statusOut(s.services);
export const NORMAL = "(nothing unusual)";

/** Deterministic metric series: baseline with noise, then a ramp to the peak after `at`. */
export function series(m: Metric, points = 40, seed = 1): number[] {
  let x = seed * 9301 + m.base;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280 - 0.5);
  return Array.from({ length: points }, (_, i) => {
    const k = i < m.at ? 0 : Math.min(1, (i - m.at) / 6);
    const v = m.base + (m.peak - m.base) * k;
    const r = Math.max(0, v + rnd() * (m.noise ?? Math.max(m.base, m.peak) * 0.04));
    return r >= 50 ? Math.round(r) : +r.toFixed(1);
  });
}

export function runCommand(s: Scenario, cmd: string): { known: boolean; cost: number; output: string; clue: boolean } {
  const c = cmd.trim().replace(/\s+/g, " ");
  const known = COMMANDS[c];
  if (!known) return { known: false, cost: 0, output: "", clue: false };
  return { known: true, cost: known.cost, output: s.outputs[c] ?? NORMAL, clue: s.clues.includes(c) };
}

export interface Outcome { cause: boolean; fixed: boolean; harmful: number; minutes: number; clues: number; report: number }
export function score(_s: Scenario, o: Outcome) {
  const time = Math.max(0, 20 - Math.max(0, o.minutes - 10));
  const total = (o.cause ? 30 : 0) + (o.fixed ? 25 : 0) - o.harmful * 15 + time + Math.min(10, o.clues * 4) + Math.round(o.report * 15);
  return Math.max(0, Math.min(100, total));
}
