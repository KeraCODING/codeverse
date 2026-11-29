import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "php",
  "codeLang": "php",
  "intro": {
    "az": "PHP veb serverlər üçün yaradılıb və bu gün də internetdəki saytların böyük hissəsi (WordPress, Laravel) onunla işləyir. Bu dərslik ilk skriptdən massivlərə, funksiyalara, siniflərə, istisnalara və veb formalarla işə qədər əsasları izah edir. Kodu `php fayl.php` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk skript"
      },
      "simple": {
        "az": "PHP kodu `<?php` teqi ilə başlayır. Əvvəlcə HTML içinə yerləşdirilən dil kimi yaranıb: server PHP-ni işlədib nəticəni HTML kimi brauzerə göndərir."
      },
      "points": [
        {
          "az": "`echo` mətni çap edir; hər əmr `;` ilə bitir."
        },
        {
          "az": "Dəyişənlər `$` ilə başlayır: `$name`."
        },
        {
          "az": "İkiqat dırnaq içində dəyişənlər əvəz olunur: `\"Salam, $name\"`; təkqatda olunmur."
        }
      ],
      "code": "<?php\n$name = \"Aysel\";\necho \"Salam, PHP!\\n\";\necho \"Xoş gəldin, $name!\\n\";",
      "output": "Salam, PHP!\nXoş gəldin, Aysel!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "PHP dinamik tiplidir: dəyişənin tipi içindəki dəyərə görə təyin olunur. Müasir PHP-də funksiya parametrlərinə və nəticələrinə tip yazmaq olar, bu da səhvləri azaldır."
      },
      "points": [
        {
          "az": "Tiplər: `int`, `float`, `string`, `bool`, `array`, `null`."
        },
        {
          "az": "Mətnləri birləşdirmək üçün `.` operatoru: `\"a\" . \"b\"`."
        },
        {
          "az": "`var_dump($x)` dəyişənin tipini və dəyərini göstərir."
        },
        {
          "az": "Müqayisədə `===` (tip də yoxlanır) `==`-dən təhlükəsizdir: `\"0\" == false` doğrudur!"
        }
      ],
      "code": "<?php\n$age = 24;\n$price = 12.5;\n$active = true;\n$city = \"Baku\";\necho $city . \" \" . $age . \" \" . $price . \"\\n\";\nvar_dump($active);\nvar_dump(\"5\" === 5);",
      "output": "Baku 24 12.5\nbool(true)\nbool(false)"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərtlər və dövrlər C ailəsindəki kimidir. PHP 8-də `match` ifadəsi var: `switch`-dən qısadır, dəyər qaytarır və müqayisəni ciddi (`===`) aparır."
      },
      "points": [
        {
          "az": "`if / elseif / else`, `for`, `while`, `foreach`."
        },
        {
          "az": "`foreach ($arr as $key => $value)` — massivi gəzmək."
        },
        {
          "az": "`match($x) { 1, 2 => 'kiçik', default => 'böyük' }`."
        }
      ],
      "code": "<?php\nforeach ([95, 72, 40] as $score) {\n    $grade = match (true) {\n        $score >= 90 => \"A\",\n        $score >= 60 => \"B\",\n        default => \"F\",\n    };\n    echo \"$score: $grade\\n\";\n}",
      "output": "95: A\n72: B\n40: F"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya təkrar istifadə olunan iş parçasıdır. PHP-də parametrlərə tip, standart dəyər və adlı arqumentlər (PHP 8) vermək olar. Qısa funksiyalar `fn` ilə yazılır."
      },
      "points": [
        {
          "az": "`function add(int $a, int $b): int { return $a + $b; }`."
        },
        {
          "az": "Standart dəyər: `function greet(string $name = \"dost\")`."
        },
        {
          "az": "Ox funksiyası: `$double = fn($x) => $x * 2;`."
        },
        {
          "az": "`declare(strict_types=1);` tipləri ciddi yoxlayır."
        }
      ],
      "code": "<?php\ndeclare(strict_types=1);\n\nfunction greet(string $name = \"dost\"): string {\n    return \"Salam, $name!\";\n}\n\n$double = fn(int $x): int => $x * 2;\n\necho greet() . \"\\n\";\necho greet(name: \"Leyla\") . \"\\n\";\necho $double(21) . \"\\n\";",
      "output": "Salam, dost!\nSalam, Leyla!\n42"
    },
    {
      "id": "arrays",
      "title": {
        "az": "Massivlər"
      },
      "simple": {
        "az": "PHP massivi universal qabdır: həm nömrələnmiş siyahı, həm də açar-dəyər lüğəti ola bilər. Massivlərlə iş üçün yüzlərlə hazır funksiya var."
      },
      "points": [
        {
          "az": "Siyahı: `$a = [1, 2, 3];`, lüğət: `$u = [\"name\" => \"Aysel\"];`."
        },
        {
          "az": "`$a[] = 4;` sona element əlavə edir."
        },
        {
          "az": "`count`, `in_array`, `array_map`, `array_filter`, `sort`, `implode`."
        }
      ],
      "code": "<?php\n$nums = [5, 2, 8];\n$nums[] = 1;\nsort($nums);\necho implode(\", \", $nums) . \"\\n\";\n\n$evens = array_filter($nums, fn($n) => $n % 2 === 0);\necho implode(\" \", array_map(fn($n) => $n * $n, $evens)) . \"\\n\";\n\n$user = [\"name\" => \"Murad\", \"age\" => 31];\nforeach ($user as $key => $value) {\n    echo \"$key=$value\\n\";\n}",
      "output": "1, 2, 5, 8\n4 64\nname=Murad\nage=31"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər və obyektlər"
      },
      "simple": {
        "az": "Sinif çertyojdur, obyekt ondan yaradılır. PHP 8-də konstruktorda xassələri birbaşa elan etmək olar (constructor promotion) — kod xeyli qısalır."
      },
      "points": [
        {
          "az": "`new Account(...)` obyekt yaradır, `->` ilə metod çağırılır."
        },
        {
          "az": "`private`, `protected`, `public` görünürlüyü idarə edir."
        },
        {
          "az": "`readonly` xassə bir dəfə verilir və dəyişmir."
        },
        {
          "az": "Varislik `extends`, interfeys `implements`."
        }
      ],
      "code": "<?php\nclass Account {\n    public function __construct(\n        public readonly string $owner,\n        private float $balance = 0,\n    ) {}\n\n    public function deposit(float $amount): void {\n        if ($amount > 0) $this->balance += $amount;\n    }\n\n    public function balance(): float { return $this->balance; }\n}\n\n$a = new Account(\"Aysel\", 100);\n$a->deposit(50);\necho \"{$a->owner}: {$a->balance()}\\n\";",
      "output": "Aysel: 150"
    },
    {
      "id": "errors",
      "title": {
        "az": "İstisnalar"
      },
      "simple": {
        "az": "Problem yarananda istisna atılır (`throw`) və `try/catch` ilə tutulur. PHP 8-də bir çox daxili xəta da istisna kimi atılır (məsələn, `TypeError`, `DivisionByZeroError`)."
      },
      "points": [
        {
          "az": "`throw new InvalidArgumentException(\"...\")`."
        },
        {
          "az": "`catch (Exception $e)` — `$e->getMessage()` mesajı verir."
        },
        {
          "az": "`finally` həmişə işləyir."
        }
      ],
      "code": "<?php\nfunction divide(int $a, int $b): float {\n    if ($b === 0) throw new InvalidArgumentException(\"sıfıra bölmək olmaz\");\n    return $a / $b;\n}\n\ntry {\n    echo divide(10, 4) . \"\\n\";\n    echo divide(1, 0) . \"\\n\";\n} catch (InvalidArgumentException $e) {\n    echo \"Xəta: \" . $e->getMessage() . \"\\n\";\n} finally {\n    echo \"son\\n\";\n}",
      "output": "2.5\nXəta: sıfıra bölmək olmaz\nson"
    },
    {
      "id": "web",
      "title": {
        "az": "Veb: formalar və təhlükəsizlik"
      },
      "simple": {
        "az": "PHP-nin əsas işi veb sorğulara cavab verməkdir: forma göndəriləndə məlumat `$_POST` və ya `$_GET`-ə düşür. İstifadəçidən gələn məlumata heç vaxt kor-koranə etibar etməyin — onu yoxlayın və ekrana çıxarmazdan əvvəl təhlükəsizləşdirin."
      },
      "points": [
        {
          "az": "`$_GET['q']` URL parametrləri, `$_POST['name']` forma məlumatı."
        },
        {
          "az": "`htmlspecialchars()` HTML-ə çıxarılan mətni XSS hücumundan qoruyur."
        },
        {
          "az": "Verilənlər bazası üçün həmişə hazırlanmış sorğulardan (PDO prepared statements) istifadə edin — SQL injection-un qarşısını alır."
        },
        {
          "az": "Yerli server: `php -S localhost:8000`."
        }
      ],
      "code": "<?php\n// Saxta forma məlumatı (realda brauzerdən gəlir)\n$_POST = [\"name\" => \"<script>alert(1)</script>Aysel\"];\n\n$name = trim($_POST[\"name\"] ?? \"\");\nif ($name === \"\") {\n    echo \"Ad boşdur\\n\";\n} else {\n    echo \"Salam, \" . htmlspecialchars($name) . \"!\\n\";\n}",
      "output": "Salam, &lt;script&gt;alert(1)&lt;/script&gt;Aysel!"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
