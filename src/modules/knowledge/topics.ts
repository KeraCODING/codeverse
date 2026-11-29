// The knowledge graph: topics (concepts, languages, technologies, fields) and how they relate.
// "prereq" edges point from what you should learn first to what builds on it.
import type { L } from "../../content/types";
import { l } from "../../content/l";

export type TopicKind = "concept" | "language" | "technology" | "field";
export type Galaxy = "foundations" | "web" | "backend" | "data" | "mobile" | "systems" | "infra" | "games";

export interface Topic {
  id: string;
  name: string;
  kind: TopicKind;
  galaxy: Galaxy;
  level: 1 | 2 | 3 | 4; // difficulty
  desc: L;
  href?: string;
  /** Catalog language whose lessons/handbook count as progress for this topic. */
  lang?: string;
}

const T = (id: string, name: string, kind: TopicKind, galaxy: Galaxy, level: Topic["level"], az: string, en: string, href?: string, lang?: string): Topic => ({ id, name, kind, galaxy, level, desc: l(az, en), href, lang });

export const TOPICS: Topic[] = [
  // foundations
  T("basics", "Programming basics", "concept", "foundations", 1, "Dəyişənlər, şərtlər, dövrlər, funksiyalar — hər dilin təməli.", "Variables, conditions, loops and functions — the base of every language.", "#/lessons"),
  T("git", "Git", "technology", "foundations", 1, "Versiya nəzarəti: commit, branch, merge, GitHub ilə komanda işi.", "Version control: commits, branches, merges and teamwork on GitHub.", "#/git"),
  T("cli", "Terminal & Bash", "language", "foundations", 1, "Əmr sətri ilə işləmək və işləri avtomatlaşdırmaq.", "Working on the command line and automating tasks.", "#/languages/bash", "bash"),
  T("ds", "Data structures", "concept", "foundations", 2, "Massiv, siyahı, stek, növbə, heş cədvəli, ağac, qraf.", "Arrays, lists, stacks, queues, hash tables, trees and graphs.", "#/algoviz"),
  T("algo", "Algorithms", "concept", "foundations", 2, "Sıralama, axtarış, rekursiya, DP, qraf alqoritmləri və Big-O.", "Sorting, searching, recursion, DP, graph algorithms and Big-O.", "#/algoviz"),
  T("oop", "OOP", "concept", "foundations", 2, "Siniflər, obyektlər, inkapsulyasiya, varislik, polimorfizm.", "Classes, objects, encapsulation, inheritance and polymorphism.", "#/languages/java/handbook/classes"),
  T("testing", "Testing", "concept", "foundations", 2, "Unit, inteqrasiya və e2e testlər; TDD.", "Unit, integration and end-to-end tests; TDD.", "#/breakcode"),
  T("math", "Math for programmers", "concept", "foundations", 2, "İkilik say sistemi, məntiq, xətti cəbr, ehtimal.", "Binary, logic, linear algebra and probability.", "#/mathphys"),
  T("compilers", "How compilers work", "concept", "foundations", 3, "Lexer, parser, AST, IR, optimallaşdırma, kod generasiyası.", "Lexers, parsers, ASTs, IR, optimisation and code generation.", "#/compiler"),
  T("python", "Python", "language", "foundations", 1, "Oxunaqlı, universal dil: avtomatlaşdırma, data, AI, backend.", "A readable, general-purpose language: automation, data, AI, backend.", "#/languages/python", "python"),
  // web
  T("html", "HTML", "language", "web", 1, "Veb səhifələrin quruluşu və semantikası.", "The structure and semantics of web pages.", "#/languages/html", "html"),
  T("css", "CSS", "language", "web", 1, "Görünüş: qutu modeli, Flexbox, Grid, responsiv dizayn.", "Presentation: box model, Flexbox, Grid, responsive design.", "#/languages/css", "css"),
  T("javascript", "JavaScript", "language", "web", 1, "Vebin proqramlaşdırma dili: DOM, hadisələr, asinxron kod.", "The programming language of the web: DOM, events, async code.", "#/languages/javascript", "javascript"),
  T("browser", "How browsers work", "concept", "web", 2, "DOM, CSSOM, render, layout, paint, event loop.", "DOM, CSSOM, rendering, layout, paint and the event loop.", "#/browser"),
  T("typescript", "TypeScript", "language", "web", 2, "JavaScript + tiplər: böyük layihələrdə təhlükəsizlik.", "JavaScript plus types: safety for large projects.", "#/languages/typescript", "typescript"),
  T("react", "React", "technology", "web", 2, "Komponentlərdən interfeys qurmaq.", "Building interfaces from components.", "#/frameworks/react"),
  T("vue", "Vue.js", "technology", "web", 2, "Reaktiv və asan öyrənilən UI freymvorku.", "A reactive, approachable UI framework.", "#/frameworks/vue"),
  T("angular", "Angular", "technology", "web", 3, "TypeScript əsaslı tam freymvork.", "A complete, TypeScript-based framework.", "#/frameworks/angular"),
  T("nextjs", "Next.js", "technology", "web", 3, "Server renderinqi və marşrutlaşdırma ilə React.", "React with server rendering and routing.", "#/frameworks/nextjs"),
  T("frontend", "Frontend development", "field", "web", 2, "İstifadəçinin gördüyü hissəni qurmaq.", "Building what users see.", "#/fields/frontend"),
  T("fullstack", "Full-stack development", "field", "web", 3, "Frontend + backend + baza + yerləşdirmə.", "Frontend + backend + database + deployment.", "#/fields/fullstack"),
  // backend
  T("http", "HTTP & REST", "concept", "backend", 2, "Sorğu-cavab, metodlar, status kodları, JSON API-lər.", "Requests and responses, methods, status codes, JSON APIs.", "#/apistudio"),
  T("sql", "SQL", "language", "backend", 1, "Relyasion verilənlər bazalarının dili.", "The language of relational databases.", "#/languages/sql", "sql"),
  T("dbdesign", "Database design", "concept", "backend", 3, "ERD, normallaşdırma, indekslər, tranzaksiyalar.", "ERDs, normalisation, indexes and transactions.", "#/dbstudio/designer"),
  T("postgresql", "PostgreSQL", "technology", "backend", 2, "Güclü açıq mənbəli relyasion baza.", "A powerful open-source relational database.", "#/frameworks/postgresql"),
  T("mongodb", "MongoDB", "technology", "backend", 2, "Sənəd yönümlü NoSQL baza.", "A document-oriented NoSQL database.", "#/dbstudio/nosql"),
  T("nodejs", "Node.js", "technology", "backend", 2, "Serverdə JavaScript.", "JavaScript on the server.", "#/frameworks/nodejs"),
  T("express", "Express", "technology", "backend", 2, "Node.js üçün minimal veb freymvork.", "A minimal web framework for Node.js.", "#/frameworks/express"),
  T("django", "Django", "technology", "backend", 3, "Hər şey daxil Python veb freymvorku.", "A batteries-included Python web framework.", "#/frameworks/django"),
  T("java", "Java", "language", "backend", 2, "Böyük müəssisə sistemləri və Android.", "Large enterprise systems and Android.", "#/languages/java", "java"),
  T("springboot", "Spring Boot", "technology", "backend", 3, "Java ilə mikroservislər və API-lər.", "Microservices and APIs in Java.", "#/frameworks/springboot"),
  T("csharp", "C#", "language", "backend", 2, ".NET ekosistemi: veb, masaüstü, oyun.", "The .NET ecosystem: web, desktop, games.", "#/languages/csharp", "csharp"),
  T("aspnet", "ASP.NET Core", "technology", "backend", 3, "Microsoft-un veb və API freymvorku.", "Microsoft's web and API framework.", "#/frameworks/aspnetcore"),
  T("go", "Go", "language", "backend", 2, "Sadə, sürətli, paralel backend dili.", "A simple, fast, concurrent backend language.", "#/languages/go", "go"),
  T("backend", "Backend development", "field", "backend", 3, "Server məntiqi, API-lər, bazalar.", "Server logic, APIs and databases.", "#/fields/backend"),
  T("architecture", "Software architecture", "field", "backend", 4, "Monolit, mikroservis, hadisə yönümlü sistemlər.", "Monoliths, microservices and event-driven systems.", "#/archbuilder"),
  T("security", "Security", "field", "backend", 3, "OWASP, autentifikasiya, şifrələmə, təhlükəsiz kod.", "OWASP, authentication, encryption and secure code.", "#/security"),
  // data
  T("numpy", "NumPy", "technology", "data", 2, "Python-da sürətli massiv hesablamaları.", "Fast array computing in Python.", "#/frameworks/numpy"),
  T("pandas", "pandas", "technology", "data", 2, "Cədvəl məlumatlarının təhlili.", "Analysing tabular data.", "#/frameworks/pandas"),
  T("r", "R", "language", "data", 2, "Statistika və data təhlili dili.", "A language for statistics and data analysis.", "#/languages/r", "r"),
  T("datascience", "Data science", "field", "data", 3, "Məlumatdan nəticə çıxarmaq: təhlil, vizuallaşdırma, statistika.", "Turning data into insight: analysis, visualisation, statistics.", "#/fields/datascience"),
  T("ml", "Machine learning", "field", "data", 3, "Məlumatdan öyrənən modellər.", "Models that learn from data.", "#/fields/ml"),
  T("sklearn", "scikit-learn", "technology", "data", 3, "Klassik ML alqoritmləri.", "Classic machine-learning algorithms.", "#/frameworks/sklearn"),
  T("pytorch", "PyTorch", "technology", "data", 4, "Dərin öyrənmə freymvorku.", "A deep-learning framework.", "#/frameworks/pytorch"),
  T("ai", "Artificial intelligence", "field", "data", 4, "Dərin öyrənmə, dil modelləri, kompüter görməsi.", "Deep learning, language models and computer vision.", "#/fields/ai"),
  // mobile
  T("kotlin", "Kotlin", "language", "mobile", 2, "Android-in rəsmi dili.", "Android's official language.", "#/languages/kotlin", "kotlin"),
  T("swift", "Swift", "language", "mobile", 2, "Apple platformalarının dili.", "The language of Apple platforms.", "#/languages/swift", "swift"),
  T("dart", "Dart", "language", "mobile", 2, "Flutter-in dili.", "Flutter's language.", "#/languages/dart", "dart"),
  T("flutter", "Flutter", "technology", "mobile", 3, "Bir kodla Android, iOS, veb, masaüstü.", "One codebase for Android, iOS, web and desktop.", "#/frameworks/flutter"),
  T("reactnative", "React Native", "technology", "mobile", 3, "React ilə yerli mobil tətbiqlər.", "Native mobile apps with React.", "#/frameworks/reactnative"),
  T("mobile", "Mobile development", "field", "mobile", 3, "Android və iOS tətbiqləri.", "Android and iOS apps.", "#/fields/mobile"),
  // systems
  T("c", "C", "language", "systems", 3, "Yaddaşa birbaşa nəzarət: əməliyyat sistemləri, embedded.", "Direct memory control: operating systems and embedded.", "#/languages/c", "c"),
  T("cpp", "C++", "language", "systems", 3, "Yüksək performans: oyunlar, mühərriklər, brauzerlər.", "High performance: games, engines and browsers.", "#/languages/cpp", "cpp"),
  T("rust", "Rust", "language", "systems", 4, "Zibil toplayıcısız yaddaş təhlükəsizliyi.", "Memory safety without a garbage collector.", "#/languages/rust", "rust"),
  T("asm", "Assembly", "language", "systems", 4, "Prosessorun dili: registrlər, stek, yaddaş.", "The processor's language: registers, stack, memory.", "#/languages/assembly", "assembly"),
  T("os", "Operating systems", "field", "systems", 4, "Proseslər, yaddaş, fayl sistemləri, planlaşdırma.", "Processes, memory, file systems and scheduling.", "#/fields/os"),
  T("networking", "Networking", "field", "systems", 3, "TCP/IP, DNS, HTTP, şəbəkə təhlükəsizliyi.", "TCP/IP, DNS, HTTP and network security.", "#/fields/networking"),
  T("embedded", "Embedded systems", "field", "systems", 4, "Mikrokontrollerlər və real vaxt sistemləri.", "Microcontrollers and real-time systems.", "#/fields/embedded"),
  T("tauri", "Tauri", "technology", "systems", 3, "Rust + veb texnologiyaları ilə yüngül masaüstü tətbiqlər.", "Lightweight desktop apps with Rust and web tech.", "#/frameworks/tauri"),
  // infra
  T("linux", "Linux", "concept", "infra", 2, "Serverlərin əməliyyat sistemi.", "The operating system of servers.", "#/fields/devops"),
  T("docker", "Docker", "technology", "infra", 2, "Tətbiqləri konteynerlərdə paketləmək.", "Packaging apps in containers.", "#/frameworks/docker"),
  T("kubernetes", "Kubernetes", "technology", "infra", 4, "Konteynerləri miqyasda idarə etmək.", "Running containers at scale.", "#/frameworks/kubernetes"),
  T("redis", "Redis", "technology", "infra", 2, "Yaddaşda keş və növbələr.", "In-memory caching and queues.", "#/dbstudio/nosql"),
  T("cicd", "CI/CD", "concept", "infra", 3, "Avtomatik test, build və yerləşdirmə.", "Automated testing, building and deployment.", "#/animations/build"),
  T("cloud", "Cloud", "field", "infra", 3, "AWS, Azure, GCP: serverlər, saxlama, şəbəkə.", "AWS, Azure, GCP: compute, storage and networking.", "#/fields/cloud"),
  T("devops", "DevOps", "field", "infra", 4, "İnkişaf və istismarın birləşməsi: avtomatlaşdırma, monitorinq.", "Uniting development and operations: automation and monitoring.", "#/fields/devops"),
  T("sre", "Incident response", "concept", "infra", 4, "Loqlar, metriklər, kök səbəb təhlili.", "Logs, metrics and root-cause analysis.", "#/incidents"),
  // games
  T("unity", "Unity", "technology", "games", 3, "C# ilə 2D/3D oyun mühərriki.", "A 2D/3D game engine using C#.", "#/frameworks/unity"),
  T("unreal", "Unreal Engine", "technology", "games", 4, "C++ ilə AAA səviyyəli oyun mühərriki.", "An AAA game engine using C++.", "#/frameworks/unreal"),
  T("gamephysics", "Game physics", "concept", "games", 3, "Vektorlar, toqquşmalar, inteqrasiya.", "Vectors, collisions and integration.", "#/mathphys"),
  T("gamedev", "Game development", "field", "games", 3, "Oyun dizaynı, mühərriklər, qrafika.", "Game design, engines and graphics.", "#/fields/gamedev"),
];

