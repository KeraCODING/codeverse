import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "kotlin",
  "codeLang": "kotlin",
  "intro": {
    "az": "Kotlin JetBrains-in yaratdığı müasir dildir və Google-un Android üçün rəsmi tövsiyə etdiyi dildir. JVM-də işləyir, Java ilə tam uyğundur, amma daha qısa və təhlükəsizdir. Bu dərslik dəyişənlərdən null təhlükəsizliyinə, kolleksiyalara, siniflərə və korutinlərə qədər əsasları izah edir. Kodu IntelliJ IDEA-da və ya play.kotlinlang.org-da işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Kotlin proqramı `main` funksiyasından başlayır. Java-dan fərqli olaraq sinif yazmaq məcburi deyil, nöqtəli vergül lazım deyil. `$` işarəsi dəyəri mətnin içinə yerləşdirir."
      },
      "points": [
        {
          "az": "`println` çap edib yeni sətrə keçir, `print` keçmir."
        },
        {
          "az": "Mətn içində: `\"Salam, $name\"` və ya ifadə üçün `\"${a + b}\"`."
        },
        {
          "az": "Funksiya `fun` açar sözü ilə yazılır."
        }
      ],
      "code": "fun main() {\n    val name = \"Aysel\"\n    println(\"Salam, Kotlin!\")\n    println(\"Xoş gəldin, $name!\")\n    println(\"2 + 3 = ${2 + 3}\")\n}",
      "output": "Salam, Kotlin!\nXoş gəldin, Aysel!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "val, var və tiplər"
      },
      "simple": {
        "az": "`val` bir dəfə verilən (dəyişməz) dəyişəndir, `var` isə dəyişə bilər. Mümkün qədər `val` istifadə edin. Tip avtomatik təyin olunur, amma açıq da yazmaq olar."
      },
      "points": [
        {
          "az": "`val pi = 3.14`, `var count = 0`."
        },
        {
          "az": "Tiplər: `Int`, `Long`, `Double`, `Boolean`, `Char`, `String`."
        },
        {
          "az": "Açıq tip: `val price: Double = 12.5`."
        },
        {
          "az": "Çevirmə: `\"42\".toInt()`, `count.toDouble()`, `\"abc\".toIntOrNull()`."
        }
      ],
      "code": "fun main() {\n    val city = \"Baku\"\n    var age = 24\n    age++\n    val price: Double = 12.5\n    val total = price * 3\n    println(\"$city $age $total\")\n    println(\"abc\".toIntOrNull())\n}",
      "output": "Baku 25 37.5\nnull"
    },
    {
      "id": "null-safety",
      "title": {
        "az": "Null təhlükəsizliyi"
      },
      "simple": {
        "az": "Kotlin-də adi tip heç vaxt `null` ola bilməz. Null ola biləcək dəyişənin tipinin sonuna `?` yazılır və kompilyator onu yoxlamadan istifadə etməyə icazə vermir. Bu, Java-dakı məşhur `NullPointerException` xətasının çoxunu aradan qaldırır."
      },
      "points": [
        {
          "az": "`var nick: String? = null` — null ola bilər."
        },
        {
          "az": "`nick?.length` — null-dursa nəticə də `null` (təhlükəsiz çağırış)."
        },
        {
          "az": "`nick ?: \"qonaq\"` — Elvis operatoru: null-dursa standart dəyər."
        },
        {
          "az": "`nick!!` null-dursa istisna atır — çalışın istifadə etməyin."
        }
      ],
      "code": "fun main() {\n    val nick: String? = null\n    val name: String? = \"Leyla\"\n    println(nick?.length)\n    println(name?.length)\n    println(\"Salam, ${nick ?: \"qonaq\"}!\")\n    if (name != null) println(name.uppercase())\n}",
      "output": "null\n5\nSalam, qonaq!\nLEYLA"
    },
    {
      "id": "control",
      "title": {
        "az": "when, if və dövrlər"
      },
      "simple": {
        "az": "Kotlin-də `if` və `when` ifadədir — dəyər qaytarır. `when` `switch`-in güclü variantıdır: diapazonları, tipləri və şərtləri yoxlaya bilər. Dövrlər `for (x in ...)` və `while`."
      },
      "points": [
        {
          "az": "`val max = if (a > b) a else b`."
        },
        {
          "az": "`when (x) { in 90..100 -> \"A\"; else -> \"F\" }`."
        },
        {
          "az": "`for (i in 1..5)`, `for (i in 10 downTo 1 step 2)`, `until` — son daxil deyil."
        }
      ],
      "code": "fun grade(score: Int) = when (score) {\n    in 90..100 -> \"A\"\n    in 60 until 90 -> \"B\"\n    else -> \"F\"\n}\n\nfun main() {\n    for (s in listOf(95, 72, 40)) println(\"$s: ${grade(s)}\")\n    var total = 0\n    for (i in 1..5) total += i\n    println(\"Cəm: $total\")\n}",
      "output": "95: A\n72: B\n40: F\nCəm: 15"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və lambdalar"
      },
      "simple": {
        "az": "Kotlin funksiyalarında standart dəyərlər və adlı arqumentlər var — eyni funksiyanın onlarla versiyasını yazmağa ehtiyac qalmır. Lambda `{ x -> x * 2 }` şəklindədir; tək parametr `it` adlanır."
      },
      "points": [
        {
          "az": "`fun add(a: Int, b: Int): Int = a + b` — bir ifadəli funksiya."
        },
        {
          "az": "Standart dəyər və adlı arqument: `greet(name = \"Leyla\")`."
        },
        {
          "az": "Lambda: `listOf(1, 2).map { it * 2 }`."
        },
        {
          "az": "Genişləndirmə funksiyası: `fun String.shout() = uppercase() + \"!\"` — mövcud sinfə metod əlavə edir."
        }
      ],
      "code": "fun greet(name: String = \"dost\", punct: String = \"!\") = \"Salam, $name$punct\"\n\nfun String.shout() = uppercase() + \"!\"\n\nfun main() {\n    println(greet())\n    println(greet(name = \"Leyla\", punct = \"?\"))\n    println(\"kotlin\".shout())\n    val square = { x: Int -> x * x }\n    println(square(7))\n}",
      "output": "Salam, dost!\nSalam, Leyla?\nKOTLIN!\n49"
    },
    {
      "id": "collections",
      "title": {
        "az": "Kolleksiyalar"
      },
      "simple": {
        "az": "Kotlin dəyişməz (`listOf`, `mapOf`, `setOf`) və dəyişkən (`mutableListOf`...) kolleksiyaları ayırır. Zəngin funksional metodlar dövrləri əvəz edir: `filter`, `map`, `groupBy`, `sumOf`, `sortedBy`."
      },
      "points": [
        {
          "az": "`val nums = mutableListOf(5, 2, 8)`, `nums.add(1)`."
        },
        {
          "az": "`val ages = mapOf(\"Aysel\" to 24)`, `ages[\"Aysel\"]` — `Int?` qaytarır."
        },
        {
          "az": "`list.filter { it > 2 }.map { it * 10 }`."
        },
        {
          "az": "`groupBy` elementləri qruplara ayırır."
        }
      ],
      "code": "fun main() {\n    val nums = mutableListOf(5, 2, 8)\n    nums.add(1)\n    println(nums.sorted())\n    println(nums.filter { it % 2 == 0 }.map { it * it })\n\n    val words = listOf(\"alma\", \"armud\", \"gilas\", \"ərik\")\n    println(words.groupBy { it.first() })\n    println(words.sumOf { it.length })\n}",
      "output": "[1, 2, 5, 8]\n[4, 64]\n{a=[alma, armud], g=[gilas], ə=[ərik]}\n18"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər və data class"
      },
      "simple": {
        "az": "Kotlin-də sinfin xassələri birbaşa konstruktorda elan olunur. `data class` məlumat saxlamaq üçündür: `toString`, `equals`, `copy` avtomatik yaradılır. Siniflər standart olaraq `final`-dır — varislik üçün `open` yazılmalıdır."
      },
      "points": [
        {
          "az": "`class Account(val owner: String, private var balance: Double)`."
        },
        {
          "az": "`data class User(val name: String, val age: Int)`."
        },
        {
          "az": "`user.copy(age = 25)` — bir sahəsi dəyişdirilmiş nüsxə."
        },
        {
          "az": "`sealed class` məhdud sayda alt tip üçündür (`when` ilə əla işləyir)."
        }
      ],
      "code": "data class User(val name: String, val age: Int)\n\nclass Account(val owner: String, private var balance: Double = 0.0) {\n    fun deposit(amount: Double) {\n        require(amount > 0) { \"məbləğ müsbət olmalıdır\" }\n        balance += amount\n    }\n    fun balance() = balance\n}\n\nfun main() {\n    val u = User(\"Murad\", 31)\n    println(u)\n    println(u.copy(age = 32))\n    val acc = Account(\"Aysel\", 100.0)\n    acc.deposit(50.0)\n    println(\"${acc.owner}: ${acc.balance()}\")\n}",
      "output": "User(name=Murad, age=31)\nUser(name=Murad, age=32)\nAysel: 150.0"
    },
    {
      "id": "coroutines",
      "title": {
        "az": "Xətalar və korutinlər"
      },
      "simple": {
        "az": "İstisnalar `try/catch` ilə tutulur; Kotlin-də `try` də ifadədir. Uzun işlər (şəbəkə, verilənlər bazası) üçün korutinlər istifadə olunur: `suspend` funksiyalar axını bloklamadan gözləyir. Korutinlər `kotlinx.coroutines` kitabxanasındadır və Android-də standartdır."
      },
      "points": [
        {
          "az": "`val n = try { s.toInt() } catch (e: NumberFormatException) { 0 }`."
        },
        {
          "az": "`runCatching { ... }` nəticəni `Result` kimi qaytarır."
        },
        {
          "az": "`suspend fun load(): String` — dayandırıla bilən funksiya."
        },
        {
          "az": "`launch` və `async/await` korutin başladır; `delay` axını bloklamır."
        }
      ],
      "code": "import kotlinx.coroutines.*\n\nsuspend fun fetchPrice(item: String): Int {\n    delay(100)\n    return if (item == \"kitab\") 12 else 3\n}\n\nfun main() = runBlocking {\n    val n = try { \"abc\".toInt() } catch (e: NumberFormatException) { 0 }\n    println(\"n = $n\")\n    val a = async { fetchPrice(\"kitab\") }\n    val b = async { fetchPrice(\"qələm\") }\n    println(\"Cəm: ${a.await() + b.await()}\")\n}",
      "output": "n = 0\nCəm: 15",
      "tip": {
        "az": "Bu nümunə `kotlinx-coroutines-core` asılılığını tələb edir (Gradle: `implementation(\"org.jetbrains.kotlinx:kotlinx-coroutines-core:1.9.0\")`)."
      }
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
