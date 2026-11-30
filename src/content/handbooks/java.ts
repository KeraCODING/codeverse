import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "java",
  "codeLang": "java",
  "intro": {
    "az": "Java \"bir dəfə yaz, hər yerdə işlət\" prinsipi ilə yaranıb: kod JVM (Java virtual maşını) üzərində işləyir. Bu dərslik ilk proqramdan siniflərə, kolleksiyalara, istisnalara və Stream API-yə qədər əsasları izah edir. Kodu kompüterinizdə JDK quraşdırıb `java Main.java` ilə işlədə bilərsiniz."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Java-da hər şey sinif içindədir — ev olmadan otaq olmadığı kimi. Proqram `public static void main` metodundan başlayır və faylın adı `public` sinfin adı ilə eyni olmalıdır."
      },
      "points": [
        {
          "az": "`Main.java` faylında `public class Main` olmalıdır."
        },
        {
          "az": "`System.out.println` çap edib yeni sətrə keçir."
        },
        {
          "az": "JDK 11+ ilə tək faylı birbaşa işlətmək olur: `java Main.java`."
        }
      ],
      "code": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Salam, Java!\");\n    }\n}",
      "output": "Salam, Java!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Java-da qutunun növü əvvəlcədən yazılır: `int`, `double`, `boolean`, `String`. Primitiv tiplər (`int`) dəyəri birbaşa saxlayır, `String` kimi obyektlər isə istinaddır."
      },
      "points": [
        {
          "az": "Primitivlər: `int`, `long`, `double`, `boolean`, `char`."
        },
        {
          "az": "`String` dəyişməzdir; mətnləri `equals` ilə müqayisə edin, `==` ilə yox."
        },
        {
          "az": "`var` (Java 10+) tipi avtomatik çıxarır: `var name = \"Alice\";`."
        },
        {
          "az": "`final` dəyişənə yenidən dəyər vermək olmaz."
        }
      ],
      "code": "public class Main {\n    public static void main(String[] args) {\n        int age = 24;\n        double price = 12.5;\n        boolean active = true;\n        var name = \"Alice\";\n        final int MAX = 100;\n        System.out.println(name + \" \" + age + \" \" + price + \" \" + active + \" \" + MAX);\n    }\n}",
      "output": "Alice 24 12.5 true 100"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərtlər və dövrlər C ailəsindəki kimidir. Müasir Java-da `switch` ifadəsi də var: dəyər qaytarır və `break` tələb etmir."
      },
      "points": [
        {
          "az": "`if / else if / else`, `for`, `while`, `do-while`."
        },
        {
          "az": "Kolleksiyanı gəzmək: `for (String s : list)`."
        },
        {
          "az": "`switch` ifadəsi: `case \"A\" -> 90;` (Java 14+)."
        }
      ],
      "code": "public class Main {\n    public static void main(String[] args) {\n        String grade = \"B\";\n        int points = switch (grade) {\n            case \"A\" -> 90;\n            case \"B\" -> 75;\n            default -> 0;\n        };\n        for (int i = 1; i <= 3; i++) {\n            if (i % 2 == 0) continue;\n            System.out.println(i + \": \" + points);\n        }\n    }\n}",
      "output": "1: 75\n3: 75"
    },
    {
      "id": "methods",
      "title": {
        "az": "Metodlar"
      },
      "simple": {
        "az": "Metod sinfin bacardığı işdir. `static` metod sinfə aiddir (obyekt yaratmadan çağırılır), adi metod isə obyektə. Qaytarılan tip adın qabağında yazılır."
      },
      "points": [
        {
          "az": "`static int add(int a, int b)` — sinif metodu."
        },
        {
          "az": "Qaytarmayan metod `void` olur."
        },
        {
          "az": "Eyni adlı, fərqli parametrli metodlar ola bilər (overloading)."
        }
      ],
      "code": "public class Main {\n    static int add(int a, int b) { return a + b; }\n    static double add(double a, double b) { return a + b; }\n    static String greet(String name) { return \"Salam, \" + name + \"!\"; }\n\n    public static void main(String[] args) {\n        System.out.println(add(2, 3));\n        System.out.println(add(1.5, 2.0));\n        System.out.println(greet(\"Mason\"));\n    }\n}",
      "output": "5\n3.5\nSalam, Mason!"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər və obyektlər"
      },
      "simple": {
        "az": "Sinif çertyojdur, obyekt isə ondan tikilmiş evdir. `private` sahələri yalnız sinfin öz metodları dəyişə bilər — bu, məlumatı qoruyur (inkapsulyasiya). Java 16+ `record` sadə məlumat sinifləri üçün qısa yazılışdır."
      },
      "points": [
        {
          "az": "Konstruktor sinfin adını daşıyır, `new` ilə çağırılır."
        },
        {
          "az": "`private` sahə + `public` metodlar — inkapsulyasiya."
        },
        {
          "az": "Varislik: `class Dog extends Animal`, interfeys: `implements`."
        },
        {
          "az": "`record Point(int x, int y) {}` — konstruktor, getter-lər, `equals` və `toString` avtomatik."
        }
      ],
      "code": "public class Main {\n    static class Account {\n        private double balance;\n        Account(double start) { balance = start; }\n        void deposit(double amount) { if (amount > 0) balance += amount; }\n        double getBalance() { return balance; }\n    }\n\n    record Point(int x, int y) {}\n\n    public static void main(String[] args) {\n        Account a = new Account(100);\n        a.deposit(50);\n        System.out.println(a.getBalance());\n        System.out.println(new Point(2, 3));\n    }\n}",
      "output": "150.0\nPoint[x=2, y=3]"
    },
    {
      "id": "collections",
      "title": {
        "az": "Kolleksiyalar: List və Map"
      },
      "simple": {
        "az": "Kolleksiyalar hazır qablardır: `ArrayList` ölçüsü özü böyüyən siyahı, `HashMap` isə açar-dəyər lüğəti. Massivdən fərqli olaraq ölçünü əvvəlcədən bilmək lazım deyil."
      },
      "points": [
        {
          "az": "`List<String> list = new ArrayList<>();` — `add`, `get(i)`, `size()`."
        },
        {
          "az": "`Map<String, Integer> map = new HashMap<>();` — `put`, `get`, `getOrDefault`."
        },
        {
          "az": "`List.of(...)` və `Map.of(...)` dəyişməz kolleksiya yaradır."
        },
        {
          "az": "Generiklər (`<String>`) kolleksiyaya yalnız düzgün tipin qoyulmasını təmin edir."
        }
      ],
      "code": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        List<String> cities = new ArrayList<>(List.of(\"Baku\", \"Ganja\"));\n        cities.add(\"Shaki\");\n        System.out.println(cities + \" \" + cities.size());\n\n        Map<String, Integer> counts = new TreeMap<>();\n        for (String w : \"to be or not to be\".split(\" \")) {\n            counts.put(w, counts.getOrDefault(w, 0) + 1);\n        }\n        System.out.println(counts);\n    }\n}",
      "output": "[Baku, Ganja, Shaki] 3\n{be=2, not=1, or=1, to=2}"
    },
    {
      "id": "exceptions",
      "title": {
        "az": "İstisnalar"
      },
      "simple": {
        "az": "İstisna problem siqnalıdır: `throw` çalır, `catch` tutur, `finally` isə hər halda işləyir (məsələn, faylı bağlamaq üçün). Java bəzi istisnaları (checked) tutmağa və ya elan etməyə məcbur edir."
      },
      "points": [
        {
          "az": "`try { } catch (Tip e) { } finally { }`."
        },
        {
          "az": "Checked istisnalar (məs. `IOException`) ya tutulmalı, ya da `throws` ilə elan olunmalıdır."
        },
        {
          "az": "`try (var r = ...)` — resursu avtomatik bağlayır (try-with-resources)."
        }
      ],
      "code": "public class Main {\n    static int parseAge(String s) {\n        try {\n            return Integer.parseInt(s);\n        } catch (NumberFormatException e) {\n            System.out.println(\"Yanlış ədəd: \" + s);\n            return -1;\n        } finally {\n            System.out.println(\"yoxlandı\");\n        }\n    }\n\n    public static void main(String[] args) {\n        System.out.println(parseAge(\"24\"));\n        System.out.println(parseAge(\"iyirmi\"));\n    }\n}",
      "output": "yoxlandı\n24\nYanlış ədəd: iyirmi\nyoxlandı\n-1"
    },
    {
      "id": "streams",
      "title": {
        "az": "Stream API və lambdalar"
      },
      "simple": {
        "az": "Stream konveyer xəttidir: elementlər bir-bir keçir, bir stansiyada süzülür (`filter`), digərində çevrilir (`map`), sonda toplanır. Lambda (`x -> x * 2`) isə konveyerə verilən qısa təlimatdır."
      },
      "points": [
        {
          "az": "`list.stream().filter(...).map(...).toList()`."
        },
        {
          "az": "Lambda: `(a, b) -> a + b`; metod istinadı: `String::toUpperCase`."
        },
        {
          "az": "Stream mənbəni dəyişmir, nəticəni yeni kolleksiya kimi qaytarır."
        }
      ],
      "code": "import java.util.List;\n\npublic class Main {\n    public static void main(String[] args) {\n        List<Integer> nums = List.of(1, 2, 3, 4, 5, 6);\n        List<Integer> evenSquares = nums.stream()\n            .filter(n -> n % 2 == 0)\n            .map(n -> n * n)\n            .toList();\n        int total = nums.stream().mapToInt(Integer::intValue).sum();\n        System.out.println(evenSquares + \" \" + total);\n    }\n}",
      "output": "[4, 16, 36] 21"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
