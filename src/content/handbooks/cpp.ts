import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "cpp",
  "codeLang": "cpp",
  "intro": {
    "az": "C++ C-nin üzərinə siniflər, şablonlar və hazır kitabxana (STL) əlavə edir: həm sürətli, həm də daha rahatdır. Bu dərslik ilk proqramdan siniflərə, `vector`/`map` konteynerlərinə və müasir yaddaş idarəetməsinə (ağıllı göstəricilər) qədər əsasları izah edir. Kompilyasiya: `g++ -std=c++20 main.cpp`."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "C++ proqramı da `main` funksiyasından başlayır. Çap üçün `std::cout` istifadə olunur: `<<` operatoru mətni ekran \"çayına\" axıdır."
      },
      "points": [
        {
          "az": "`#include <iostream>` giriş-çıxış kitabxanasını qoşur."
        },
        {
          "az": "`std::` standart kitabxananın ad sahəsidir (namespace)."
        },
        {
          "az": "`std::endl` və ya `\"\\n\"` yeni sətir verir."
        },
        {
          "az": "Kompilyasiya: `g++ -std=c++20 main.cpp -o app`."
        }
      ],
      "code": "#include <iostream>\n\nint main() {\n    std::cout << \"Salam, C++!\" << \"\\n\";\n    return 0;\n}",
      "output": "Salam, C++!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "C++ tipləri C-dəki kimidir, üstəlik `std::string` (rahat mətn), `bool` və `auto` var. `auto` kompilyatora \"tipi özün tap\" deməkdir — etiket yazmağı ona həvalə edirsiniz."
      },
      "points": [
        {
          "az": "`int`, `double`, `bool`, `char`, `std::string` (`<string>` ilə)."
        },
        {
          "az": "`auto x = 3.5;` — tip `double` olaraq avtomatik təyin olunur."
        },
        {
          "az": "`const` dəyişməz, `constexpr` kompilyasiya zamanı hesablanan sabitdir."
        },
        {
          "az": "Fiqurlu mötərizə ilə ilkinləşdirmə (`int n{5};`) dəqiqliyi itirən çevirmələri qadağan edir."
        }
      ],
      "code": "#include <iostream>\n#include <string>\n\nint main() {\n    std::string name = \"Murad\";\n    int age{31};\n    auto height = 1.82;\n    bool active = true;\n    std::cout << name << \" \" << age << \" \" << height << \" \" << active << \"\\n\";\n}",
      "output": "Murad 31 1.82 1"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "İdarəetmə C ilə eynidir: `if/else`, `switch`, `for`, `while`. Əlavə olaraq \"diapazonlu for\" kolleksiyanın hər elementini indekssiz gəzir — səbətdəki almaları bir-bir götürmək kimi."
      },
      "points": [
        {
          "az": "`for (int x : nums)` — kolleksiyanın hər elementi üçün."
        },
        {
          "az": "Elementi dəyişmək istəyirsinizsə referansla gəzin: `for (int& x : nums)`."
        },
        {
          "az": "Böyük obyektləri surətsiz oxumaq üçün `const auto&` istifadə edin."
        }
      ],
      "code": "#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> nums{3, 7, 10};\n    for (int& x : nums) x *= 2;\n    for (const auto& x : nums) {\n        if (x > 10) std::cout << x << \" \";\n    }\n    std::cout << \"\\n\";\n}",
      "output": "14 20 "
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və referanslar"
      },
      "simple": {
        "az": "Funksiyalar C-dəki kimidir, amma C++-da referans (`&`) var: dəyişənin özünə ikinci ad. Göstəricidən fərqli olaraq heç vaxt boş olmur və `*` yazmağa ehtiyac yoxdur."
      },
      "points": [
        {
          "az": "`void inc(int& x)` — çağıranın dəyişənini dəyişir."
        },
        {
          "az": "`const std::string& s` — böyük obyekti surətsiz, dəyişmədən ötürür."
        },
        {
          "az": "Eyni adlı, fərqli parametrli funksiyalar ola bilər (overloading)."
        },
        {
          "az": "Standart parametr: `void greet(std::string n = \"dost\")`."
        }
      ],
      "code": "#include <iostream>\n#include <string>\n\nvoid inc(int& x) { x++; }\n\nstd::string greet(const std::string& name = \"dost\") {\n    return \"Salam, \" + name + \"!\";\n}\n\nint main() {\n    int n = 5;\n    inc(n);\n    std::cout << n << \" \" << greet() << \" \" << greet(\"Leyla\") << \"\\n\";\n}",
      "output": "6 Salam, dost! Salam, Leyla!"
    },
    {
      "id": "containers",
      "title": {
        "az": "STL konteynerləri: vector və map"
      },
      "simple": {
        "az": "STL hazır qablar dəstidir: `vector` ölçüsü özü böyüyən massiv, `map` isə açar-dəyər lüğəti. Onlar yaddaşı özləri idarə edir — `malloc`/`free` ilə əziyyət çəkmirsiniz."
      },
      "points": [
        {
          "az": "`vector<T>`: `push_back`, `size()`, `[i]`; ölçü avtomatik böyüyür."
        },
        {
          "az": "`map<K, V>`: açarlar sıralı saxlanılır; `unordered_map` daha sürətlidir, amma sırasızdır."
        },
        {
          "az": "`<algorithm>`: `sort`, `find`, `count` hazır alqoritmlərdir."
        }
      ],
      "code": "#include <algorithm>\n#include <iostream>\n#include <map>\n#include <string>\n#include <vector>\n\nint main() {\n    std::vector<int> v{5, 2, 9};\n    v.push_back(1);\n    std::sort(v.begin(), v.end());\n    for (int x : v) std::cout << x << \" \";\n    std::cout << \"\\n\";\n\n    std::map<std::string, int> stock{{\"alma\", 12}, {\"armud\", 0}};\n    stock[\"gilas\"] = 7;\n    for (const auto& [name, count] : stock) std::cout << name << \"=\" << count << \" \";\n    std::cout << \"\\n\";\n}",
      "output": "1 2 5 9 \nalma=12 armud=0 gilas=7 "
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər və obyektlər"
      },
      "simple": {
        "az": "Sinif çertyojdur, obyekt isə həmin çertyojla tikilmiş evdir. Sinif məlumatı (sahələr) və davranışı (metodlar) bir yerdə saxlayır; `private` hissəni yalnız sinfin özü dəyişə bilər."
      },
      "points": [
        {
          "az": "`class` üzvləri standart olaraq `private`, `struct` üzvləri `public`-dir."
        },
        {
          "az": "Konstruktor obyekt yaranarkən işləyir; ilkinləşdirmə siyahısı (`: balance(b)`) üstün tutulur."
        },
        {
          "az": "Metodun sonundakı `const` onun obyekti dəyişmədiyini bildirir."
        },
        {
          "az": "Varislik: `class Savings : public Account`."
        }
      ],
      "code": "#include <iostream>\n#include <string>\n\nclass Account {\npublic:\n    Account(std::string owner, double balance) : owner_(owner), balance_(balance) {}\n    void deposit(double amount) { if (amount > 0) balance_ += amount; }\n    double balance() const { return balance_; }\nprivate:\n    std::string owner_;\n    double balance_;\n};\n\nint main() {\n    Account a(\"Aysel\", 100);\n    a.deposit(50);\n    std::cout << a.balance() << \"\\n\";\n}",
      "output": "150"
    },
    {
      "id": "memory",
      "title": {
        "az": "Ağıllı göstəricilər (RAII)"
      },
      "simple": {
        "az": "RAII qaydası: resursu obyekt alır, obyekt yox olanda resurs avtomatik qaytarılır — otel otağının kartı kimi, çıxanda qapı özü bağlanır. `std::unique_ptr` yaddaşı özü azad edir, `delete` yazmağa ehtiyac qalmır."
      },
      "points": [
        {
          "az": "`std::make_unique<T>(...)` — yeganə sahibli göstərici."
        },
        {
          "az": "`std::make_shared<T>(...)` — bir neçə sahibli; sonuncu sahib gedəndə silinir."
        },
        {
          "az": "Müasir C++-da `new`/`delete` birbaşa demək olar yazılmır."
        }
      ],
      "code": "#include <iostream>\n#include <memory>\n\nstruct Sensor {\n    Sensor() { std::cout << \"açıldı\\n\"; }\n    ~Sensor() { std::cout << \"bağlandı\\n\"; }\n};\n\nint main() {\n    {\n        auto s = std::make_unique<Sensor>();\n        std::cout << \"işləyir\\n\";\n    } // s burada avtomatik silinir\n    std::cout << \"son\\n\";\n}",
      "output": "açıldı\nişləyir\nbağlandı\nson"
    },
    {
      "id": "errors",
      "title": {
        "az": "İstisnalar (exceptions)"
      },
      "simple": {
        "az": "İstisna yanğın siqnalıdır: problem yarananda `throw` siqnalı çalır, `catch` isə onu tutub tədbir görür. Tutulmayan istisna proqramı dayandırır."
      },
      "points": [
        {
          "az": "`throw std::runtime_error(\"mesaj\")` — istisna atmaq."
        },
        {
          "az": "`try { } catch (const std::exception& e) { e.what(); }` — tutmaq."
        },
        {
          "az": "İstisnanı həmişə `const&` ilə tutun."
        },
        {
          "az": "RAII sayəsində istisna zamanı da resurslar düzgün azad olunur."
        }
      ],
      "code": "#include <iostream>\n#include <stdexcept>\n\ndouble divide(double a, double b) {\n    if (b == 0) throw std::invalid_argument(\"sıfıra bölmək olmaz\");\n    return a / b;\n}\n\nint main() {\n    try {\n        std::cout << divide(10, 2) << \"\\n\";\n        std::cout << divide(1, 0) << \"\\n\";\n    } catch (const std::exception& e) {\n        std::cout << \"Xəta: \" << e.what() << \"\\n\";\n    }\n}",
      "output": "5\nXəta: sıfıra bölmək olmaz"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
