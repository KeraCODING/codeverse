import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "javascript",
  "codeLang": "javascript",
  "intro": {
    "az": "JavaScript vebin dilidir: hər brauzerdə işləyir, Node.js ilə serverdə, React Native və Electron ilə mobil və masaüstü tətbiqlərdə istifadə olunur. Bu dərslik bütün əsas mövzuları bir yerdə siyahılayır: dəyişənlərdən massivlərə, obyektlərə, siniflərə, xətalara və asinxron koda qədər. Hər fəsli Code Lab-da dərhal sınaya bilərsiniz."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "JavaScript kodu yuxarıdan aşağı icra olunur. `console.log` nəticəni konsola çap edir — brauzerdə F12 açıb \"Console\" bölməsində görünür. Backtick (`` ` ``) dırnaqlı mətn içində `${}` ilə dəyər yerləşdirmək olar."
      },
      "points": [
        {
          "az": "`console.log(a, b)` bir neçə dəyəri boşluqla çap edir."
        },
        {
          "az": "Şablon mətni: `` `Salam, ${name}!` ``."
        },
        {
          "az": "Şərh `//` (bir sətir) və `/* */` (çox sətir) ilə yazılır."
        },
        {
          "az": "Nöqtəli vergül çox vaxt könüllüdür, amma yazmaq səhvlərin qarşısını alır."
        }
      ],
      "code": "const name = \"Alice\";\nconsole.log(\"Salam, JavaScript!\");\nconsole.log(`Xoş gəldin, ${name}!`);\nconsole.log(\"2 + 3 =\", 2 + 3);",
      "output": "Salam, JavaScript!\nXoş gəldin, Alice!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "`const` dəyişməyən, `let` dəyişə bilən dəyişəndir; köhnə `var`-dan istifadə etməyin. JavaScript dinamik tiplidir: tip dəyərdən asılıdır. `typeof` dəyərin tipini göstərir."
      },
      "points": [
        {
          "az": "Primitiv tiplər: `number`, `string`, `boolean`, `undefined`, `null`, `bigint`, `symbol`."
        },
        {
          "az": "Müqayisədə həmişə `===` istifadə edin: `\"5\" == 5` doğrudur, `\"5\" === 5` yox."
        },
        {
          "az": "`Number(\"42\")`, `String(42)`, `parseInt(\"42px\")` — çevirmələr."
        },
        {
          "az": "`0.1 + 0.2` dəqiq 0.3 deyil — pul üçün qəpiklərlə (tam ədəd) hesablayın."
        }
      ],
      "code": "const city = \"Baku\";\nlet age = 24;\nage += 1;\nconsole.log(city, age, typeof age, typeof city);\nconsole.log(\"5\" == 5, \"5\" === 5);\nconsole.log(Number(\"42\") + 1, 0.1 + 0.2);",
      "output": "Baku 25 number string\ntrue false\n43 0.30000000000000004"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if/else if/else`, qısa seçim üçün ternar `a ? b : c`. Dövrlər: `for` (sayğaclı), `for...of` (massiv elementləri), `while`. `switch` bir dəyərin bir neçə halını yoxlayır."
      },
      "points": [
        {
          "az": "Yalan sayılan dəyərlər: `false`, `0`, `\"\"`, `null`, `undefined`, `NaN`."
        },
        {
          "az": "`&&` (və), `||` (və ya), `??` (yalnız `null/undefined` olanda standart dəyər)."
        },
        {
          "az": "`break` dövrü dayandırır, `continue` növbəti addıma keçir."
        }
      ],
      "code": "for (const score of [95, 72, 40]) {\n  const grade = score >= 90 ? \"A\" : score >= 60 ? \"B\" : \"F\";\n  console.log(`${score}: ${grade}`);\n}\nlet total = 0;\nfor (let i = 1; i <= 5; i++) total += i;\nconsole.log(\"Cəm:\", total);\nconsole.log(0 || \"standart\", 0 ?? \"standart\");",
      "output": "95: A\n72: B\n40: F\nCəm: 15\nstandart 0"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya təkrar istifadə olunan kod blokudur. Üç yazılışı var: `function` elanı, funksiya ifadəsi və ox funksiyası (`=>`). Funksiyalar dəyərdir: dəyişənə yazmaq, başqa funksiyaya ötürmək olar."
      },
      "points": [
        {
          "az": "`function add(a, b) { return a + b; }`."
        },
        {
          "az": "Ox funksiyası: `const square = (x) => x * x;`."
        },
        {
          "az": "Standart dəyər: `function greet(name = \"dost\")`."
        },
        {
          "az": "Qalan parametrlər: `function sum(...nums)` — istənilən sayda arqument."
        }
      ],
      "code": "function greet(name = \"dost\") {\n  return `Salam, ${name}!`;\n}\nconst square = (x) => x * x;\nconst sum = (...nums) => nums.reduce((a, b) => a + b, 0);\n\nconsole.log(greet());\nconsole.log(greet(\"Laura\"));\nconsole.log(square(7), sum(1, 2, 3, 4));",
      "output": "Salam, dost!\nSalam, Laura!\n49 10"
    },
    {
      "id": "arrays",
      "title": {
        "az": "Massivlər"
      },
      "simple": {
        "az": "Massiv sıralı siyahıdır, indeks 0-dan başlayır. `map`, `filter`, `reduce`, `find` kimi metodlar dövr yazmadan siyahını çevirməyə, süzməyə və toplamağa imkan verir — React-da siyahıları göstərmək də `map` ilədir."
      },
      "points": [
        {
          "az": "`push` sona əlavə, `pop` sondan silir; `length` uzunluqdur."
        },
        {
          "az": "`map` çevirir, `filter` süzür, `reduce` bir dəyərə toplayır, `find` ilk uyğunu tapır."
        },
        {
          "az": "`includes`, `indexOf`, `slice`, `join`."
        },
        {
          "az": "`sort` ədədləri mətn kimi sıralayır — `sort((a, b) => a - b)` yazın."
        }
      ],
      "code": "const nums = [5, 2, 8];\nnums.push(1);\nconsole.log(nums.length, [...nums].sort((a, b) => a - b));\nconsole.log(nums.filter((n) => n % 2 === 0).map((n) => n * n));\nconsole.log(nums.reduce((a, b) => a + b, 0), nums.find((n) => n > 4));\nconsole.log([10, 9, 1].sort());",
      "output": "4 [ 1, 2, 5, 8 ]\n[ 4, 64 ]\n16 5\n[ 1, 10, 9 ]"
    },
    {
      "id": "objects",
      "title": {
        "az": "Obyektlər və JSON"
      },
      "simple": {
        "az": "Obyekt açar-dəyər cütlərindən ibarətdir: istifadəçi, məhsul, sifariş. Destrukturizasiya dəyərləri qısa yolla çıxarır, yayma (`...`) operatoru nüsxə yaradır. JSON obyektlərin mətn formasıdır və API-lərlə məlumat mübadiləsinin standartıdır."
      },
      "points": [
        {
          "az": "`user.name` və ya `user[\"name\"]` — xassəni oxumaq."
        },
        {
          "az": "Destrukturizasiya: `const { name, age } = user;`."
        },
        {
          "az": "Nüsxə + dəyişiklik: `{ ...user, age: 25 }`."
        },
        {
          "az": "`Object.keys`, `Object.entries`; `JSON.stringify` / `JSON.parse`."
        },
        {
          "az": "Olmaya bilən xassə: `user.address?.city` (optional chaining)."
        }
      ],
      "code": "const user = { name: \"Mason\", age: 31 };\nconst { name, age } = user;\nconst older = { ...user, age: age + 1 };\nconsole.log(name, older.age, user.age);\nconsole.log(Object.keys(user));\nconsole.log(JSON.stringify(older));\nconsole.log(user.address?.city ?? \"ünvan yoxdur\");",
      "output": "Mason 32 31\n[ 'name', 'age' ]\n{\"name\":\"Mason\",\"age\":32}\nünvan yoxdur"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər"
      },
      "simple": {
        "az": "Sinif eyni quruluşlu obyektlər yaratmaq üçün çertyojdur. `constructor` obyekt yaranarkən işləyir, `this` cari obyektdir. `#` ilə başlayan sahələr xüsusidir (private) — çöldən dəyişdirilə bilməz."
      },
      "points": [
        {
          "az": "`class Account { constructor(owner) { this.owner = owner; } }`."
        },
        {
          "az": "`new Account(\"Alice\")` — obyekt yaratmaq."
        },
        {
          "az": "`#balance` — xüsusi sahə; `get balance()` — oxumaq üçün getter."
        },
        {
          "az": "Varislik: `class Savings extends Account`, üst sinfə `super(...)`."
        }
      ],
      "code": "class Account {\n  #balance;\n  constructor(owner, balance = 0) {\n    this.owner = owner;\n    this.#balance = balance;\n  }\n  deposit(amount) {\n    if (amount > 0) this.#balance += amount;\n    return this;\n  }\n  get balance() {\n    return this.#balance;\n  }\n}\n\nconst acc = new Account(\"Alice\", 100);\nacc.deposit(50).deposit(-5);\nconsole.log(`${acc.owner}: ${acc.balance}`);",
      "output": "Alice: 150"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar: try/catch"
      },
      "simple": {
        "az": "Gözlənilməz vəziyyətdə `throw` ilə xəta atılır və `try/catch` ilə tutulur. `finally` bloku həmişə işləyir. Öz xəta siniflərinizi `Error`-dan törədə bilərsiniz."
      },
      "points": [
        {
          "az": "`throw new Error(\"mesaj\")`."
        },
        {
          "az": "`catch (e)` — `e.message` mesajdır, `e.name` növüdür."
        },
        {
          "az": "`JSON.parse` səhv mətndə `SyntaxError` atır — onu həmişə `try` içində çağırın."
        }
      ],
      "code": "function divide(a, b) {\n  if (b === 0) throw new RangeError(\"sıfıra bölmək olmaz\");\n  return a / b;\n}\n\ntry {\n  console.log(divide(10, 4));\n  console.log(divide(1, 0));\n} catch (e) {\n  console.log(`${e.name}: ${e.message}`);\n} finally {\n  console.log(\"son\");\n}",
      "output": "2.5\nRangeError: sıfıra bölmək olmaz\nson"
    },
    {
      "id": "async",
      "title": {
        "az": "Asinxron kod: Promise və async/await"
      },
      "simple": {
        "az": "Şəbəkə sorğusu, fayl oxumaq, taymer — nəticəsi dərhal gəlməyən işlərdir. JavaScript gözləyərkən donmur: belə işlər `Promise` (\"gələcək nəticə vədi\") qaytarır. `async/await` asinxron kodu adi kod kimi ardıcıl yazmağa imkan verir."
      },
      "points": [
        {
          "az": "`await fetch(url)` — cavabı gözləyir; `await res.json()` — JSON-u oxuyur."
        },
        {
          "az": "`async` funksiya həmişə Promise qaytarır."
        },
        {
          "az": "Xətaları `try/catch` ilə tutun — şəbəkə hər an kəsilə bilər."
        },
        {
          "az": "`Promise.all([...])` bir neçə işi paralel gözləyir."
        }
      ],
      "code": "async function loadUser(id) {\n  try {\n    const res = await fetch(`https://api.example.com/users/${id}`);\n    if (!res.ok) throw new Error(`HTTP ${res.status}`);\n    const user = await res.json();\n    console.log(user.name);\n  } catch (e) {\n    console.log(\"Yükləmək olmadı:\", e.message);\n  }\n}\n\nloadUser(1);",
      "tip": {
        "az": "Code Lab təhlükəsizlik üçün şəbəkəyə çıxışı bağlayır, ona görə bu nümunəni brauzer konsolunda və ya Node.js-də real API ilə sınayın."
      }
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
