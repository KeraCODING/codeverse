import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "html",
  "codeLang": "html",
  "intro": {
    "az": "HTML veb səhifənin skeletidir. Bu dərslik səhifənin quruluşundan başlayıb mətn, keçidlər, şəkillər, siyahılar, cədvəllər, formalar, semantik teqlər və əlçatanlığa qədər hər şeyi addım-addım izah edir. Nümunələri Kod laboratoriyasındakı \"HTML + CSS + JS\" önizləməsində dərhal sınaya bilərsiniz."
  },
  "chapters": [
    {
      "id": "structure",
      "title": {
        "az": "Səhifənin quruluşu"
      },
      "simple": {
        "az": "HTML sənədi evə bənzəyir: `<html>` evin özü, `<head>` görünməyən hissə (sənədlər, açarlar — başlıq, kodlaşdırma), `<body>` isə qonaqların gördüyü otaqlardır. Brauzer bu planı oxuyub səhifəni qurur."
      },
      "points": [
        {
          "az": "Hər sənəd `<!doctype html>` ilə başlayır — brauzerə müasir HTML olduğunu deyir."
        },
        {
          "az": "Teqlər açılır və bağlanır: `<p>...</p>`. Bəziləri boşdur və bağlanmır: `<img>`, `<br>`, `<meta>`."
        },
        {
          "az": "`<meta charset=\"utf-8\">` Azərbaycan hərflərinin (ə, ş, ğ) düzgün görünməsi üçün vacibdir."
        },
        {
          "az": "`lang=\"az\"` atributu ekran oxuyuculara və axtarış sistemlərinə səhifənin dilini bildirir."
        }
      ],
      "code": "<!doctype html>\n<html lang=\"az\">\n  <head>\n    <meta charset=\"utf-8\">\n    <title>Mənim ilk səhifəm</title>\n  </head>\n  <body>\n    <h1>Salam, dünya!</h1>\n    <p>Bu, ilk HTML səhifəmdir.</p>\n  </body>\n</html>",
      "tip": {
        "az": "Girintilər (boşluqlar) brauzer üçün vacib deyil, amma kodu oxunaqlı edir. Hər iç-içə səviyyəyə 2 boşluq vermək yaxşı vərdişdir."
      }
    },
    {
      "id": "text",
      "title": {
        "az": "Mətn: başlıqlar və abzaslar"
      },
      "simple": {
        "az": "Başlıqlar kitabın fəsil adları kimidir: `<h1>` kitabın adı, `<h2>` fəsil, `<h3>` alt bölmə. Abzas (`<p>`) isə adi mətn blokudur. Düzgün başlıq sırası həm oxucuya, həm də axtarış sistemlərinə səhifənin planını göstərir."
      },
      "points": [
        {
          "az": "`<h1>`–`<h6>`: 6 səviyyəli başlıq. Səhifədə adətən bir `<h1>` olur."
        },
        {
          "az": "Başlıq səviyyələrini atlamayın: `<h2>`-dən sonra birbaşa `<h4>` yazmayın."
        },
        {
          "az": "`<strong>` vacib mətni, `<em>` vurğunu bildirir (mənaya görə, sadəcə qalın/maili deyil)."
        },
        {
          "az": "Mətndəki artıq boşluqlar və sətir keçidləri birləşdirilir; yeni sətir üçün `<br>`, yeni abzas üçün `<p>` istifadə edin."
        }
      ],
      "code": "<h1>Bakı</h1>\n<p>Bakı Azərbaycanın <strong>paytaxtıdır</strong>.</p>\n<h2>Tarix</h2>\n<p>İçərişəhər <em>UNESCO</em> siyahısındadır.</p>\n<h2>Nəqliyyat</h2>\n<p>Metro 1967-ci ildən işləyir.</p>"
    },
    {
      "id": "links-images",
      "title": {
        "az": "Keçidlər və şəkillər"
      },
      "simple": {
        "az": "Keçid (`<a>`) qapıdır: üzərinə basanda başqa yerə aparır. `href` qapının hara açıldığını göstərir. Şəkil (`<img>`) divardakı çərçivədir: `src` şəklin özü, `alt` isə şəkli görə bilməyənlər üçün sözlə təsviridir."
      },
      "points": [
        {
          "az": "`<a href=\"https://...\">` başqa sayta, `<a href=\"#bolme\">` eyni səhifədəki `id=\"bolme\"` elementinə aparır."
        },
        {
          "az": "Yeni pəncərədə açmaq üçün `target=\"_blank\"` ilə birlikdə `rel=\"noopener\"` yazın (təhlükəsizlik)."
        },
        {
          "az": "`alt` mətni məcburidir: ekran oxuyucular onu səsləndirir, şəkil yüklənməsə o görünür."
        },
        {
          "az": "Şəklin `width` və `height` ölçülərini yazmaq səhifə yüklənərkən \"tullanmanın\" qarşısını alır."
        }
      ],
      "code": "<a href=\"https://developer.mozilla.org\" target=\"_blank\" rel=\"noopener\">MDN sənədləri</a>\n<a href=\"#elaqe\">Əlaqə bölməsinə keç</a>\n\n<img src=\"baku.jpg\" alt=\"Gecə Bakı bulvarı, işıqlanan Alov qüllələri\" width=\"640\" height=\"360\">\n\n<h2 id=\"elaqe\">Əlaqə</h2>"
    },
    {
      "id": "lists-tables",
      "title": {
        "az": "Siyahılar və cədvəllər"
      },
      "simple": {
        "az": "Siyahı alış-veriş qeydinə bənzəyir: sıra vacib deyilsə nöqtəli (`<ul>`), vacibdirsə nömrəli (`<ol>`). Cədvəl isə Excel vərəqi kimidir: sətirlər (`<tr>`), başlıq xanaları (`<th>`) və adi xanalar (`<td>`)."
      },
      "points": [
        {
          "az": "`<ul>` nöqtəli, `<ol>` nömrəli siyahıdır; hər element `<li>` içindədir."
        },
        {
          "az": "Cədvəl yalnız cədvəlli məlumat üçündür — səhifə düzülüşü (layout) üçün CSS istifadə olunur."
        },
        {
          "az": "`<thead>`, `<tbody>` və `<th scope=\"col\">` ekran oxuyuculara cədvəli düzgün oxumağa kömək edir."
        },
        {
          "az": "`<caption>` cədvəlin başlığıdır."
        }
      ],
      "code": "<ol>\n  <li>Kodu yaz</li>\n  <li>Yoxla</li>\n  <li>Paylaş</li>\n</ol>\n\n<table>\n  <caption>Qiymətlər</caption>\n  <thead>\n    <tr><th scope=\"col\">Məhsul</th><th scope=\"col\">Qiymət</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Çay</td><td>3 AZN</td></tr>\n    <tr><td>Qəhvə</td><td>5 AZN</td></tr>\n  </tbody>\n</table>"
    },
    {
      "id": "forms",
      "title": {
        "az": "Formalar"
      },
      "simple": {
        "az": "Forma bankdakı ərizə blankıdır: hər sahənin adı (`<label>`), dolduracağınız yer (`<input>`) və sonda \"Göndər\" düyməsi var. Brauzer yanlış doldurulmuş sahələri (məsələn, səhv e-poçt) göndərməzdən əvvəl özü yoxlaya bilər."
      },
      "points": [
        {
          "az": "Hər `<input>`-un bir `<label for=\"...\">`-ı olmalıdır — kliklədikdə sahə seçilir, ekran oxuyucu adını oxuyur."
        },
        {
          "az": "`type` sahənin növünü təyin edir: `email`, `password`, `number`, `date`, `checkbox`, `radio`."
        },
        {
          "az": "`required`, `minlength`, `min`/`max` brauzerin daxili yoxlamasını işə salır."
        },
        {
          "az": "`name` atributu göndərilən məlumatın açarıdır; `name` olmayan sahə göndərilmir."
        }
      ],
      "code": "<form action=\"/qeydiyyat\" method=\"post\">\n  <label for=\"ad\">Ad</label>\n  <input id=\"ad\" name=\"ad\" required minlength=\"2\">\n\n  <label for=\"email\">E-poçt</label>\n  <input id=\"email\" name=\"email\" type=\"email\" required>\n\n  <label><input type=\"checkbox\" name=\"xeber\"> Xəbərlər gəlsin</label>\n\n  <button type=\"submit\">Qeydiyyatdan keç</button>\n</form>",
      "tip": {
        "az": "Brauzer yoxlaması rahatdır, amma kifayət deyil: server tərəfdə məlumatı həmişə yenidən yoxlayın."
      }
    },
    {
      "id": "semantic",
      "title": {
        "az": "Semantik teqlər"
      },
      "simple": {
        "az": "Semantik teqlər otaqların üzərindəki lövhələrə bənzəyir: \"Mətbəx\", \"Yataq otağı\". `<div>` adsız qutudur, `<header>`, `<nav>`, `<main>`, `<article>`, `<footer>` isə hissənin nə olduğunu deyir. Bu, axtarış sistemlərinə və ekran oxuyuculara səhifəni başa düşməyə kömək edir."
      },
      "points": [
        {
          "az": "`<header>` — səhifənin və ya bölmənin başlığı; `<nav>` — əsas naviqasiya."
        },
        {
          "az": "`<main>` — səhifənin əsas məzmunu, səhifədə bir dəfə."
        },
        {
          "az": "`<article>` — öz-özlüyündə tam məzmun (xəbər, blog yazısı); `<section>` — başlıqlı tematik bölmə."
        },
        {
          "az": "`<aside>` — əlavə məlumat; `<footer>` — alt hissə (müəllif, əlaqə)."
        },
        {
          "az": "Uyğun teq yoxdursa `<div>` (blok) və `<span>` (sətir daxili) istifadə olunur."
        }
      ],
      "code": "<header>\n  <h1>Kod Bloqu</h1>\n  <nav><a href=\"/\">Ana səhifə</a> · <a href=\"/haqqinda\">Haqqında</a></nav>\n</header>\n<main>\n  <article>\n    <h2>HTML öyrənməyə haradan başlamalı?</h2>\n    <p>Əvvəlcə quruluşdan...</p>\n  </article>\n  <aside>Populyar yazılar</aside>\n</main>\n<footer>© 2026 Kod Bloqu</footer>"
    },
    {
      "id": "media-a11y",
      "title": {
        "az": "Media və əlçatanlıq"
      },
      "simple": {
        "az": "Əlçatanlıq (accessibility) səhifəni hamı üçün açıq etməkdir — görmə qüsurlu, yalnız klaviatura istifadə edən və ya yavaş internetli insanlar üçün. Bu, binanın girişinə pilləkənlə yanaşı pandus qoymağa bənzəyir: hamıya xeyri var."
      },
      "points": [
        {
          "az": "`<video controls>` və `<audio controls>` daxili oynadıcı göstərir; video üçün `<track>` ilə subtitr əlavə edin."
        },
        {
          "az": "Düyməni `<div>` ilə yox, `<button>` ilə yazın — klaviatura ilə avtomatik işləyir."
        },
        {
          "az": "Yalnız ikondan ibarət düymələrə `aria-label` verin: `<button aria-label=\"Bağla\">×</button>`."
        },
        {
          "az": "Rəng kontrastı kifayət qədər olmalıdır; məlumatı yalnız rənglə çatdırmayın."
        }
      ],
      "code": "<video controls width=\"640\" poster=\"kapak.jpg\">\n  <source src=\"ders.mp4\" type=\"video/mp4\">\n  <track kind=\"subtitles\" src=\"ders.az.vtt\" srclang=\"az\" label=\"Azərbaycanca\">\n  Brauzeriniz videonu dəstəkləmir.\n</video>\n\n<button type=\"button\" aria-label=\"Menyunu bağla\">×</button>"
    },
    {
      "id": "head-seo",
      "title": {
        "az": "head, meta və SEO"
      },
      "simple": {
        "az": "`<head>` hissəsi kitabın arxa üzündəki məlumata bənzəyir: adı, qısa təsviri, dili. İstifadəçi onu səhifədə görmür, amma brauzer, axtarış sistemləri və sosial şəbəkələr (link paylaşanda) məhz buradan oxuyur."
      },
      "points": [
        {
          "az": "`<title>` brauzer tabında və axtarış nəticələrində görünür."
        },
        {
          "az": "`<meta name=\"description\">` axtarış nəticəsindəki qısa təsvirdir."
        },
        {
          "az": "`<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">` mobil uyğunluq üçün məcburidir."
        },
        {
          "az": "`<link rel=\"stylesheet\">` CSS faylını, `<script src defer>` isə JavaScript-i qoşur."
        }
      ],
      "code": "<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>Bakıda kodlaşdırma kursları</title>\n  <meta name=\"description\" content=\"Pulsuz HTML, CSS və JavaScript dərsləri.\">\n  <link rel=\"stylesheet\" href=\"style.css\">\n  <script src=\"app.js\" defer></script>\n</head>"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
