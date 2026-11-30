import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "julia",
  "codeLang": "julia",
  "intro": {
    "az": "Julia elmi hesablamalar, məlumat elmi və maşın öyrənməsi üçün yaradılıb: Python kimi rahat yazılır, amma C-yə yaxın sürətlə işləyir. Bu dərslik əsaslardan massivlərə, funksiyalara, çoxlu dispetçerə (multiple dispatch), tiplərə və performansa qədər izah edir. Kodu Julia REPL-də və ya `julia fayl.jl` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Julia kodu Python-a bənzəyir, amma bloklar `end` ilə bitir. `println` çap edir, `$` dəyəri mətnin içinə yerləşdirir. Julia Unicode-u sevir: dəyişən adı `α` və ya `π` ola bilər."
      },
      "points": [
        {
          "az": "`println(\"Salam\")` — çap edib yeni sətrə keçir."
        },
        {
          "az": "Mətn içində: `\"Yaş: $age\"` və ya `\"$(a + b)\"`."
        },
        {
          "az": "Şərh `#` ilə, çoxsətirli `#= ... =#` ilə yazılır."
        },
        {
          "az": "REPL-də `?` yazıb istənilən funksiyanın sənədini görmək olar."
        }
      ],
      "code": "name = \"Alice\"\nprintln(\"Salam, Julia!\")\nprintln(\"Xoş gəldin, $name!\")\nprintln(\"2 + 3 = $(2 + 3)\")",
      "output": "Salam, Julia!\nXoş gəldin, Alice!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Julia dinamik tiplidir, amma hər dəyərin dəqiq tipi var və kompilyator ondan sürət üçün istifadə edir. Ədədlər riyazi yazılışa yaxındır: `2x` — `2 * x` deməkdir."
      },
      "points": [
        {
          "az": "Tiplər: `Int64`, `Float64`, `Bool`, `String`, `Char`, `Rational` (`1//3`), `Complex` (`1 + 2im`)."
        },
        {
          "az": "`typeof(x)` tipi göstərir."
        },
        {
          "az": "`÷` tam bölmə, `^` qüvvət, `%` qalıq."
        },
        {
          "az": "Rasional ədədlər dəqiqdir: `1//3 + 1//6 == 1//2`."
        }
      ],
      "code": "x = 3\nprice = 12.5\nprintln(2x + 1, \" \", typeof(x), \" \", typeof(price))\nprintln(7 ÷ 2, \" \", 2^10, \" \", 1//3 + 1//6)\nprintln(sqrt(-1 + 0im))",
      "output": "7 Int64 Float64\n3 1024 1//2\n0.0 + 1.0im"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if/elseif/else/end`, dövrlər `for` və `while`. Diapazon `1:5` şəklindədir və 5 daxildir. Ternar operator `şərt ? a : b` qısa seçim üçündür."
      },
      "points": [
        {
          "az": "`for i in 1:5 ... end`, addımlı: `1:2:9`."
        },
        {
          "az": "`&&` və `||` qısa dövrəli operatorlardır; `x > 0 && println(x)` kimi də istifadə olunur."
        },
        {
          "az": "`break` və `continue` dövrləri idarə edir."
        }
      ],
      "code": "for score in [95, 72, 40]\n    grade = score >= 90 ? \"A\" : score >= 60 ? \"B\" : \"F\"\n    println(\"$score: $grade\")\nend\ntotal = 0\nfor i in 1:5\n    global total += i\nend\nprintln(\"Cəm: $total\")",
      "output": "95: A\n72: B\n40: F\nCəm: 15",
      "tip": {
        "az": "Skript faylında qlobal dəyişəni dövr içində dəyişmək üçün `global` yazılır. Funksiyanın içində buna ehtiyac yoxdur — və orada kod həm də daha sürətlidir."
      }
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya `function ... end` və ya qısa formada `f(x) = ...` yazılır. Nöqtə sintaksisi (`f.(v)`) istənilən funksiyanı vektorun hər elementinə tətbiq edir — dövr yazmadan."
      },
      "points": [
        {
          "az": "Qısa forma: `square(x) = x^2`."
        },
        {
          "az": "Açar sözlü arqumentlər `;`-dən sonra: `greet(name; punct=\"!\")`."
        },
        {
          "az": "Anonim funksiya: `x -> x * 2`."
        },
        {
          "az": "Yayımlama (broadcasting): `square.([1, 2, 3])` və ya `[1, 2, 3] .^ 2`."
        }
      ],
      "code": "square(x) = x^2\n\nfunction greet(name = \"dost\"; punct = \"!\")\n    return \"Salam, $name$punct\"\nend\n\nprintln(greet())\nprintln(greet(\"Laura\"; punct = \"?\"))\nprintln(square.([1, 2, 3]))\nprintln(map(x -> x * 10, 1:3))",
      "output": "Salam, dost!\nSalam, Laura?\n[1, 4, 9]\n[10, 20, 30]"
    },
    {
      "id": "arrays",
      "title": {
        "az": "Massivlər və matrislər"
      },
      "simple": {
        "az": "Julia massivləri elmi hesablama üçün yaradılıb: vektorlar, matrislər və çoxölçülü massivlər dilin təbii hissəsidir. İndekslər 1-dən başlayır. Xətti cəbr (`LinearAlgebra`) standart kitabxanadadır."
      },
      "points": [
        {
          "az": "Vektor: `[1, 2, 3]`; matris: `[1 2; 3 4]` (boşluq sütun, `;` sətir ayırır)."
        },
        {
          "az": "`push!(v, 4)` — `!` ilə bitən funksiyalar arqumenti dəyişir."
        },
        {
          "az": "`sum`, `maximum`, `length`, `size`, `sort`."
        },
        {
          "az": "`A * B` matris hasili, `A .* B` element-element hasil, `A'` transpozisiya."
        }
      ],
      "code": "v = [5, 2, 8]\npush!(v, 1)\nprintln(sort(v), \" \", sum(v))\nprintln(filter(iseven, v))\n\nA = [1 2; 3 4]\nprintln(A * A)\nprintln(A .* A)\nprintln(size(A))",
      "output": "[1, 2, 5, 8] 16\n[2, 8]\n[7 10; 15 22]\n[1 4; 9 16]\n(2, 2)"
    },
    {
      "id": "dispatch",
      "title": {
        "az": "Çoxlu dispetçer (multiple dispatch)"
      },
      "simple": {
        "az": "Julia-nın əsas ideyası: eyni adlı funksiyanın müxtəlif tiplər üçün ayrı versiyaları (metodları) olur və hansının işləyəcəyi bütün arqumentlərin tipinə görə seçilir. Bu, kitabxanaların bir-biri ilə asanlıqla birləşməsinə imkan verir."
      },
      "points": [
        {
          "az": "`area(c::Circle) = ...` və `area(r::Rect) = ...` — eyni funksiya, iki metod."
        },
        {
          "az": "`::` tip annotasiyasıdır."
        },
        {
          "az": "`methods(area)` funksiyanın bütün metodlarını göstərir."
        },
        {
          "az": "Mövcud funksiyaya öz tipiniz üçün metod əlavə etmək olar: `Base.show`, `Base.:+`."
        }
      ],
      "code": "describe(x::Int) = \"tam ədəd: $x\"\ndescribe(x::Float64) = \"kəsr: $x\"\ndescribe(x::String) = \"mətn: \\\"$x\\\"\"\ndescribe(x, y) = \"iki dəyər: $x və $y\"\n\nprintln(describe(42))\nprintln(describe(2.5))\nprintln(describe(\"salam\"))\nprintln(describe(1, \"a\"))",
      "output": "tam ədəd: 42\nkəsr: 2.5\nmətn: \"salam\"\niki dəyər: 1 və a"
    },
    {
      "id": "types",
      "title": {
        "az": "Öz tiplərimiz: struct"
      },
      "simple": {
        "az": "`struct` yeni tip yaradır; standart olaraq dəyişməzdir. Dəyişkən tip üçün `mutable struct` yazılır. Julia-da siniflər yoxdur — metodlar tipin içində deyil, ayrıca funksiyalar kimi yazılır və dispetçer ilə seçilir."
      },
      "points": [
        {
          "az": "`struct Point x::Float64; y::Float64 end` — `Point(1.0, 2.0)` ilə yaradılır."
        },
        {
          "az": "`mutable struct Account owner::String; balance::Float64 end`."
        },
        {
          "az": "Abstrakt tip: `abstract type Shape end`, `struct Circle <: Shape ... end`."
        }
      ],
      "code": "abstract type Shape end\n\nstruct Circle <: Shape\n    r::Float64\nend\n\nstruct Rect <: Shape\n    w::Float64\n    h::Float64\nend\n\narea(c::Circle) = 3 * c.r^2\narea(r::Rect) = r.w * r.h\n\nshapes = Shape[Circle(1), Rect(2, 3)]\nprintln(area.(shapes))\nprintln(sum(area, shapes))",
      "output": "[3.0, 6.0]\n9.0"
    },
    {
      "id": "performance",
      "title": {
        "az": "Performans və xətalar"
      },
      "simple": {
        "az": "Julia kodu ilk çağırışda həmin tiplər üçün maşın koduna kompilyasiya olunur (JIT), sonrakı çağırışlar çox sürətlidir. Sürət üçün kodu funksiyalara yerləşdirin və tiplərin sabit qalmasına diqqət edin. Xətalar `try/catch` ilə tutulur."
      },
      "points": [
        {
          "az": "`@time f(x)` — vaxt və yaddaşı ölçür (ilk dəfə kompilyasiya vaxtı da daxildir)."
        },
        {
          "az": "Qlobal dəyişənlərdən qaçın — funksiya içində kod daha sürətlidir."
        },
        {
          "az": "`throw(ArgumentError(\"...\"))` və `try ... catch e ... end`."
        },
        {
          "az": "Paketlər: `using Pkg; Pkg.add(\"DataFrames\")`."
        }
      ],
      "code": "function sum_squares(n)\n    s = 0\n    for i in 1:n\n        s += i^2\n    end\n    return s\nend\n\nprintln(sum_squares(1000))\n\nfunction safe_sqrt(x)\n    x < 0 && throw(DomainError(x, \"mənfi ədəd\"))\n    return sqrt(x)\nend\n\ntry\n    safe_sqrt(-4)\ncatch e\n    println(\"Xəta: \", e.msg)\nend",
      "output": "333833500\nXəta: mənfi ədəd"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
