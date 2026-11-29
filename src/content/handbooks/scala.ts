import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "scala",
  "codeLang": "scala",
  "intro": {
    "az": "Scala obyekt yönümlü və funksional proqramlaşdırmanı birləşdirən JVM dilidir. Apache Spark (böyük məlumat emalı), Kafka və bir çox yüksək yüklü backend sistem Scala ilə yazılıb. Bu dərslik Scala 3 sintaksisi ilə dəyişənlərdən case class-lara, kolleksiyalara və Option-a qədər əsasları izah edir. Kodu scastie.scala-lang.org-da və ya `scala-cli run fayl.scala` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Scala 3-də proqram `@main` ilə işarələnmiş funksiyadan başlayır. Sintaksis qısadır: nöqtəli vergül lazım deyil, bloklar girinti ilə də yazıla bilər. `s\"...\"` mətn içində `$` ilə dəyər yerləşdirir."
      },
      "points": [
        {
          "az": "`println` çap edir."
        },
        {
          "az": "Mətn interpolyasiyası: `s\"Salam, $name\"` və ya `s\"${a + b}\"`."
        },
        {
          "az": "Scala 3-də fiqurlu mötərizələr əvəzinə girintidən istifadə etmək olar."
        }
      ],
      "code": "@main def hello(): Unit =\n  val name = \"Aysel\"\n  println(\"Salam, Scala!\")\n  println(s\"Xoş gəldin, $name!\")\n  println(s\"2 + 3 = ${2 + 3}\")",
      "output": "Salam, Scala!\nXoş gəldin, Aysel!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "val, var və tiplər"
      },
      "simple": {
        "az": "`val` dəyişməzdir, `var` dəyişə bilər. Funksional üslubda demək olar həmişə `val` istifadə olunur. Tip avtomatik çıxarılır, amma açıq da yazıla bilər: `val x: Int = 5`."
      },
      "points": [
        {
          "az": "Tiplər: `Int`, `Long`, `Double`, `Boolean`, `Char`, `String`, `Unit` (heç nə)."
        },
        {
          "az": "`if` ifadədir və dəyər qaytarır."
        },
        {
          "az": "`f\"$price%.2f\"` — formatlı interpolyasiya."
        },
        {
          "az": "Çevirmə: `\"42\".toInt`, `\"abc\".toIntOption`."
        }
      ],
      "code": "@main def vars(): Unit =\n  val city = \"Baku\"\n  var age = 24\n  age += 1\n  val price: Double = 12.5\n  println(s\"$city $age ${price * 3}\")\n  println(f\"Cəm: ${price * 3}%.2f AZN\")\n  println(\"abc\".toIntOption)",
      "output": "Baku 25 37.5\nCəm: 37.50 AZN\nNone"
    },
    {
      "id": "control",
      "title": {
        "az": "if, match və dövrlər"
      },
      "simple": {
        "az": "`match` Scala-nın ən güclü alətlərindən biridir: dəyərləri, tipləri və strukturları nümunəyə görə yoxlayır. `for` ifadəsi (comprehension) kolleksiyalardan yeni kolleksiya yaradır."
      },
      "points": [
        {
          "az": "`x match { case 1 => ...; case _ => ... }` — `_` qalan hamısı."
        },
        {
          "az": "Mühafizəçi: `case s if s >= 90 => \"A\"`."
        },
        {
          "az": "`for x <- 1 to 5 do println(x)` — dövr; `for x <- list yield x * 2` — yeni siyahı."
        }
      ],
      "code": "def grade(score: Int): String = score match\n  case s if s >= 90 => \"A\"\n  case s if s >= 60 => \"B\"\n  case _ => \"F\"\n\n@main def control(): Unit =\n  for s <- List(95, 72, 40) do println(s\"$s: ${grade(s)}\")\n  val squares = for x <- 1 to 5 if x % 2 == 1 yield x * x\n  println(squares.toList)",
      "output": "95: A\n72: B\n40: F\nList(1, 9, 25)"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya `def` ilə yazılır, son ifadə nəticədir. Funksiyalar dəyərdir: dəyişənə yazmaq, başqa funksiyaya ötürmək olar. Standart dəyərlər və adlı arqumentlər dəstəklənir."
      },
      "points": [
        {
          "az": "`def add(a: Int, b: Int): Int = a + b`."
        },
        {
          "az": "Anonim funksiya: `(x: Int) => x * 2` və ya qısa `_ * 2`."
        },
        {
          "az": "Standart dəyər: `def greet(name: String = \"dost\")`."
        },
        {
          "az": "Yüksək səviyyəli funksiya: `def twice(f: Int => Int, x: Int) = f(f(x))`."
        }
      ],
      "code": "def greet(name: String = \"dost\"): String = s\"Salam, $name!\"\ndef twice(f: Int => Int, x: Int): Int = f(f(x))\n\n@main def funcs(): Unit =\n  println(greet())\n  println(greet(name = \"Leyla\"))\n  println(twice(_ * 3, 2))\n  val square = (x: Int) => x * x\n  println(square(7))",
      "output": "Salam, dost!\nSalam, Leyla!\n18\n49"
    },
    {
      "id": "collections",
      "title": {
        "az": "Kolleksiyalar"
      },
      "simple": {
        "az": "Scala-nın kolleksiyaları standart olaraq dəyişməzdir: `List`, `Vector`, `Map`, `Set`. Metodlar yeni kolleksiya qaytarır. Bu kolleksiya API-si Spark-da da eyni məntiqlə işləyir."
      },
      "points": [
        {
          "az": "`List(5, 2, 8)`, `list :+ 1` (sona əlavə), `1 :: list` (başa)."
        },
        {
          "az": "`map`, `filter`, `foldLeft`, `groupBy`, `sortBy`, `sum`."
        },
        {
          "az": "`Map(\"Aysel\" -> 24)`, `ages.get(\"Aysel\")` — `Option` qaytarır."
        }
      ],
      "code": "@main def colls(): Unit =\n  val nums = List(5, 2, 8) :+ 1\n  println(nums.sorted)\n  println(nums.filter(_ % 2 == 0).map(n => n * n))\n  println(nums.foldLeft(0)(_ + _))\n\n  val ages = Map(\"Aysel\" -> 24, \"Murad\" -> 31)\n  println(ages.get(\"Murad\"))\n  println(ages.getOrElse(\"Leyla\", 0))",
      "output": "List(1, 2, 5, 8)\nList(4, 64)\n16\nSome(31)\n0"
    },
    {
      "id": "case-classes",
      "title": {
        "az": "case class və enum"
      },
      "simple": {
        "az": "`case class` məlumat saxlamaq üçün sinifdir: konstruktor, `toString`, bərabərlik və `copy` avtomatik yaradılır, `match` ilə açıla bilir. Scala 3-də `enum` məhdud variantlı tiplər üçündür."
      },
      "points": [
        {
          "az": "`case class User(name: String, age: Int)` — `new` lazım deyil."
        },
        {
          "az": "`u.copy(age = 32)` — dəyişdirilmiş nüsxə."
        },
        {
          "az": "`match` ilə açmaq: `case User(n, a) => ...`."
        },
        {
          "az": "`enum Shape: case Circle(r: Double); case Rect(w: Double, h: Double)`."
        }
      ],
      "code": "case class User(name: String, age: Int)\n\nenum Shape:\n  case Circle(r: Double)\n  case Rect(w: Double, h: Double)\n\ndef area(s: Shape): Double = s match\n  case Shape.Circle(r) => 3 * r * r\n  case Shape.Rect(w, h) => w * h\n\n@main def types(): Unit =\n  val u = User(\"Murad\", 31)\n  println(u)\n  println(u.copy(age = 32))\n  println(List(Shape.Circle(1), Shape.Rect(2, 3)).map(area))",
      "output": "User(Murad,31)\nUser(Murad,32)\nList(3.0, 6.0)"
    },
    {
      "id": "traits",
      "title": {
        "az": "trait və siniflər"
      },
      "simple": {
        "az": "`trait` interfeysə bənzəyir, amma hazır metod tətbiqləri də saxlaya bilər. Sinif bir neçə trait-i birləşdirə bilər (`extends A, B` və ya `with`). Bu, kodu kiçik, təkrar istifadə olunan hissələrə ayırmağa imkan verir."
      },
      "points": [
        {
          "az": "`trait Greeter { def name: String; def greet = s\"Salam, $name\" }`."
        },
        {
          "az": "`class Person(val name: String) extends Greeter`."
        },
        {
          "az": "`object` tək nüsxəli obyektdir (singleton) — köməkçi funksiyalar üçün."
        }
      ],
      "code": "trait Greeter:\n  def name: String\n  def greet: String = s\"Salam, $name!\"\n\ntrait Logger:\n  def log(msg: String): Unit = println(s\"[log] $msg\")\n\nclass Person(val name: String) extends Greeter, Logger\n\nobject MathUtil:\n  def square(x: Int): Int = x * x\n\n@main def traits(): Unit =\n  val p = Person(\"Aysel\")\n  println(p.greet)\n  p.log(\"hazırdır\")\n  println(MathUtil.square(9))",
      "output": "Salam, Aysel!\n[log] hazırdır\n81"
    },
    {
      "id": "option-errors",
      "title": {
        "az": "Option, Try və Either"
      },
      "simple": {
        "az": "Scala-da `null` əvəzinə `Option` istifadə olunur: `Some(dəyər)` və ya `None`. Xəta ata biləcək kod `Try` ilə bükülür: `Success` və ya `Failure`. `Either` isə uğursuzluğun səbəbini daşıyır: `Right(nəticə)` və ya `Left(xəta)`."
      },
      "points": [
        {
          "az": "`opt.getOrElse(0)`, `opt.map(_ * 2)`."
        },
        {
          "az": "`Try(\"abc\".toInt)` — istisna atmır, `Failure` qaytarır."
        },
        {
          "az": "`Either[String, Int]` — `Left(\"səbəb\")` və ya `Right(42)`."
        },
        {
          "az": "Hamısı `match` və `for` ilə rahat açılır."
        }
      ],
      "code": "import scala.util.{Try, Success, Failure}\n\ndef divide(a: Int, b: Int): Either[String, Int] =\n  if b == 0 then Left(\"sıfıra bölmək olmaz\") else Right(a / b)\n\n@main def safety(): Unit =\n  println(Try(\"42\".toInt))\n  Try(\"abc\".toInt) match\n    case Success(n) => println(n)\n    case Failure(e) => println(\"Xəta: format səhvdir\")\n  println(divide(10, 2))\n  println(divide(1, 0))\n  println(Option(null: String).getOrElse(\"qonaq\"))",
      "output": "Success(42)\nXəta: format səhvdir\nRight(5)\nLeft(sıfıra bölmək olmaz)\nqonaq"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
