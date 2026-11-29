import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "css",
  "codeLang": "css",
  "intro": {
    "az": "CSS səhifənin geyimi və mebelidir: rəng, ölçü, şrift və elementlərin yerləşməsi. Bu dərslik seçicilərdən başlayıb qutu modelinə, Flexbox və Grid düzülüşünə, responsiv dizayna, animasiyalara və dəyişənlərə qədər hamısını əhatə edir. Nümunələri Kod laboratoriyasındakı \"HTML + CSS + JS\" önizləməsində sınayın."
  },
  "chapters": [
    {
      "id": "selectors",
      "title": {
        "az": "Seçicilər və qaydalar"
      },
      "simple": {
        "az": "CSS qaydası ünvanlı tapşırıqdır: \"bütün başlıqlar (kimə) göy rəngdə olsun (nə)\". Seçici kimə aid olduğunu, `{ }` içindəki xüsusiyyətlər isə nə edilməli olduğunu deyir."
      },
      "points": [
        {
          "az": "`p` — bütün `<p>` teqləri; `.kart` — `class=\"kart\"` olanlar; `#menyu` — `id=\"menyu\"` olan element."
        },
        {
          "az": "`nav a` — `nav` içindəki bütün keçidlər; `ul > li` — yalnız birbaşa uşaqlar."
        },
        {
          "az": "Psevdo-siniflər vəziyyəti seçir: `a:hover` (üzərinə gələndə), `input:focus`, `li:first-child`."
        },
        {
          "az": "Eyni elementə bir neçə qayda düşərsə, daha spesifik seçici qalib gəlir: `#id` > `.class` > teq."
        }
      ],
      "code": "/* bütün abzaslar */\np {\n  color: #333;\n  line-height: 1.6;\n}\n\n/* class=\"kart\" olan elementlər */\n.kart {\n  border: 1px solid #ddd;\n}\n\n/* üzərinə gəldikdə keçidin rəngi */\nnav a:hover {\n  color: royalblue;\n}",
      "tip": {
        "az": "Stilləri əsasən class-larla yazın. `id` seçiciləri çox spesifikdir və sonradan dəyişməyi çətinləşdirir."
      }
    },
    {
      "id": "box-model",
      "title": {
        "az": "Qutu modeli"
      },
      "simple": {
        "az": "Hər element bir bağlamadır: içində məhsul (content), məhsulu qoruyan köpük (padding), qutunun divarı (border) və qutular arasındakı məsafə (margin). Elementin real ölçüsü bunların hamısından yaranır."
      },
      "points": [
        {
          "az": "`padding` — məzmunla sərhəd arasındakı daxili boşluq; `margin` — elementlər arasındakı xarici boşluq."
        },
        {
          "az": "Standart halda `width` yalnız məzmunun eninə aiddir; padding və border əlavə olunur."
        },
        {
          "az": "`box-sizing: border-box` ilə `width` padding və border-i də əhatə edir — ölçü hesablamaq asanlaşır."
        },
        {
          "az": "Yuxarı-aşağı margin-lər bəzən birləşir (margin collapse): iki 20px margin arasında 40 yox, 20 px qalır."
        }
      ],
      "code": "*, *::before, *::after {\n  box-sizing: border-box;\n}\n\n.kart {\n  width: 300px;        /* border-box: ümumi en 300px */\n  padding: 16px;       /* daxili boşluq */\n  border: 2px solid #4f6d8f;\n  margin: 24px auto;   /* yuxarı-aşağı 24px, sağ-sol auto = ortada */\n}"
    },
    {
      "id": "units-typography",
      "title": {
        "az": "Rənglər, vahidlər və şriftlər"
      },
      "simple": {
        "az": "Vahidlər ölçü lentidir: `px` sabit santimetr kimidir, `rem` isə \"əsas şriftin neçə misli\" deməkdir — istifadəçi şrifti böyütsə, `rem` ilə yazılanlar da böyüyür. Rəngi ad, HEX və ya `rgb()` ilə vermək olar."
      },
      "points": [
        {
          "az": "`px` — sabit; `rem` — kök şriftə nisbətən (adətən 1rem = 16px); `%` — valideynə nisbətən."
        },
        {
          "az": "`vw`/`vh` — ekranın eni/hündürlüyünün faizi: `100vh` ekranın tam hündürlüyü."
        },
        {
          "az": "Rənglər: `#4f6d8f`, `rgb(79 109 143)`, şəffaflıqla `rgb(0 0 0 / 0.5)`, `hsl()`."
        },
        {
          "az": "Şrift: `font-family` (ehtiyat şriftlərlə), `font-size`, `font-weight`, `line-height` (1.5–1.7 oxunaqlıdır)."
        }
      ],
      "code": "body {\n  font-family: system-ui, \"Segoe UI\", sans-serif;\n  font-size: 1rem;\n  line-height: 1.6;\n  color: rgb(30 30 30);\n}\n\nh1 {\n  font-size: 2.5rem;\n  font-weight: 700;\n}\n\n.hero {\n  min-height: 60vh;\n  background: hsl(215 30% 95%);\n}"
    },
    {
      "id": "flexbox",
      "title": {
        "az": "Flexbox"
      },
      "simple": {
        "az": "Flexbox rəfdəki kitabları düzmək kimidir: hamısını bir sıraya düzür, aralarına bərabər məsafə qoyur, ortalayır. Bir istiqamətdə (sıra və ya sütun) düzülüş üçün ən rahat alətdir."
      },
      "points": [
        {
          "az": "Valideynə `display: flex` yazılır; uşaqlar avtomatik bir sıraya düzülür."
        },
        {
          "az": "`justify-content` əsas oxda (üfüqi), `align-items` köndələn oxda (şaquli) düzür."
        },
        {
          "az": "`gap` elementlər arasında məsafə verir — margin hesablamağa ehtiyac qalmır."
        },
        {
          "az": "`flex-direction: column` sütuna çevirir; `flex-wrap: wrap` sığmayanları növbəti sətrə keçirir."
        },
        {
          "az": "Uşağa `flex: 1` versəniz, boş qalan yeri tutur."
        }
      ],
      "code": ".menyu {\n  display: flex;\n  justify-content: space-between; /* kənarlara yay */\n  align-items: center;            /* şaquli ortala */\n  gap: 16px;\n}\n\n.ortala {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;              /* ekranın tam ortası */\n}"
    },
    {
      "id": "grid",
      "title": {
        "az": "Grid"
      },
      "simple": {
        "az": "Grid şahmat taxtasıdır: əvvəlcə sətir və sütunları çəkirsiniz, sonra elementləri xanalara yerləşdirirsiniz. Həm sətir, həm sütun idarə olunduğu üçün səhifə düzülüşü və kart qalereyaları üçün idealdır."
      },
      "points": [
        {
          "az": "`display: grid` və `grid-template-columns` sütunları təyin edir."
        },
        {
          "az": "`fr` vahidi boş yerin payıdır: `1fr 2fr` — ikinci sütun birincidən iki dəfə enlidir."
        },
        {
          "az": "`repeat(auto-fill, minmax(200px, 1fr))` ekran ölçüsünə görə sütun sayını özü seçir."
        },
        {
          "az": "`grid-column: span 2` elementi iki sütuna yayır."
        }
      ],
      "code": ".qalereya {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));\n  gap: 16px;\n}\n\n.sehife {\n  display: grid;\n  grid-template-columns: 240px 1fr;  /* yan panel + məzmun */\n  min-height: 100vh;\n}"
    },
    {
      "id": "responsive",
      "title": {
        "az": "Responsiv dizayn"
      },
      "simple": {
        "az": "Responsiv dizayn su kimidir: hansı qaba töksəniz, onun formasını alır. Eyni səhifə telefonda bir sütun, kompüterdə üç sütun ola bilər. Media sorğuları ekran ölçüsünə görə fərqli qaydalar tətbiq edir."
      },
      "points": [
        {
          "az": "Əvvəlcə mobil üçün yazın, sonra `@media (min-width: ...)` ilə böyük ekranlara əlavə edin."
        },
        {
          "az": "HTML-də `<meta name=\"viewport\">` olmadan mobil brauzer səhifəni kiçildib göstərir."
        },
        {
          "az": "Şəkillərə `max-width: 100%` verin ki, konteynerdən daşmasın."
        },
        {
          "az": "`clamp(1rem, 2.5vw, 2rem)` ölçünü minimum və maksimum arasında axıcı dəyişir."
        }
      ],
      "code": ".kartlar {\n  display: grid;\n  grid-template-columns: 1fr;          /* telefon: 1 sütun */\n  gap: 12px;\n}\n\n@media (min-width: 768px) {\n  .kartlar { grid-template-columns: 1fr 1fr; }      /* planşet */\n}\n\n@media (min-width: 1100px) {\n  .kartlar { grid-template-columns: repeat(3, 1fr); } /* kompüter */\n}\n\nimg { max-width: 100%; height: auto; }"
    },
    {
      "id": "motion",
      "title": {
        "az": "Keçidlər və animasiyalar"
      },
      "simple": {
        "az": "`transition` qapını yavaşca açan yay kimidir: dəyişiklik birdən yox, hamar baş verir. `@keyframes` isə cizgi filminin kadrlarıdır: başlanğıcı və sonu siz çəkirsiniz, aradakıları brauzer doldurur."
      },
      "points": [
        {
          "az": "`transition: transform 200ms ease` — `transform` dəyişəndə 200 ms ərzində hamar keçid."
        },
        {
          "az": "Ən sürətli animasiya xüsusiyyətləri `transform` və `opacity`-dir (səhifəni yenidən düzmür)."
        },
        {
          "az": "`@keyframes` adlı animasiya, `animation` xüsusiyyəti ilə tətbiq olunur."
        },
        {
          "az": "`prefers-reduced-motion` ilə hərəkətə həssas istifadəçilər üçün animasiyaları söndürün."
        }
      ],
      "code": ".dume {\n  transition: transform 200ms ease, box-shadow 200ms ease;\n}\n.dume:hover {\n  transform: translateY(-2px);\n  box-shadow: 0 6px 16px rgb(0 0 0 / 0.15);\n}\n\n@keyframes gorun {\n  from { opacity: 0; transform: translateY(8px); }\n  to   { opacity: 1; transform: none; }\n}\n.kart { animation: gorun 300ms ease both; }\n\n@media (prefers-reduced-motion: reduce) {\n  * { animation: none !important; transition: none !important; }\n}"
    },
    {
      "id": "variables-cascade",
      "title": {
        "az": "Dəyişənlər və kaskad"
      },
      "simple": {
        "az": "CSS dəyişənləri boya palitrasıdır: rəngi bir dəfə qarışdırıb adını qoyursunuz (`--esas`), sonra hər yerdə həmin addan istifadə edirsiniz. Palitranı dəyişsəniz, bütün səhifə dəyişir — qaranlıq tema belə qurulur. Kaskad isə qaydaların hansının qalib gəldiyini müəyyən edən qanundur."
      },
      "points": [
        {
          "az": "Dəyişən `--ad: dəyər` ilə yaradılır, `var(--ad)` ilə istifadə olunur; adətən `:root`-da təyin olunur."
        },
        {
          "az": "Bərabər spesifikliyə malik qaydalardan sonra yazılan qalib gəlir."
        },
        {
          "az": "Bəzi xüsusiyyətlər (rəng, şrift) valideyndən irsən keçir; bəziləri (margin, border) keçmir."
        },
        {
          "az": "`!important` kaskadı pozur — yalnız son çarə kimi istifadə edin."
        }
      ],
      "code": ":root {\n  --esas: #4f6d8f;\n  --fon: #ffffff;\n  --metn: #1e1e1e;\n}\n\n[data-theme=\"dark\"] {\n  --fon: #15181d;\n  --metn: #e8eaed;\n}\n\nbody {\n  background: var(--fon);\n  color: var(--metn);\n}\n\n.dume { background: var(--esas); }"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
