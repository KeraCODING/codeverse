import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "matlab",
  "codeLang": "matlab",
  "intro": {
    "az": "MATLAB (MATrix LABoratory) mühəndislər və alimlər üçün hesablama mühitidir: siqnal emalı, idarəetmə sistemləri, şəkil emalı və simulyasiyalar onunla aparılır. Hər şey matris üzərində qurulub. Bu dərslik matrislərdən funksiyalara, qrafiklərə və vektorlaşdırmaya qədər əsasları izah edir. Pulsuz alternativ GNU Octave eyni sintaksisin çoxunu dəstəkləyir."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk addımlar"
      },
      "simple": {
        "az": "MATLAB-da hər dəyər matrisdir: tək ədəd 1×1 matris, vektor 1×n matrisdir. Əmrin sonunda `;` yazılmasa, nəticə ekrana çıxır; yazılsa, gizlədilir. `disp` və `fprintf` çap üçündür."
      },
      "points": [
        {
          "az": "`x = 5` — nəticəni göstərir; `x = 5;` — göstərmir."
        },
        {
          "az": "`fprintf('Yaş: %d\\n', age)` — formatlı çap."
        },
        {
          "az": "Şərh `%` ilə yazılır; `%%` kodu bölmələrə ayırır."
        },
        {
          "az": "Mətn: `'təkqat'` simvol massivi, `\"ikiqat\"` string obyektidir."
        }
      ],
      "code": "name = \"Alice\";\ndisp(\"Salam, MATLAB!\")\nfprintf(\"Xoş gəldin, %s!\\n\", name)\nfprintf(\"2 + 3 = %d\\n\", 2 + 3)",
      "output": "Salam, MATLAB!\nXoş gəldin, Alice!\n2 + 3 = 5"
    },
    {
      "id": "matrices",
      "title": {
        "az": "Vektorlar və matrislər"
      },
      "simple": {
        "az": "Matris kvadrat mötərizədə yazılır: boşluq və ya vergül sütunları, `;` sətirləri ayırır. İndekslər 1-dən başlayır və mötərizə ilə yazılır: `A(2, 1)`. İki nöqtə `:` diapazon və \"bütün sətir/sütun\" deməkdir."
      },
      "points": [
        {
          "az": "`v = [4 8 15]`, `A = [1 2; 3 4]`."
        },
        {
          "az": "`1:5` → `[1 2 3 4 5]`, `0:0.5:2` — addımlı."
        },
        {
          "az": "`A(:, 1)` — birinci sütun, `A(end, :)` — son sətir."
        },
        {
          "az": "`zeros(3)`, `ones(2,3)`, `eye(3)`, `rand(2)` — hazır matrislər."
        }
      ],
      "code": "A = [1 2; 3 4];\nv = 1:5;\ndisp(A(2, 1))\ndisp(A(:, 2)')\ndisp(v(end))\ndisp(size(zeros(2, 3)))",
      "output": "     3\n     2     4\n     5\n     2     3"
    },
    {
      "id": "operations",
      "title": {
        "az": "Matris əməliyyatları"
      },
      "simple": {
        "az": "MATLAB-da `*` matris hasilidir (xətti cəbr qaydası ilə), `.*` isə element-element hasildir. Nöqtəli operatorlar (`.*`, `./`, `.^`) hər elementə ayrıca tətbiq olunur — bu fərq ən çox edilən səhvdir."
      },
      "points": [
        {
          "az": "`A * B` — matris hasili, `A .* B` — element-element."
        },
        {
          "az": "`A'` — transpozisiya, `inv(A)` — tərs matris, `det(A)` — determinant."
        },
        {
          "az": "Tənlik sistemi `A x = b`: `x = A \\ b` (inv-dən dəqiq və sürətli)."
        },
        {
          "az": "`sum`, `mean`, `max`, `sort` vektorlarla işləyir."
        }
      ],
      "code": "A = [2 1; 1 3];\nb = [3; 5];\nx = A \\ b;\nfprintf(\"x = %.1f, y = %.1f\\n\", x(1), x(2))\ndisp(A .* A)\nfprintf(\"det = %g\\n\", det(A))",
      "output": "x = 0.8, y = 1.4\n     4     1\n     1     9\ndet = 5"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if ... elseif ... else ... end`, dövrlər `for` və `while`. Bərabər deyil operatoru `~=`-dir. Lakin MATLAB-da çox vaxt dövr əvəzinə vektor əməliyyatları və məntiqi indeksləmə istifadə olunur."
      },
      "points": [
        {
          "az": "`for i = 1:5 ... end`."
        },
        {
          "az": "Məntiqi operatorlar: `&&`, `||`, `~` (inkar)."
        },
        {
          "az": "`switch x case 1 ... otherwise ... end`."
        },
        {
          "az": "Məntiqi indeksləmə: `v(v > 5)` — şərti ödəyən elementlər."
        }
      ],
      "code": "scores = [95 72 40];\nfor s = scores\n    if s >= 90\n        g = \"A\";\n    elseif s >= 60\n        g = \"B\";\n    else\n        g = \"F\";\n    end\n    fprintf(\"%d: %s\\n\", s, g)\nend\nfprintf(\"Keçənlər: %d\\n\", sum(scores >= 60))",
      "output": "95: A\n72: B\n40: F\nKeçənlər: 2"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya `function nəticə = ad(arqumentlər)` ilə yazılır, adətən ayrıca `.m` faylında (fayl adı funksiya adı ilə eyni). Bir neçə nəticə qaytarmaq olar. Qısa funksiyalar üçün anonim funksiya: `f = @(x) x.^2`."
      },
      "points": [
        {
          "az": "`function [lo, hi] = minmax(v)` — iki nəticə."
        },
        {
          "az": "Anonim funksiya: `sq = @(x) x.^2; sq(3)`."
        },
        {
          "az": "Skript faylının sonunda yerli funksiyalar yazıla bilər."
        },
        {
          "az": "`nargin` — ötürülən arqumentlərin sayı (standart dəyər üçün)."
        }
      ],
      "code": "sq = @(x) x.^2;\ndisp(sq([1 2 3]))\n[lo, hi] = minmax([7 2 9 4]);\nfprintf(\"min=%d max=%d\\n\", lo, hi)\n\nfunction [lo, hi] = minmax(v)\n    lo = min(v);\n    hi = max(v);\nend",
      "output": "     1     4     9\nmin=2 max=9"
    },
    {
      "id": "plots",
      "title": {
        "az": "Qrafiklər"
      },
      "simple": {
        "az": "MATLAB bir sətirlə keyfiyyətli qrafik çəkir. `plot(x, y)` xətt qrafiki, `scatter` nöqtələr, `bar` sütunlar, `surf` 3D səth çəkir. Başlıq, ox adları və əfsanə ayrıca əmrlərlə əlavə olunur."
      },
      "points": [
        {
          "az": "`plot(x, y, 'r--')` — qırmızı qırıq xətt."
        },
        {
          "az": "`title`, `xlabel`, `ylabel`, `legend`, `grid on`."
        },
        {
          "az": "`hold on` — eyni oxlara bir neçə qrafik."
        },
        {
          "az": "`subplot(2,1,1)` və ya `tiledlayout` — bir pəncərədə bir neçə qrafik."
        },
        {
          "az": "`saveas(gcf, 'qrafik.png')` — faylda saxlamaq."
        }
      ],
      "code": "x = linspace(0, 2*pi, 100);\nplot(x, sin(x), 'b-', x, cos(x), 'r--')\ntitle(\"Sinus və kosinus\")\nxlabel(\"x (radian)\")\nylabel(\"dəyər\")\nlegend(\"sin\", \"cos\")\ngrid on"
    },
    {
      "id": "vectorization",
      "title": {
        "az": "Vektorlaşdırma"
      },
      "simple": {
        "az": "MATLAB-da dövr əvəzinə bütün vektora birdən əməliyyat yazmaq həm qısa, həm də çox sürətlidir — buna vektorlaşdırma deyilir. Məsələn, 1 milyon elementin kvadratını hesablamaq üçün dövr yox, `x.^2` yazılır."
      },
      "points": [
        {
          "az": "Dövr: `for i=1:n, y(i) = x(i)^2; end` → vektor: `y = x.^2;`."
        },
        {
          "az": "`cumsum`, `diff`, `prod`, `any`, `all`, `find`."
        },
        {
          "az": "Dövr lazımdırsa, nəticə massivini əvvəlcədən `zeros(1, n)` ilə ayırın."
        },
        {
          "az": "`tic` / `toc` — vaxtı ölçmək."
        }
      ],
      "code": "prices = [10 12 11 15 14];\nchanges = diff(prices);\ndisp(changes)\nfprintf(\"Artım günləri: %d\\n\", sum(changes > 0))\ndisp(cumsum(1:5))\nfprintf(\"Ən böyük sıçrayış: gün %d\\n\", find(changes == max(changes)) + 1)",
      "output": "     2    -1     4    -1\nArtım günləri: 2\n     1     3     6    10    15\nƏn böyük sıçrayış: gün 4"
    },
    {
      "id": "data",
      "title": {
        "az": "Cədvəllər və struct-lar"
      },
      "simple": {
        "az": "Real məlumat çox vaxt cədvəl şəklində gəlir: `readtable('fayl.csv')` CSV-ni `table` obyektinə oxuyur. `struct` adlı sahələri olan qeyddir. Xətalar `try/catch` ilə tutulur, `error()` ilə atılır."
      },
      "points": [
        {
          "az": "`s.name = \"Alice\"; s.age = 24;` — struct."
        },
        {
          "az": "`T = table(names, ages)`, `T.age`, `T(T.age > 20, :)`."
        },
        {
          "az": "`readtable`, `writetable` — CSV/Excel faylları."
        },
        {
          "az": "`try ... catch err ... disp(err.message) end`."
        }
      ],
      "code": "T = table([\"Alice\"; \"Mason\"; \"Laura\"], [24; 31; 19], 'VariableNames', {'name', 'age'});\nadults = T(T.age > 20, :);\nfprintf(\"%s\n\", strjoin(adults.name', \", \"))\nfprintf(\"Orta yaş: %.1f\\n\", mean(T.age))\ntry\n    error(\"Fayl tapılmadı\");\ncatch err\n    fprintf(\"Xəta: %s\\n\", err.message)\nend",
      "output": "Alice, Mason\nOrta yaş: 24.7\nXəta: Fayl tapılmadı"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
