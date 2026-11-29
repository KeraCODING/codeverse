import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "csharp",
  "codeLang": "csharp",
  "intro": {
    "az": "C# Microsoft-un .NET platformasının əsas dilidir: Windows, veb (ASP.NET), oyunlar (Unity) və mobil tətbiqlər üçün istifadə olunur. Bu dərslik ilk proqramdan siniflərə, kolleksiyalara, LINQ-ə və asinxron koda qədər əsasları izah edir. Kodu .NET SDK ilə `dotnet run` əmri ilə işlədə bilərsiniz."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Müasir C#-da (top-level statements) proqram birbaşa ilk sətirdən başlayır — `class` və `Main` yazmağa ehtiyac yoxdur. Böyük proqramlarda isə yenə siniflər istifadə olunur."
      },
      "points": [
        {
          "az": "Yeni layihə: `dotnet new console -n App`, işə salmaq: `dotnet run`."
        },
        {
          "az": "`Console.WriteLine` çap edib yeni sətrə keçir."
        },
        {
          "az": "`$\"...{x}...\"` — mətn interpolyasiyası."
        }
      ],
      "code": "Console.WriteLine(\"Salam, C#!\");\nvar name = \"Aysel\";\nConsole.WriteLine($\"Xoş gəldin, {name}!\");",
      "output": "Salam, C#!\nXoş gəldin, Aysel!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "C# tipli dildir: `int`, `double`, `bool`, `string`, `decimal`. `var` tipi kompilyatorun özü təyin etsin deyə yazılır, amma tip yenə də sabit qalır."
      },
      "points": [
        {
          "az": "Pul üçün `double` yox, `decimal` istifadə edin (`12.5m`) — yuvarlaqlaşdırma səhvi olmur."
        },
        {
          "az": "`const` kompilyasiya sabitidir, `readonly` sahə yalnız konstruktorda verilir."
        },
        {
          "az": "`string?` — null ola bilən mətn (nullable reference types)."
        }
      ],
      "code": "int age = 24;\ndecimal price = 12.50m;\nbool active = true;\nvar city = \"Baku\";\nconst int Max = 100;\nConsole.WriteLine($\"{city} {age} {price} {active} {Max}\");",
      "output": "Baku 24 12.50 True 100",
      "tip": {
        "az": "Kəsr ədədlərin çapı sistemin regional parametrlərindən asılıdır: Azərbaycan dili parametrlərində `12.50` əvəzinə `12,50` görünə bilər. Həmişə nöqtə lazımdırsa, `ToString(CultureInfo.InvariantCulture)` istifadə edin."
      }
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "`if`, `for`, `while` C ailəsindəki kimidir. `foreach` kolleksiyanı gəzir, `switch` ifadəsi isə dəyər qaytarır və şablonlara (pattern) görə seçim edir."
      },
      "points": [
        {
          "az": "`foreach (var x in list)` — hər element üçün."
        },
        {
          "az": "`switch` ifadəsi: `score switch { >= 90 => \"A\", >= 60 => \"B\", _ => \"F\" }`."
        },
        {
          "az": "`break` və `continue` dövrləri idarə edir."
        }
      ],
      "code": "int[] scores = { 95, 72, 40 };\nforeach (var s in scores)\n{\n    string grade = s switch\n    {\n        >= 90 => \"A\",\n        >= 60 => \"B\",\n        _ => \"F\",\n    };\n    Console.WriteLine($\"{s}: {grade}\");\n}",
      "output": "95: A\n72: B\n40: F"
    },
    {
      "id": "methods",
      "title": {
        "az": "Metodlar"
      },
      "simple": {
        "az": "Metod təkrar istifadə olunan iş parçasıdır. C#-da parametrlərə standart dəyər və adla ötürmə var, qısa metodlar isə `=>` ilə bir sətirdə yazılır."
      },
      "points": [
        {
          "az": "`static int Square(int x) => x * x;` — ifadə gövdəli metod."
        },
        {
          "az": "Standart parametr: `void Greet(string name = \"dost\")`."
        },
        {
          "az": "Adlı arqument: `Greet(name: \"Leyla\")`."
        },
        {
          "az": "`out` və `ref` parametrləri dəyişəni metodun içində dəyişməyə imkan verir."
        }
      ],
      "code": "static int Square(int x) => x * x;\nstatic string Greet(string name = \"dost\") => $\"Salam, {name}!\";\n\nConsole.WriteLine(Square(7));\nConsole.WriteLine(Greet());\nConsole.WriteLine(Greet(name: \"Leyla\"));\n\nif (int.TryParse(\"42\", out int n)) Console.WriteLine(n + 1);",
      "output": "49\nSalam, dost!\nSalam, Leyla!\n43"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər, xassələr və record"
      },
      "simple": {
        "az": "Sinif çertyojdur, obyekt ondan yaradılan nüsxədir. C#-da sahələrə birbaşa yox, xassələr (properties) vasitəsilə çatılır — `get`/`set` qapıçı kimi dəyəri yoxlaya bilər. `record` sadə məlumat tipləri üçündür."
      },
      "points": [
        {
          "az": "Avtomatik xassə: `public string Name { get; set; }`."
        },
        {
          "az": "`init` xassəni yalnız yaradılarkən verməyə imkan verir."
        },
        {
          "az": "`record Point(int X, int Y);` — müqayisə məzmuna görə aparılır."
        },
        {
          "az": "Varislik `: BaseClass`, interfeys `: IInterface`."
        }
      ],
      "code": "var acc = new Account(\"Aysel\", 100);\nacc.Deposit(50);\nConsole.WriteLine(acc.Balance);\nConsole.WriteLine(new Point(2, 3) == new Point(2, 3));\n\nclass Account\n{\n    public string Owner { get; }\n    public decimal Balance { get; private set; }\n    public Account(string owner, decimal start) { Owner = owner; Balance = start; }\n    public void Deposit(decimal amount) { if (amount > 0) Balance += amount; }\n}\n\nrecord Point(int X, int Y);",
      "output": "150\nTrue"
    },
    {
      "id": "collections",
      "title": {
        "az": "Kolleksiyalar"
      },
      "simple": {
        "az": "`List<T>` ölçüsü özü böyüyən siyahı, `Dictionary<K, V>` açar-dəyər lüğətidir. Hər ikisi generikdir: içinə yalnız düzgün tip qoyula bilər."
      },
      "points": [
        {
          "az": "`new List<string> { \"a\", \"b\" }` — `Add`, `Count`, `[i]`."
        },
        {
          "az": "`new Dictionary<string, int>()` — `TryGetValue` açarın olub-olmadığını yoxlayır."
        },
        {
          "az": "Massiv (`int[]`) ölçüsü sabitdir, `List` dəyişkəndir."
        }
      ],
      "code": "var cities = new List<string> { \"Baku\", \"Ganja\" };\ncities.Add(\"Shaki\");\nConsole.WriteLine($\"{string.Join(\", \", cities)} ({cities.Count})\");\n\nvar stock = new Dictionary<string, int> { [\"apples\"] = 12 };\nstock[\"pears\"] = 0;\nif (stock.TryGetValue(\"plums\", out var n)) Console.WriteLine(n);\nelse Console.WriteLine(\"plums: yoxdur\");",
      "output": "Baku, Ganja, Shaki (3)\nplums: yoxdur"
    },
    {
      "id": "linq",
      "title": {
        "az": "LINQ"
      },
      "simple": {
        "az": "LINQ kolleksiyalara SQL kimi sual verməkdir: \"cüt olanları seç, kvadratını al, sırala\". Hər addım bir metoddur və zəncir kimi birləşir."
      },
      "points": [
        {
          "az": "`Where` süzür, `Select` çevirir, `OrderBy` sıralayır."
        },
        {
          "az": "`Sum`, `Count`, `Average`, `First` nəticəni hesablayır."
        },
        {
          "az": "`using System.Linq;` lazımdır (müasir layihələrdə avtomatik qoşulur)."
        }
      ],
      "code": "int[] nums = { 5, 2, 8, 1, 6 };\nvar evenSquares = nums.Where(n => n % 2 == 0).Select(n => n * n).OrderBy(n => n);\nConsole.WriteLine(string.Join(\" \", evenSquares));\nConsole.WriteLine($\"Cəm: {nums.Sum()}, orta: {nums.Average()}\");",
      "output": "4 36 64\nCəm: 22, orta: 4.4",
      "tip": {
        "az": "Kəsr ədədlərin çapı sistemin regional parametrlərindən asılıdır: Azərbaycan dili parametrlərində `12.50` əvəzinə `12,50` görünə bilər. Həmişə nöqtə lazımdırsa, `ToString(CultureInfo.InvariantCulture)` istifadə edin."
      }
    },
    {
      "id": "async-errors",
      "title": {
        "az": "Asinxron kod və istisnalar"
      },
      "simple": {
        "az": "`async`/`await` restoranda sifariş verməyə bənzəyir: sifariş verib gözləyərkən başqa işlə məşğul olmaq olar, yemək hazır olanda `await` nəticəni götürür. Problemlər istisna ilə bildirilir və `try/catch` ilə tutulur."
      },
      "points": [
        {
          "az": "`async Task<int> LoadAsync()` — asinxron metod; çağıran `await` yazır."
        },
        {
          "az": "`Task.Delay` gözləməni bloklamadan təqlid edir."
        },
        {
          "az": "`try { } catch (Exception ex) { }` — istisnanı tutmaq; `finally` həmişə işləyir."
        }
      ],
      "code": "static async Task<int> LoadScoreAsync()\n{\n    await Task.Delay(100);\n    return 42;\n}\n\ntry\n{\n    int score = await LoadScoreAsync();\n    Console.WriteLine($\"Bal: {score}\");\n    int zero = 0;\n    Console.WriteLine(10 / zero);\n}\ncatch (DivideByZeroException ex)\n{\n    Console.WriteLine($\"Xəta: {ex.GetType().Name}\");\n}",
      "output": "Bal: 42\nXəta: DivideByZeroException"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