export type Rel = "prereq" | "related";
export const EDGES: [string, string, Rel][] = [
  ["basics", "python", "prereq"], ["basics", "javascript", "prereq"], ["basics", "ds", "prereq"], ["ds", "algo", "prereq"], ["basics", "oop", "prereq"], ["basics", "testing", "prereq"], ["basics", "cli", "related"], ["cli", "git", "prereq"],
  ["html", "css", "prereq"], ["css", "javascript", "prereq"], ["html", "browser", "prereq"], ["javascript", "browser", "prereq"], ["javascript", "typescript", "prereq"], ["typescript", "react", "prereq"], ["javascript", "react", "prereq"], ["javascript", "vue", "prereq"], ["typescript", "angular", "prereq"], ["react", "nextjs", "prereq"], ["react", "frontend", "prereq"], ["git", "frontend", "prereq"],
  ["javascript", "nodejs", "prereq"], ["http", "express", "prereq"], ["nodejs", "express", "prereq"], ["basics", "http", "prereq"], ["sql", "dbdesign", "prereq"], ["sql", "postgresql", "prereq"], ["dbdesign", "postgresql", "related"], ["python", "django", "prereq"], ["http", "django", "prereq"], ["oop", "java", "prereq"], ["java", "springboot", "prereq"], ["oop", "csharp", "prereq"], ["csharp", "aspnet", "prereq"], ["http", "aspnet", "prereq"], ["basics", "go", "prereq"],
  ["express", "backend", "prereq"], ["postgresql", "backend", "prereq"], ["http", "backend", "prereq"], ["git", "backend", "prereq"], ["frontend", "fullstack", "prereq"], ["backend", "fullstack", "prereq"], ["nextjs", "fullstack", "related"], ["backend", "architecture", "prereq"], ["http", "security", "prereq"], ["backend", "security", "related"], ["mongodb", "backend", "related"], ["redis", "architecture", "related"],
  ["python", "numpy", "prereq"], ["numpy", "pandas", "prereq"], ["math", "datascience", "prereq"], ["pandas", "datascience", "prereq"], ["sql", "datascience", "prereq"], ["r", "datascience", "related"], ["datascience", "ml", "prereq"], ["ml", "sklearn", "prereq"], ["ml", "pytorch", "prereq"], ["pytorch", "ai", "prereq"], ["math", "ml", "prereq"],
  ["oop", "kotlin", "prereq"], ["oop", "swift", "prereq"], ["oop", "dart", "prereq"], ["dart", "flutter", "prereq"], ["react", "reactnative", "prereq"], ["kotlin", "mobile", "prereq"], ["swift", "mobile", "prereq"], ["flutter", "mobile", "related"], ["http", "mobile", "prereq"],
  ["basics", "c", "prereq"], ["c", "cpp", "prereq"], ["c", "asm", "related"], ["cpp", "rust", "related"], ["ds", "rust", "prereq"], ["c", "os", "prereq"], ["asm", "os", "related"], ["algo", "compilers", "prereq"], ["c", "compilers", "related"], ["os", "networking", "related"], ["c", "embedded", "prereq"], ["rust", "tauri", "prereq"], ["javascript", "tauri", "prereq"], ["http", "networking", "related"],
  ["cli", "linux", "prereq"], ["linux", "docker", "prereq"], ["docker", "kubernetes", "prereq"], ["git", "cicd", "prereq"], ["testing", "cicd", "prereq"], ["docker", "cicd", "related"], ["kubernetes", "cloud", "prereq"], ["networking", "cloud", "prereq"], ["cicd", "devops", "prereq"], ["cloud", "devops", "prereq"], ["devops", "sre", "related"], ["backend", "sre", "prereq"], ["redis", "backend", "related"],
  ["csharp", "unity", "prereq"], ["cpp", "unreal", "prereq"], ["math", "gamephysics", "prereq"], ["gamephysics", "gamedev", "prereq"], ["unity", "gamedev", "related"], ["unreal", "gamedev", "related"], ["oop", "gamedev", "prereq"],
];

export const topic = (id: string) => TOPICS.find((t) => t.id === id);
export const prereqsOf = (id: string) => EDGES.filter(([, b, r]) => b === id && r === "prereq").map(([a]) => a);
export const unlocksOf = (id: string) => EDGES.filter(([a, , r]) => a === id && r === "prereq").map(([, b]) => b);
export const relatedOf = (id: string) => EDGES.filter(([a, b, r]) => r === "related" && (a === id || b === id)).map(([a, b]) => (a === id ? b : a));

/** Every prerequisite (transitively) of a goal, ordered so each topic comes after its own prerequisites. */
export function learningPath(goal: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const p of prereqsOf(id)) visit(p);
    out.push(id);
  };
  visit(goal);
  return out;
}
