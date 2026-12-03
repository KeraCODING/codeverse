# GhostCoder

![GhostCoder](brand/marketing/github-banner-1600x400.png)

**Sadəcə kod yazma. Hər sətri başa düş.** — *Don't just write code. Understand every line.*

GhostCoder proqramlaşdırmanı sıfırdan peşəkar səviyyəyə qədər öyrənmək üçün yüngül, internetsiz işləyən
masaüstü proqramdır. İnterfeys dilləri: Azərbaycan (əsas), Türk, İngilis, Rus.

## Yüklə və quraşdır (Windows 10 / 11)

1. [**Releases**](https://github.com/knownns/codeverse/releases/latest) səhifəsindən
   `GhostCoder_1.1.0_x64-setup.exe` (quraşdırıcı) və ya `GhostCoder_1.1.0_x64-portable.exe` (quraşdırmadan işləyən) faylını yükləyin; internet olmadan işləyir.
2. Faylı işə salın. Administrator hüququ lazım deyil.
3. Windows "Windows protected your PC" (SmartScreen) desə: **More info → Run anyway**.
   Bu, quraşdırıcının hələ rəqəmsal imzası olmadığı üçündür.

Proqram iş masasında və Start menyusunda "GhostCoder" qısayolu yaradır. Silmək üçün:
Windows Parametrləri → Proqramlar → GhostCoder.

## Telefon (Android / iPhone)

`GhostCoder_<versiya>_android.apk` və `GhostCoder_<versiya>_ios_unsigned.ipa` da Releases səhifəsindədir.
Addım-addım quraşdırma (Android: APK; iPhone: Sideloadly ilə öz Apple ID-n): **[docs/MOBILE.md](docs/MOBILE.md)**.
Telefonda öyrənmə, kod laboratoriyası, redaktor, Docs Vault və AI işləyir; terminal, build və Git yalnız kompüterdədir.

## Nələr var

- **Ghost Code Studio** — Visual Studio tipli kod redaktoru: fayl ağacı, tablar, bölünmüş ekran, 17 dil üçün rəngləmə, axtarış/əvəzetmə, daxili terminal (PowerShell, CMD, WSL/Kali), build/test/paketləmə, Git paneli
- **VS Code üslubu:** Ctrl+P ilə fayl, Ctrl+Shift+P komandalar, naviqasiya zolağı, struktur paneli, formatlama (Shift+Alt+F), minimap, iş düzənləri
- **Ghost Agents + Agent Observatory, Docs Vault, Contract Radar, Data Journey, Network Simulator, Upgrade Theater, State Matrix, Blackbox, qısayol redaktoru**
- **Ghost Mentor (Ctrl+J)** — öyrədən AI köməkçi: Ollama ilə internetsiz və ya öz API açarınla (OpenAI, Anthropic, Gemini)
- **Project Factory, Developer Utilities, Ghost Lab, Reverse Engineering Studio, Visual Timeline, Theme Creator, Mini HUD, Ghost Pulse, canlı panel vidjetləri, ehtiyat nüsxə/bərpa, yeniləmə yoxlanışı**
- **AI İdarəetmə Mərkəzi** — kompüterdəki AI proqramlarını, CLI agentlərini və lokal modelləri tapır və işə salır; Ollama modellərini yükləyir/silir; CPU/RAM; agent rollarına model təyini
- **Cyber interfeys** — qara/bənövşəyi GhostCoder teması, 4 səviyyəli animasiya ayarı, Öyrən / Qur / Analiz iş rejimləri
- **Proqramlaşdırma dilləri, inkişaf sahələri, freymvorklar** — 33 dil, 27 sahə, 47 texnologiya
- **Dərslər** — sətir-sətir izah, tipik səhvlər, avtomatik yoxlanan tapşırıqlar və bilik yoxlaması
- **Kod laboratoriyası** — JavaScript, TypeScript, Python 3, SQL və HTML/CSS canlı önizləmə; hamısı təhlükəsiz, təcrid olunmuş mühitdə, internetsiz
- **Əmr paneli (Ctrl+K)** — istənilən bölməyə, dərsə və əmrə klaviaturadan keçid
- **Ağıllı kod izahı, Universal axtarış, Xəta tərcüməçisi, Dillərin müqayisəsi**
- **İnteraktiv öyrənmə** — çağırışlar, xəta tapma, nəticəni təxmin et
- **Qeydlərim, Kod kitabxanası, Kartlar (aralıqlı təkrar), Yol xəritəsi, Layihə mərkəzi**
- **Qısa bələdçilər, Git və GitHub, Git vizualizatoru, Vizual öyrənmə**
- **Kibertəhlükəsizlik akademiyası** — müdafiə yönümlü, təhsil məqsədli
- **Vizual laboratoriyalar** — Alqoritm vizualizatoru, Animasiya mühərriki, Kompilyatorun içi, Brauzerin içi, Bilik qrafı, Texnologiya qalaktikası, Arxitektura vizualizatoru, Canlı arxitektura qurucusu, Proqramlaşdırmanın fizikası
- **Praktika** — Kod oxuma, Kodu sındır, "Nə olar əgər", Verilənlər bazası studiyası, API studiyası, Proqram şirkəti simulyatoru, İnsident simulyatoru
- **Komanda iş sahəsi** — komandalar, rollar və icazələr, lövhələr, müzakirələr, paylaşılan sənəd və kod (JSON ilə paylaşma və birləşdirmə)
- **Sevimlilər, son fəaliyyət, bildirişlər, klaviatura qısayolları (?), profil**

Bütün məlumatlar yalnız sizin kompüterinizdə saxlanılır.

## Developers

```
npm install
npm run dev          # web version at http://localhost:1420
npm test             # unit tests
npm run tauri dev    # desktop window (needs Rust + MSVC build tools)
npm run tauri build  # release exe + NSIS installer
```

If the project path is very long, set a short Cargo target dir first, e.g.
`$env:CARGO_TARGET_DIR = "$env:LOCALAPPDATA\cvt"`.

Stack: Tauri 2 (Rust) · React 19 · TypeScript · Vite · SQLite · CodeMirror 6.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/STATUS.md](docs/STATUS.md).
