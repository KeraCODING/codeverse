import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "rust",
  "codeLang": "rust",
  "intro": {
    "az": "Rust həm C qədər sürətli, həm də yaddaş baxımından təhlükəsizdir: kompilyator proqramın çökməsinə səbəb olan səhvlərin çoxunu işə salmazdan əvvəl tapır. Bu dərslik ilk proqramdan sahiblik (ownership) qaydalarına, strukturlara, enum-lara, xəta idarəetməsinə və trait-lərə qədər əsasları izah edir. Kodu `cargo run` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Rust proqramı `fn main()` ilə başlayır. `println!` sonunda `!` olduğu üçün makrodur — funksiyaya bənzəyir, amma kompilyasiya zamanı kod yaradır."
      },
      "points": [
        {
          "az": "Yeni layihə: `cargo new app`, işə salmaq: `cargo run`."
        },
        {
          "az": "`{}` yer tutucusu dəyəri çap edir, `{:?}` isə debug formatında."
        },
        {
          "az": "Hər əmr `;` ilə bitir; son ifadə `;`-siz yazılarsa, blokun nəticəsi olur."
        }
      ],
      "code": "fn main() {\n    println!(\"Salam, Rust!\");\n    let name = \"Aysel\";\n    println!(\"Xoş gəldin, {name}!\");\n}",
      "output": "Salam, Rust!\nXoş gəldin, Aysel!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və dəyişməzlik"
      },
      "simple": {
        "az": "Rust-da dəyişənlər standart olaraq dəyişməzdir — möhürlənmiş zərf kimi. Dəyişdirmək istəyirsinizsə, bunu `mut` ilə açıq deməlisiniz. Bu, təsadüfi dəyişikliklərin qarşısını alır."
      },
      "points": [
        {
          "az": "`let x = 5;` dəyişməz, `let mut y = 5;` dəyişkəndir."
        },
        {
          "az": "Tiplər: `i32`, `i64`, `u32`, `f64`, `bool`, `char`, `&str`, `String`."
        },
        {
          "az": "Eyni adla yenidən `let` yazmaq (shadowing) yeni dəyişən yaradır."
        }
      ],
      "code": "fn main() {\n    let age: i32 = 24;\n    let mut score = 70;\n    score += 5;\n    let price = 12.5_f64;\n    let city = \"Baku\";\n    println!(\"{age} {score} {price} {city}\");\n}",
      "output": "24 75 12.5 Baku"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Rust-da `if` ifadədir — dəyər qaytarır. Dövrlər: `loop` (sonsuz), `while` və `for`. `match` isə çox güclü seçim alətidir: bütün halların nəzərə alınmasını kompilyator yoxlayır."
      },
      "points": [
        {
          "az": "`let kind = if n % 2 == 0 { \"cüt\" } else { \"tək\" };`."
        },
        {
          "az": "`for i in 1..=3` — 1-dən 3-ə qədər (3 daxil)."
        },
        {
          "az": "`match` bütün mümkün halları əhatə etməlidir; qalanlar üçün `_`."
        }
      ],
      "code": "fn main() {\n    for n in 1..=4 {\n        let kind = if n % 2 == 0 { \"cüt\" } else { \"tək\" };\n        let size = match n {\n            1 => \"kiçik\",\n            2 | 3 => \"orta\",\n            _ => \"böyük\",\n        };\n        println!(\"{n}: {kind}, {size}\");\n    }\n}",
      "output": "1: tək, kiçik\n2: cüt, orta\n3: tək, orta\n4: cüt, böyük"
    },
    {
      "id": "ownership",
      "title": {
        "az": "Sahiblik və borc alma"
      },
      "simple": {
        "az": "Rust-ın əsas ideyası: hər dəyərin bir sahibi var. Dəyəri başqasına versəniz (move), artıq sizin deyil. Borc vermək (`&`) isə kitabı oxumağa vermək kimidir: sahib dəyişmir, kitab geri qayıdır. Bu qaydalar zibil toplayıcı olmadan yaddaş təhlükəsizliyi verir."
      },
      "points": [
        {
          "az": "`let b = a;` — `String` kimi tiplər köçürülür, `a` artıq istifadə oluna bilməz."
        },
        {
          "az": "`&s` dəyişməz borc, `&mut s` dəyişkən borcdur."
        },
        {
          "az": "Eyni anda ya çoxlu dəyişməz borc, ya da yalnız bir dəyişkən borc ola bilər."
        },
        {
          "az": "Sahib əhatə dairəsindən çıxanda dəyər avtomatik silinir."
        }
      ],
      "code": "fn length(s: &String) -> usize {\n    s.len()\n}\n\nfn add_exclaim(s: &mut String) {\n    s.push('!');\n}\n\nfn main() {\n    let mut text = String::from(\"Salam\");\n    println!(\"{}\", length(&text));\n    add_exclaim(&mut text);\n    let moved = text; // sahiblik köçdü\n    println!(\"{moved}\");\n}",
      "output": "5\nSalam!"
    },
    {
      "id": "collections",
      "title": {
        "az": "Vec, String və HashMap"
      },
      "simple": {
        "az": "`Vec` ölçüsü dəyişən siyahıdır, `HashMap` açar-dəyər lüğətidir. `String` dəyişkən mətn, `&str` isə mətnə baxışdır (məsələn, kod içindəki sabit mətn)."
      },
      "points": [
        {
          "az": "`let mut v = vec![1, 2]; v.push(3);`."
        },
        {
          "az": "`v.iter().map(|x| x * 2).collect::<Vec<_>>()` — iteratorlarla çevirmə."
        },
        {
          "az": "`HashMap` sürətlidir, amma sırasızdır; nümunədəki `BTreeMap` açarları sıralı saxlayır. Hər ikisində `insert`, `get` (nəticə `Option`) var."
        },
        {
          "az": "`*map.entry(k).or_insert(0) += 1` — sayğac üçün tipik üsul."
        }
      ],
      "code": "use std::collections::BTreeMap;\n\nfn main() {\n    let v = vec![3, 1, 4, 1, 5];\n    let doubled: Vec<i32> = v.iter().map(|x| x * 2).collect();\n    println!(\"{:?} cəm={}\", doubled, v.iter().sum::<i32>());\n\n    let mut counts = BTreeMap::new();\n    for w in \"to be or not to be\".split(' ') {\n        *counts.entry(w).or_insert(0) += 1;\n    }\n    println!(\"{:?}\", counts);\n}",
      "output": "[6, 2, 8, 2, 10] cəm=14\n{\"be\": 2, \"not\": 1, \"or\": 1, \"to\": 2}"
    },
    {
      "id": "structs-enums",
      "title": {
        "az": "Strukturlar və enum-lar"
      },
      "simple": {
        "az": "Struktur məlumatı bir yerə toplayır, `impl` bloku isə ona metodlar əlavə edir. Enum bir neçə variantdan birini saxlayır və hər variantın öz məlumatı ola bilər — `match` ilə hər variant ayrıca işlənir."
      },
      "points": [
        {
          "az": "`struct Point { x: f64, y: f64 }` və `impl Point { fn len(&self) -> f64 { ... } }`."
        },
        {
          "az": "`#[derive(Debug)]` `{:?}` ilə çap etməyə imkan verir."
        },
        {
          "az": "`enum Shape { Circle(f64), Rect(f64, f64) }` — məlumatlı variantlar."
        },
        {
          "az": "`Option<T>`: `Some(x)` və ya `None` — Rust-da `null` yoxdur."
        }
      ],
      "code": "#[derive(Debug)]\nenum Shape {\n    Circle(f64),\n    Rect(f64, f64),\n}\n\nimpl Shape {\n    fn area(&self) -> f64 {\n        match self {\n            Shape::Circle(r) => 3.14 * r * r,\n            Shape::Rect(w, h) => w * h,\n        }\n    }\n}\n\nfn main() {\n    let shapes = [Shape::Circle(1.0), Shape::Rect(2.0, 3.0)];\n    for s in &shapes {\n        println!(\"{:?} -> {:.2}\", s, s.area());\n    }\n}",
      "output": "Circle(1.0) -> 3.14\nRect(2.0, 3.0) -> 6.00"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar: Result və ?"
      },
      "simple": {
        "az": "Rust-da xəta `Result` dəyəridir: ya `Ok(nəticə)`, ya da `Err(xəta)`. `?` operatoru \"xəta varsa, dərhal qaytar\" deməkdir — xəta yoxlamasını bir simvola endirir."
      },
      "points": [
        {
          "az": "`fn parse(s: &str) -> Result<i32, String>`."
        },
        {
          "az": "`match` və ya `if let Ok(x) = ...` ilə nəticəni yoxlamaq."
        },
        {
          "az": "`?` yalnız `Result`/`Option` qaytaran funksiyada işləyir."
        },
        {
          "az": "`unwrap()` xəta olanda proqramı dayandırır — yalnız sınaq kodunda istifadə edin."
        }
      ],
      "code": "fn parse_age(s: &str) -> Result<u32, String> {\n    let n: u32 = s.trim().parse().map_err(|_| format!(\"'{s}' ədəd deyil\"))?;\n    if n > 150 {\n        return Err(String::from(\"yaş çox böyükdür\"));\n    }\n    Ok(n)\n}\n\nfn main() {\n    for input in [\"24\", \"iyirmi\", \"200\"] {\n        match parse_age(input) {\n            Ok(n) => println!(\"Yaş: {n}\"),\n            Err(e) => println!(\"Xəta: {e}\"),\n        }\n    }\n}",
      "output": "Yaş: 24\nXəta: 'iyirmi' ədəd deyil\nXəta: yaş çox böyükdür"
    },
    {
      "id": "traits",
      "title": {
        "az": "Trait-lər"
      },
      "simple": {
        "az": "Trait bacarıqlar siyahısıdır: \"bu tip səs çıxara bilir\". Hər tip trait-i öz yolu ilə həyata keçirir, funksiyalar isə konkret tipi yox, bacarığı tələb edir. Bu, başqa dillərdəki interfeyslərə bənzəyir."
      },
      "points": [
        {
          "az": "`trait Speak { fn speak(&self) -> String; }`."
        },
        {
          "az": "`impl Speak for Dog { ... }` — tip üçün həyata keçirmə."
        },
        {
          "az": "`fn talk(x: &impl Speak)` — bacarığı olan istənilən tipi qəbul edir."
        },
        {
          "az": "Standart trait-lər: `Debug`, `Clone`, `PartialEq`, `Display`."
        }
      ],
      "code": "trait Speak {\n    fn speak(&self) -> String;\n}\n\nstruct Dog;\nstruct Cat;\n\nimpl Speak for Dog {\n    fn speak(&self) -> String { String::from(\"Hav!\") }\n}\nimpl Speak for Cat {\n    fn speak(&self) -> String { String::from(\"Miyav!\") }\n}\n\nfn talk(x: &impl Speak) {\n    println!(\"{}\", x.speak());\n}\n\nfn main() {\n    talk(&Dog);\n    talk(&Cat);\n}",
      "output": "Hav!\nMiyav!"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
