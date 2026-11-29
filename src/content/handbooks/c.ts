import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "c",
  "codeLang": "c",
  "intro": {
    "az": "C kompüterə ən yaxın yüksək səviyyəli dillərdən biridir: yaddaşı özünüz idarə edirsiniz və proqram çox sürətli işləyir. Bu dərslik ilk proqramdan göstəricilərə (pointer) və dinamik yaddaşa qədər əsas mövzuları izah edir. Kodu kompüterinizdə `gcc` və ya `clang` ilə kompilyasiya edə bilərsiniz."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram və kompilyasiya"
      },
      "simple": {
        "az": "C kodu birbaşa işləmir: əvvəlcə kompilyator onu kompüterin başa düşdüyü maşın koduna \"tərcümə\" edir — kitabı başqa dilə tərcümə edib sonra oxumaq kimi. Proqram `main` funksiyasından başlayır."
      },
      "points": [
        {
          "az": "`#include <stdio.h>` çap funksiyalarını (`printf`) qoşur."
        },
        {
          "az": "Hər əmr `;` ilə bitir, bloklar `{ }` ilə ayrılır."
        },
        {
          "az": "Kompilyasiya: `gcc salam.c -o salam`, işə salmaq: `./salam` (Windows-da `salam.exe`)."
        },
        {
          "az": "`main` `0` qaytarırsa, proqram uğurla bitib deməkdir."
        }
      ],
      "code": "#include <stdio.h>\n\nint main(void) {\n    printf(\"Salam, C!\\n\");\n    return 0;\n}",
      "output": "Salam, C!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "C-də hər qutunun ölçüsü əvvəlcədən bilinməlidir: tam ədəd üçün `int`, kəsr üçün `double`, bir simvol üçün `char`. Qutuya başqa ölçüdə şey qoymağa çalışsanız, kompilyator xəbərdarlıq edər və ya dəyər kəsilər."
      },
      "points": [
        {
          "az": "`int` — tam ədəd, `double` — kəsr ədəd, `char` — bir simvol (`'A'`)."
        },
        {
          "az": "Dəyişən elan edilərkən dəyər verin: ilkin dəyərsiz yerli dəyişəndə \"zibil\" dəyər ola bilər."
        },
        {
          "az": "`const` dəyişməz dəyər yaradır."
        },
        {
          "az": "`printf` formatları: `%d` tam, `%f` kəsr, `%c` simvol, `%s` mətn."
        }
      ],
      "code": "#include <stdio.h>\n\nint main(void) {\n    int age = 24;\n    double height = 1.68;\n    char grade = 'A';\n    const double PI = 3.14159;\n    printf(\"%d %.2f %c %.2f\\n\", age, height, grade, PI);\n    return 0;\n}",
      "output": "24 1.68 A 3.14"
    },
    {
      "id": "conditions",
      "title": {
        "az": "Şərtlər"
      },
      "simple": {
        "az": "Şərt yol ayrıcıdır: `if` bir yolu, `else` digərini seçir. C-də \"doğru\" sıfırdan fərqli istənilən ədəddir, \"yalan\" isə `0`-dır."
      },
      "points": [
        {
          "az": "Müqayisə: `==`, `!=`, `<`, `>`, `<=`, `>=`; məntiq: `&&` (və), `||` (və ya), `!` (deyil)."
        },
        {
          "az": "Ən çox edilən səhv: `if (x = 5)` — bu, müqayisə yox, mənimsətmədir."
        },
        {
          "az": "Çoxlu sabit dəyər üçün `switch` rahatdır; hər `case`-in sonunda `break` unutmayın."
        }
      ],
      "code": "#include <stdio.h>\n\nint main(void) {\n    int score = 78;\n    if (score >= 90) {\n        printf(\"Əla\\n\");\n    } else if (score >= 60) {\n        printf(\"Keçdi\\n\");\n    } else {\n        printf(\"Kəsildi\\n\");\n    }\n    return 0;\n}",
      "output": "Keçdi"
    },
    {
      "id": "loops",
      "title": {
        "az": "Dövrlər"
      },
      "simple": {
        "az": "Dövr eyni işi təkrarlayır. `for` neçə dəfə təkrarlanacağı bilinəndə, `while` isə şərt doğru olduğu müddətcə işləyir — saat əqrəbi kimi, dövrə vurub yenidən başlayır."
      },
      "points": [
        {
          "az": "`for (int i = 0; i < 5; i++)` — başlanğıc, şərt, addım."
        },
        {
          "az": "`while (şərt)` əvvəl yoxlayır; `do { } while (şərt);` ən azı bir dəfə işləyir."
        },
        {
          "az": "`break` dövrdən çıxır, `continue` növbəti addıma keçir."
        }
      ],
      "code": "#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        sum += i;\n    }\n    printf(\"Cəm: %d\\n\", sum);\n    return 0;\n}",
      "output": "Cəm: 15"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya bir dəfə yazılan, çox dəfə istifadə olunan alətdir: parametrlər girişdir, `return` nəticədir. C-də funksiyanın qaytardığı və qəbul etdiyi tiplər əvvəlcədən yazılır."
      },
      "points": [
        {
          "az": "Funksiya istifadə olunmazdan əvvəl elan edilməlidir (və ya yuxarıda yazılmalıdır)."
        },
        {
          "az": "Parametrlər surət kimi ötürülür: funksiyanın içində dəyişmək çağıranın dəyişənini dəyişmir."
        },
        {
          "az": "Heç nə qaytarmayan funksiya `void` olur."
        }
      ],
      "code": "#include <stdio.h>\n\nint square(int x) {\n    return x * x;\n}\n\nvoid greet(const char *name) {\n    printf(\"Salam, %s!\\n\", name);\n}\n\nint main(void) {\n    printf(\"%d\\n\", square(7));\n    greet(\"Alice\");\n    return 0;\n}",
      "output": "49\nSalam, Alice!"
    },
    {
      "id": "arrays-strings",
      "title": {
        "az": "Massivlər və mətnlər"
      },
      "simple": {
        "az": "Massiv eyni tipli qutuların sırasıdır və ölçüsü sabitdir. C-də mətn sadəcə `char` massividir və sonunda görünməz `'\\0'` (sıfır simvolu) olur — mətnin harada bitdiyini göstərən dayanacaq işarəsi."
      },
      "points": [
        {
          "az": "`int a[5] = {1, 2, 3, 4, 5};` — indekslər 0-dan 4-ə qədər."
        },
        {
          "az": "C massivin sərhədini yoxlamır: `a[10]` yazmaq təhlükəli səhvdir."
        },
        {
          "az": "Mətn funksiyaları `<string.h>`-dadır: `strlen`, `strcpy`, `strcmp`."
        },
        {
          "az": "Mətnləri `==` ilə yox, `strcmp(a, b) == 0` ilə müqayisə edin."
        }
      ],
      "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    int nums[] = {4, 8, 15};\n    int n = sizeof nums / sizeof nums[0];\n    for (int i = 0; i < n; i++) printf(\"%d \", nums[i]);\n    printf(\"\\n\");\n\n    char city[] = \"Baku\";\n    printf(\"%s uzunluğu: %zu\\n\", city, strlen(city));\n    return 0;\n}",
      "output": "4 8 15 \nBaku uzunluğu: 4"
    },
    {
      "id": "pointers",
      "title": {
        "az": "Göstəricilər (pointer)"
      },
      "simple": {
        "az": "Göstərici ünvan kağızıdır: evin özü deyil, evin harada olduğu yazılmış qeyd. `&x` dəyişənin ünvanını verir, `*p` isə həmin ünvandakı dəyəri. Göstəricilər funksiyaya dəyişənin özünü dəyişmək imkanı verir."
      },
      "points": [
        {
          "az": "`int *p = &x;` — `p` `x`-in ünvanını saxlayır, `*p = 10;` `x`-i dəyişir."
        },
        {
          "az": "Massivin adı onun ilk elementinin ünvanıdır."
        },
        {
          "az": "`NULL` göstərici heç yeri göstərmir; onu açmaq (`*p`) proqramı çökdürür."
        }
      ],
      "code": "#include <stdio.h>\n\nvoid double_it(int *p) {\n    *p = *p * 2;\n}\n\nint main(void) {\n    int x = 21;\n    double_it(&x);\n    printf(\"%d\\n\", x);\n    return 0;\n}",
      "output": "42",
      "tip": {
        "az": "Göstərici səhvləri C-də ən çox rast gəlinən çökmə səbəbidir. Hər göstəricini istifadədən əvvəl `NULL` olub-olmadığını yoxlayın."
      }
    },
    {
      "id": "memory",
      "title": {
        "az": "Dinamik yaddaş və səhvlər"
      },
      "simple": {
        "az": "Bəzən lazım olan yaddaşın ölçüsü proqram işləyəndə bilinir. `malloc` anbardan yer kirayələmək kimidir: götürürsünüz, istifadə edirsiniz və `free` ilə mütləq qaytarırsınız. Qaytarılmayan yaddaş \"sızma\" (memory leak) yaradır."
      },
      "points": [
        {
          "az": "`malloc(n * sizeof(int))` yaddaş ayırır; nəticə `NULL`-dırsa, yaddaş çatmayıb."
        },
        {
          "az": "Hər `malloc`-un bir `free`-si olmalıdır; `free`-dən sonra göstəricini istifadə etməyin."
        },
        {
          "az": "C-də istisna (exception) yoxdur: səhvlər qaytarılan dəyərlə (məs. `NULL`, `-1`) bildirilir."
        },
        {
          "az": "Yaddaş səhvlərini tapmaq üçün `valgrind` və ya `-fsanitize=address` istifadə olunur."
        }
      ],
      "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int n = 3;\n    int *arr = malloc(n * sizeof(int));\n    if (arr == NULL) {\n        fprintf(stderr, \"Yaddaş çatmadı\\n\");\n        return 1;\n    }\n    for (int i = 0; i < n; i++) arr[i] = i * 10;\n    printf(\"%d %d %d\\n\", arr[0], arr[1], arr[2]);\n    free(arr);\n    return 0;\n}",
      "output": "0 10 20"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
