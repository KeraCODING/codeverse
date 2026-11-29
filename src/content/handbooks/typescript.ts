import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "typescript",
  "codeLang": "typescript",
  "intro": {
    "az": "TypeScript JavaScript-ə tiplər əlavə edir: kod işə düşməzdən əvvəl redaktor və kompilyator səhvləri göstərir. Böyük React, Angular və Node.js layihələrinin əksəriyyəti TypeScript-dədir. Bu dərslik əsas tiplərdən interfeyslərə, union-lara, generics-ə, siniflərə və köməkçi tiplərə qədər bütün mövzuları siyahılayır. Nümunələri Code Lab-da işlədə bilərsiniz."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "Niyə TypeScript?"
      },
      "simple": {
        "az": "TypeScript kodu brauzerdə birbaşa işləmir: əvvəlcə tiplər silinir və adi JavaScript alınır. Tiplər yalnız yazarkən kömək edir — qutuların üstündəki etiketlər kimi: səhv əşyanı səhv qutuya qoymağa imkan vermir."
      },
      "points": [
        {
          "az": "Tip annotasiyası `:` ilə yazılır: `let age: number = 24;`."
        },
        {
          "az": "Tip çox vaxt avtomatik çıxarılır: `let city = \"Baku\"` — `string`."
        },
        {
          "az": "`tsc` kompilyatoru və ya Vite kimi alətlər TS-i JS-ə çevirir."
        },
        {
          "az": "`tsconfig.json`-da `\"strict\": true` — ən faydalı yoxlamaları yandırır."
        }
      ],
      "code": "const name: string = \"Aysel\";\nlet age: number = 24;\nage += 1;\nconst active: boolean = true;\nconsole.log(`${name} ${age} ${active}`);",
      "output": "Aysel 25 true"
    },
    {
      "id": "basic-types",
      "title": {
        "az": "Əsas tiplər"
      },
      "simple": {
        "az": "Primitiv tiplərdən başqa massivlər, kortejlər (tuple) və literal tiplər var. `any` bütün yoxlamaları söndürür — ondan qaçın; naməlum məlumat üçün `unknown` istifadə edin, o sizi yoxlamağa məcbur edir."
      },
      "points": [
        {
          "az": "`number[]` və ya `Array<number>` — ədədlər massivi."
        },
        {
          "az": "Kortej: `[string, number]` — sabit uzunluq və sıra."
        },
        {
          "az": "Literal tip: `let dir: \"left\" | \"right\"`."
        },
        {
          "az": "`unknown` dəyəri istifadədən əvvəl `typeof` ilə yoxlanmalıdır."
        }
      ],
      "code": "const scores: number[] = [95, 72, 40];\nconst pair: [string, number] = [\"Murad\", 31];\nlet direction: \"left\" | \"right\" = \"left\";\ndirection = \"right\";\n\nfunction describe(value: unknown): string {\n  if (typeof value === \"number\") return `ədəd: ${value.toFixed(1)}`;\n  if (typeof value === \"string\") return `mətn: ${value.toUpperCase()}`;\n  return \"naməlum\";\n}\n\nconsole.log(scores.length, pair[0], direction);\nconsole.log(describe(3), describe(\"ts\"), describe(null));",
      "output": "3 Murad right\nədəd: 3.0 mətn: TS naməlum"
    },
    {
      "id": "interfaces",
      "title": {
        "az": "Interfeyslər və type"
      },
      "simple": {
        "az": "Obyektin quruluşu `interface` və ya `type` ilə təsvir olunur: hansı xassələr var və tipləri nədir. `?` xassəni könüllü, `readonly` dəyişməz edir. Funksiya bu quruluşa uyğun olmayan obyekt alsa, kompilyator xəbərdarlıq edir."
      },
      "points": [
        {
          "az": "`interface User { name: string; age?: number }`."
        },
        {
          "az": "`type Point = { x: number; y: number }` — oxşar, amma union da ola bilər."
        },
        {
          "az": "`readonly id: number` — sonradan dəyişdirilə bilməz."
        },
        {
          "az": "Genişləndirmə: `interface Admin extends User { role: string }`."
        }
      ],
      "code": "interface User {\n  readonly id: number;\n  name: string;\n  age?: number;\n}\n\ninterface Admin extends User {\n  role: \"owner\" | \"editor\";\n}\n\nfunction label(u: User): string {\n  return u.age === undefined ? u.name : `${u.name} (${u.age})`;\n}\n\nconst a: Admin = { id: 1, name: \"Aysel\", role: \"owner\" };\nconst b: User = { id: 2, name: \"Murad\", age: 31 };\nconsole.log(label(a), \"|\", label(b), \"|\", a.role);",
      "output": "Aysel | Murad (31) | owner"
    },
    {
      "id": "unions",
      "title": {
        "az": "Union tiplər və daraltma"
      },
      "simple": {
        "az": "Union (`A | B`) dəyərin bir neçə tipdən biri ola biləcəyini deyir. Daraltma (narrowing) — `typeof`, `in` və ya ortaq \"etiket\" xassəsi ilə hansı tip olduğunu yoxlamaq — TypeScript-in ən güclü xüsusiyyətlərindən biridir."
      },
      "points": [
        {
          "az": "`string | number` — ya mətn, ya ədəd."
        },
        {
          "az": "Etiketli union: hər variantın `kind` xassəsi var, `switch (s.kind)` ilə ayırd edilir."
        },
        {
          "az": "`never` tipi bütün halların işləndiyini yoxlamağa kömək edir."
        }
      ],
      "code": "type Shape =\n  | { kind: \"circle\"; r: number }\n  | { kind: \"rect\"; w: number; h: number };\n\nfunction area(s: Shape): number {\n  switch (s.kind) {\n    case \"circle\":\n      return 3 * s.r * s.r;\n    case \"rect\":\n      return s.w * s.h;\n  }\n}\n\nfunction format(id: string | number): string {\n  return typeof id === \"number\" ? `#${id.toString().padStart(4, \"0\")}` : id.toUpperCase();\n}\n\nconsole.log(area({ kind: \"circle\", r: 1 }), area({ kind: \"rect\", w: 2, h: 3 }));\nconsole.log(format(42), format(\"ab-7\"));",
      "output": "3 6\n#0042 AB-7"
    },
    {
      "id": "functions",
      "title": {
        "az": "Tipli funksiyalar"
      },
      "simple": {
        "az": "Funksiyanın parametrlərinə və nəticəsinə tip yazmaq onun \"müqaviləsini\" aydın edir. Könüllü parametrlər `?` ilə, standart dəyərlər `=` ilə yazılır. Funksiya tipləri callback-ləri təsvir edir."
      },
      "points": [
        {
          "az": "`function add(a: number, b: number): number`."
        },
        {
          "az": "Könüllü: `(name?: string)`; standart: `(name = \"dost\")`."
        },
        {
          "az": "Funksiya tipi: `type Op = (a: number, b: number) => number`."
        },
        {
          "az": "`void` — funksiya heç nə qaytarmır."
        }
      ],
      "code": "type Op = (a: number, b: number) => number;\n\nconst add: Op = (a, b) => a + b;\nconst mul: Op = (a, b) => a * b;\n\nfunction apply(op: Op, x: number, y: number): number {\n  return op(x, y);\n}\n\nfunction greet(name = \"dost\", punct?: string): string {\n  return `Salam, ${name}${punct ?? \"!\"}`;\n}\n\nconsole.log(apply(add, 2, 3), apply(mul, 4, 5));\nconsole.log(greet(), greet(\"Leyla\", \"?\"));",
      "output": "5 20\nSalam, dost! Salam, Leyla?"
    },
    {
      "id": "generics",
      "title": {
        "az": "Generics"
      },
      "simple": {
        "az": "Generic tip parametrli tipdir: \"istənilən tip ola bilər, amma hər yerdə eyni olsun\". Məsələn, `first<T>(items: T[]): T` mətnlər massivi üçün mətn, ədədlər massivi üçün ədəd qaytarır — tip məlumatı itmir."
      },
      "points": [
        {
          "az": "`function first<T>(items: T[]): T | undefined`."
        },
        {
          "az": "Tip avtomatik çıxarılır: `first([1, 2])` — `number`."
        },
        {
          "az": "Məhdudiyyət: `<T extends { length: number }>`."
        },
        {
          "az": "Generic interfeys: `interface ApiResult<T> { data: T; ok: boolean }`."
        }
      ],
      "code": "function first<T>(items: T[]): T | undefined {\n  return items[0];\n}\n\nfunction longest<T extends { length: number }>(a: T, b: T): T {\n  return a.length >= b.length ? a : b;\n}\n\ninterface ApiResult<T> {\n  ok: boolean;\n  data: T;\n}\n\nconst res: ApiResult<string[]> = { ok: true, data: [\"Baku\", \"Ganja\"] };\nconsole.log(first([10, 20]), first([\"a\", \"b\"]));\nconsole.log(longest(\"salam\", \"hi\"), longest([1, 2], [1, 2, 3]).length);\nconsole.log(res.data.join(\", \"));",
      "output": "10 a\nsalam 3\nBaku, Ganja"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər"
      },
      "simple": {
        "az": "TypeScript siniflərə görünürlük (`private`, `protected`, `public`) və `readonly` əlavə edir. Konstruktor parametrində `private` yazmaq sahəni avtomatik yaradır. Sinif interfeysi `implements` ilə tətbiq edə bilər."
      },
      "points": [
        {
          "az": "`constructor(private balance: number)` — qısa yazılış."
        },
        {
          "az": "`readonly owner: string` — yalnız konstruktorda verilir."
        },
        {
          "az": "`abstract class` — birbaşa yaradılmır, yalnız törədilir."
        },
        {
          "az": "`class Account implements Printable` — interfeysə uyğunluq yoxlanır."
        }
      ],
      "code": "interface Printable {\n  print(): string;\n}\n\nclass Account implements Printable {\n  constructor(readonly owner: string, private balance: number = 0) {}\n\n  deposit(amount: number): this {\n    if (amount > 0) this.balance += amount;\n    return this;\n  }\n\n  print(): string {\n    return `${this.owner}: ${this.balance}`;\n  }\n}\n\nconst acc = new Account(\"Aysel\", 100);\nconsole.log(acc.deposit(50).print());",
      "output": "Aysel: 150"
    },
    {
      "id": "utility-types",
      "title": {
        "az": "Köməkçi tiplər"
      },
      "simple": {
        "az": "TypeScript hazır tip \"çeviriciləri\" ilə gəlir: mövcud tipdən yenisini qurmaq üçün. Məsələn, `Partial<User>` bütün xassələri könüllü edir — yeniləmə formaları üçün ideal; `Pick` bir neçə xassəni seçir."
      },
      "points": [
        {
          "az": "`Partial<T>` — hamısı könüllü; `Required<T>` — hamısı məcburi."
        },
        {
          "az": "`Pick<T, \"a\" | \"b\">`, `Omit<T, \"password\">`."
        },
        {
          "az": "`Record<string, number>` — açar-dəyər lüğəti."
        },
        {
          "az": "`keyof T` — xassə adlarının union-u; `typeof obj` — dəyərdən tip."
        }
      ],
      "code": "interface User {\n  id: number;\n  name: string;\n  city: string;\n}\n\nfunction update(user: User, patch: Partial<User>): User {\n  return { ...user, ...patch };\n}\n\ntype PublicUser = Pick<User, \"name\" | \"city\">;\nconst scores: Record<string, number> = { Aysel: 95, Murad: 72 };\n\nconst u: User = { id: 1, name: \"Aysel\", city: \"Baku\" };\nconst moved = update(u, { city: \"Ganja\" });\nconst card: PublicUser = { name: moved.name, city: moved.city };\nconsole.log(card, Object.keys(scores).length);",
      "output": "{ name: 'Aysel', city: 'Ganja' } 2"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
