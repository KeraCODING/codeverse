import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "swift",
  "codeLang": "swift",
  "intro": {
    "az": "Swift Apple-ın iOS, macOS, watchOS və visionOS tətbiqləri üçün yaratdığı müasir, sürətli və təhlükəsiz dildir. Bu dərslik dəyişənlərdən optional-lara, kolleksiyalara, struct və class-lara, protokollara və asinxron koda qədər əsasları izah edir. Kodu Xcode Playground-da və ya `swift fayl.swift` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Swift kodu sadə və oxunaqlıdır: `main` funksiyası, nöqtəli vergül lazım deyil. `print` çap edir, `\\(…)` isə dəyəri mətnin içinə yerləşdirir (string interpolation)."
      },
      "points": [
        {
          "az": "`print(\"Salam\")` — çap edir və yeni sətrə keçir."
        },
        {
          "az": "Mətn içində dəyər: `\"Yaş: \\(age)\"`."
        },
        {
          "az": "Şərh `//` və `/* */` ilə yazılır."
        }
      ],
      "code": "let name = \"Alice\"\nprint(\"Salam, Swift!\")\nprint(\"Xoş gəldin, \\(name)!\")\nprint(\"2 + 3 = \\(2 + 3)\")",
      "output": "Salam, Swift!\nXoş gəldin, Alice!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "let, var və tiplər"
      },
      "simple": {
        "az": "Swift-də iki cür dəyişən var: `let` sabitdir (bir dəfə verilir), `var` dəyişə bilər. Apple tövsiyə edir: həmişə `let` ilə başlayın, yalnız lazım olanda `var` edin. Tip çox vaxt avtomatik təyin olunur, amma Swift ciddi tiplidir — `Int` ilə `Double`-u birbaşa toplamaq olmaz."
      },
      "points": [
        {
          "az": "`let pi = 3.14` — sabit; `var count = 0` — dəyişən."
        },
        {
          "az": "Tiplər: `Int`, `Double`, `Bool`, `String`, `Character`."
        },
        {
          "az": "Açıq tip: `let price: Double = 12`."
        },
        {
          "az": "Tip çevirmə: `Double(count)`, `String(42)`, `Int(\"7\")` (sonuncu optional qaytarır)."
        }
      ],
      "code": "let city = \"Baku\"\nvar age = 24\nage += 1\nlet price: Double = 12.5\nlet qty = 3\nlet total = price * Double(qty)\nprint(city, age, total)",
      "output": "Baku 25 37.5"
    },
    {
      "id": "optionals",
      "title": {
        "az": "Optional-lar: dəyər ola da bilər, olmaya da"
      },
      "simple": {
        "az": "Optional bir qutudur: içində dəyər ola bilər və ya boş (`nil`) ola bilər. Swift sizi qutunu açmazdan əvvəl yoxlamağa məcbur edir — bu, \"null\" xətalarının qarşısını alır. Tipin sonundakı `?` onun optional olduğunu göstərir."
      },
      "points": [
        {
          "az": "`var nickname: String? = nil` — optional mətn."
        },
        {
          "az": "`if let n = nickname { ... }` — dəyər varsa açır."
        },
        {
          "az": "`guard let n = x else { return }` — dəyər yoxdursa erkən çıxış."
        },
        {
          "az": "`nickname ?? \"qonaq\"` — boşdursa standart dəyər."
        },
        {
          "az": "`!` ilə məcburi açmaq (`x!`) dəyər yoxdursa proqramı çökdürür — çalışın istifadə etməyin."
        }
      ],
      "code": "let input = \"42\"\nif let number = Int(input) {\n    print(\"Ədəd: \\(number)\")\n}\nlet bad = Int(\"abc\")\nprint(bad ?? 0)\nlet nickname: String? = nil\nprint(\"Salam, \\(nickname ?? \"qonaq\")!\")",
      "output": "Ədəd: 42\n0\nSalam, qonaq!"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Swift-də `if` şərtində mötərizə lazım deyil, amma fiqurlu mötərizə məcburidir. `switch` çox güclüdür: diapazonları, kortejləri yoxlaya bilər və bütün halları əhatə etməlidir. Dövrlər `for-in` və `while`."
      },
      "points": [
        {
          "az": "`for i in 1...5` — 5 daxil; `1..<5` — 5 daxil deyil."
        },
        {
          "az": "`switch` hallarında `break` yazmaq lazım deyil."
        },
        {
          "az": "`case 90...:` — 90 və yuxarı."
        }
      ],
      "code": "for score in [95, 72, 40] {\n    let grade: String\n    switch score {\n    case 90...: grade = \"A\"\n    case 60..<90: grade = \"B\"\n    default: grade = \"F\"\n    }\n    print(\"\\(score): \\(grade)\")\n}",
      "output": "95: A\n72: B\n40: F"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və closure-lar"
      },
      "simple": {
        "az": "Swift funksiyalarının parametrlərinin \"xarici adı\" (etiketi) var — çağırış cümlə kimi oxunur: `greet(person: \"Alice\")`. `_` etiketi götürür. Closure adsız funksiyadır və `map`, `filter`, `sorted` kimi metodlara ötürülür."
      },
      "points": [
        {
          "az": "`func add(_ a: Int, _ b: Int) -> Int { a + b }`."
        },
        {
          "az": "Standart dəyər: `func greet(_ name: String = \"dost\")`."
        },
        {
          "az": "Closure: `{ $0 * 2 }` — `$0` birinci arqumentdir."
        },
        {
          "az": "Bir ifadəli funksiyada `return` yazmamaq olar."
        }
      ],
      "code": "func greet(_ name: String = \"dost\") -> String {\n    \"Salam, \\(name)!\"\n}\n\nfunc area(width w: Int, height h: Int) -> Int { w * h }\n\nprint(greet())\nprint(greet(\"Laura\"))\nprint(area(width: 3, height: 4))\nprint([1, 2, 3, 4].filter { $0 % 2 == 0 }.map { $0 * 10 })",
      "output": "Salam, dost!\nSalam, Laura!\n12\n[20, 40]"
    },
    {
      "id": "collections",
      "title": {
        "az": "Massiv, lüğət və çoxluq"
      },
      "simple": {
        "az": "Swift-in üç əsas kolleksiyası var: `Array` (sıralı siyahı), `Dictionary` (açar-dəyər) və `Set` (təkrarsız elementlər). `let` ilə elan olunan kolleksiya dəyişməzdir."
      },
      "points": [
        {
          "az": "`var nums = [5, 2, 8]`, `nums.append(1)`, `nums.count`, `nums.sorted()`."
        },
        {
          "az": "`var age = [\"Alice\": 24]`, `age[\"Alice\"]` optional qaytarır."
        },
        {
          "az": "`Set([1, 2, 2])` — `{1, 2}`."
        },
        {
          "az": "`reduce(0, +)` — cəm."
        }
      ],
      "code": "var nums = [5, 2, 8]\nnums.append(1)\nprint(nums.sorted(), nums.reduce(0, +))\n\nvar ages = [\"Alice\": 24, \"Mason\": 31]\nages[\"Laura\"] = 19\nprint(ages[\"Mason\"] ?? 0, ages.count)\nprint(Set([1, 2, 2, 3]).count)",
      "output": "[1, 2, 5, 8] 16\n31 3\n3"
    },
    {
      "id": "types",
      "title": {
        "az": "struct, class və protocol"
      },
      "simple": {
        "az": "`struct` dəyər tipidir: kopyalananda ayrıca nüsxə yaranır. `class` istinad tipidir: kopyalar eyni obyektə baxır. Swift-də adətən `struct` seçilir (SwiftUI də struct-lar üzərində qurulub). `protocol` tiplərin hansı xüsusiyyətlərə malik olmalı olduğunu təsvir edir."
      },
      "points": [
        {
          "az": "`struct Point { var x, y: Int }` — avtomatik konstruktor alır."
        },
        {
          "az": "Struct-ın xassəsini dəyişən metod `mutating` ilə işarələnir."
        },
        {
          "az": "`protocol Shape { func area() -> Double }` — müqavilə."
        },
        {
          "az": "`enum` də metodlar və əlaqəli dəyərlər daşıya bilər."
        }
      ],
      "code": "protocol Shape {\n    func area() -> Double\n}\n\nstruct Rect: Shape {\n    var w: Double, h: Double\n    func area() -> Double { w * h }\n}\n\nstruct Circle: Shape {\n    var r: Double\n    func area() -> Double { 3 * r * r }\n}\n\nlet shapes: [Shape] = [Rect(w: 2, h: 3), Circle(r: 1)]\nprint(shapes.map { $0.area() })\n\nvar a = Rect(w: 1, h: 1)\nvar b = a\nb.w = 10\nprint(a.w, b.w)",
      "output": "[6.0, 3.0]\n1.0 10.0"
    },
    {
      "id": "errors-async",
      "title": {
        "az": "Xətalar və async/await"
      },
      "simple": {
        "az": "Xəta ata bilən funksiya `throws` ilə işarələnir və `try` ilə çağırılır; xəta `do/catch` ilə tutulur. Şəbəkə sorğusu kimi uzun işlər `async` funksiyalarda yazılır və `await` ilə gözlənilir — kod ardıcıl görünür, amma interfeys donmur."
      },
      "points": [
        {
          "az": "`enum BankError: Error { case insufficient }` — öz xəta tipiniz."
        },
        {
          "az": "`try`, `try?` (xəta olsa `nil`), `try!` (xəta olsa çökür)."
        },
        {
          "az": "`func load() async throws -> Data` — asinxron və xəta ata bilən."
        },
        {
          "az": "`let data = try await load()`."
        }
      ],
      "code": "enum BankError: Error {\n    case insufficient(need: Int)\n}\n\nfunc withdraw(_ amount: Int, from balance: Int) throws -> Int {\n    guard amount <= balance else {\n        throw BankError.insufficient(need: amount - balance)\n    }\n    return balance - amount\n}\n\ndo {\n    print(try withdraw(30, from: 100))\n    print(try withdraw(200, from: 100))\n} catch BankError.insufficient(let need) {\n    print(\"Çatışmır: \\(need)\")\n}",
      "output": "70\nÇatışmır: 100"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
