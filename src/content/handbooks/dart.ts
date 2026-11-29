import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "dart",
  "codeLang": "dart",
  "intro": {
    "az": "Dart Google-un yaratdığı dildir və Flutter-in dilidir: bir kod bazası ilə Android, iOS, veb və masaüstü tətbiqləri yaradılır. Bu dərslik dəyişənlərdən null təhlükəsizliyinə, kolleksiyalara, siniflərə və asinxron koda qədər əsasları izah edir. Kodu dartpad.dev-də və ya `dart run fayl.dart` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Dart proqramı `main()` funksiyasından başlayır. Sintaksis C, Java və JavaScript-ə bənzəyir: fiqurlu mötərizələr, nöqtəli vergül. `$` dəyəri mətnin içinə yerləşdirir."
      },
      "points": [
        {
          "az": "`print()` çap edir."
        },
        {
          "az": "Mətn içində: `'Salam, $name'` və ya ifadə üçün `'${a + b}'`."
        },
        {
          "az": "Təkqat və ikiqat dırnaq eynidir."
        }
      ],
      "code": "void main() {\n  var name = 'Aysel';\n  print('Salam, Dart!');\n  print('Xoş gəldin, $name!');\n  print('2 + 3 = ${2 + 3}');\n}",
      "output": "Salam, Dart!\nXoş gəldin, Aysel!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "var, final, const və tiplər"
      },
      "simple": {
        "az": "`var` dəyişə bilən dəyişəndir, `final` bir dəfə verilir, `const` isə kompilyasiya zamanı məlum olan sabitdir. Dart ciddi tiplidir, amma `var` ilə tip avtomatik təyin olunur."
      },
      "points": [
        {
          "az": "Tiplər: `int`, `double`, `num`, `bool`, `String`, `List`, `Map`."
        },
        {
          "az": "`final now = DateTime.now();` — iş zamanı bir dəfə; `const pi = 3.14;` — kompilyasiya zamanı."
        },
        {
          "az": "Çevirmə: `int.parse('42')`, `int.tryParse('abc')` (null qaytarır), `3.7.round()`."
        }
      ],
      "code": "void main() {\n  const city = 'Baku';\n  var age = 24;\n  age++;\n  final double price = 12.5;\n  print('$city $age ${price * 3}');\n  print(int.tryParse('abc'));\n}",
      "output": "Baku 25 37.5\nnull"
    },
    {
      "id": "null-safety",
      "title": {
        "az": "Null təhlükəsizliyi"
      },
      "simple": {
        "az": "Dart-da (2.12-dən) adi tip `null` ola bilməz. Null ola biləcək tipin sonuna `?` yazılır. Kompilyator null yoxlanmadan istifadəyə icazə vermir — Flutter tətbiqlərinin çökməsinin qarşısını alır."
      },
      "points": [
        {
          "az": "`String? nick;` — standart olaraq `null`."
        },
        {
          "az": "`nick?.length` — təhlükəsiz çağırış."
        },
        {
          "az": "`nick ?? 'qonaq'` — null-dursa standart dəyər."
        },
        {
          "az": "`late` — dəyəri sonra veriləcək, amma null olmayan dəyişən."
        }
      ],
      "code": "void main() {\n  String? nick;\n  String? name = 'Leyla';\n  print(nick?.length);\n  print(name?.length);\n  print('Salam, ${nick ?? 'qonaq'}!');\n}",
      "output": "null\n5\nSalam, qonaq!"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərtlər `if/else`, `switch`, dövrlər `for`, `for-in`, `while`. Dart 3-də `switch` ifadəsi və nümunə uyğunlaşdırma (pattern matching) əlavə olunub."
      },
      "points": [
        {
          "az": "`for (var i = 0; i < 5; i++)` və `for (final x in list)`."
        },
        {
          "az": "Ternar: `a > b ? a : b`."
        },
        {
          "az": "Dart 3 `switch` ifadəsi: `>= 90 => 'A'` kimi şərt nümunələri."
        }
      ],
      "code": "String grade(int score) => switch (score) {\n      >= 90 => 'A',\n      >= 60 => 'B',\n      _ => 'F',\n    };\n\nvoid main() {\n  for (final s in [95, 72, 40]) {\n    print('$s: ${grade(s)}');\n  }\n  var total = 0;\n  for (var i = 1; i <= 5; i++) {\n    total += i;\n  }\n  print('Cəm: $total');\n}",
      "output": "95: A\n72: B\n40: F\nCəm: 15"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Dart-da funksiyalar birinci dərəcəli obyektlərdir. Parametrlər mövqeli, adlı (`{}`) və ya könüllü (`[]`) ola bilər. Flutter vidcetləri adlı parametrlərdən geniş istifadə edir: `Text('Salam', style: ...)`."
      },
      "points": [
        {
          "az": "Qısa funksiya: `int square(int x) => x * x;`."
        },
        {
          "az": "Adlı parametr: `void greet({required String name, String punct = '!'})`."
        },
        {
          "az": "Anonim funksiya: `(x) => x * 2`."
        }
      ],
      "code": "int square(int x) => x * x;\n\nString greet({String name = 'dost', String punct = '!'}) => 'Salam, $name$punct';\n\nvoid main() {\n  print(square(7));\n  print(greet());\n  print(greet(name: 'Leyla', punct: '?'));\n  var twice = (int x) => x * 2;\n  print(twice(21));\n}",
      "output": "49\nSalam, dost!\nSalam, Leyla?\n42"
    },
    {
      "id": "collections",
      "title": {
        "az": "List, Map və Set"
      },
      "simple": {
        "az": "Dart-ın üç əsas kolleksiyası var: `List` (siyahı), `Map` (açar-dəyər), `Set` (təkrarsız). Kolleksiya daxilində `if` və `for` yazmaq olar — Flutter-də vidcet siyahıları qurmaq üçün çox rahatdır."
      },
      "points": [
        {
          "az": "`var nums = [5, 2, 8]; nums.add(1);` — `length`, `sort()`, `contains`."
        },
        {
          "az": "`var ages = {'Aysel': 24};` — `ages['Aysel']` `int?` qaytarır."
        },
        {
          "az": "`where` (süzmə), `map`, `reduce`, `fold`."
        },
        {
          "az": "Kolleksiya `for`-u: `[for (var x in nums) x * 2]`."
        }
      ],
      "code": "void main() {\n  var nums = [5, 2, 8];\n  nums.add(1);\n  nums.sort();\n  print(nums);\n  print(nums.where((n) => n.isEven).map((n) => n * n).toList());\n\n  var ages = {'Aysel': 24, 'Murad': 31};\n  ages['Leyla'] = 19;\n  print('${ages['Murad']} ${ages.length}');\n  print([for (var n in nums) if (n > 2) n * 10]);\n}",
      "output": "[1, 2, 5, 8]\n[4, 64]\n31 3\n[50, 80]"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər"
      },
      "simple": {
        "az": "Dart tam obyekt yönümlüdür. Konstruktorda `this.x` qısa yazılışı sahələri avtomatik doldurur. Adlı konstruktorlar (`Point.origin()`) və `extends`, `implements`, `with` (mixin) var. Flutter-də hər vidcet bir sinifdir."
      },
      "points": [
        {
          "az": "`class User { final String name; User(this.name); }`."
        },
        {
          "az": "Özəl (private) üzv adı `_` ilə başlayır: `_balance`."
        },
        {
          "az": "Getter: `double get balance => _balance;`."
        },
        {
          "az": "`@override` üst sinfin metodunu əvəz edir."
        }
      ],
      "code": "class Account {\n  final String owner;\n  double _balance;\n\n  Account(this.owner, [this._balance = 0]);\n\n  void deposit(double amount) {\n    if (amount > 0) _balance += amount;\n  }\n\n  double get balance => _balance;\n\n  @override\n  String toString() => '$owner: $_balance';\n}\n\nvoid main() {\n  var acc = Account('Aysel', 100);\n  acc.deposit(50);\n  acc.deposit(-5);\n  print(acc);\n}",
      "output": "Aysel: 150.0"
    },
    {
      "id": "async",
      "title": {
        "az": "Future, async/await və xətalar"
      },
      "simple": {
        "az": "Şəbəkədən məlumat yükləmək kimi uzun işlər `Future` qaytarır — \"nəticə gələcəkdə olacaq\" vədi. `async/await` asinxron kodu ardıcıl kod kimi yazmağa imkan verir. Xətalar `try/catch` ilə tutulur. Flutter-də `FutureBuilder` gələcək nəticəni ekranda göstərir."
      },
      "points": [
        {
          "az": "`Future<int> load() async { ... }`."
        },
        {
          "az": "`final x = await load();` — gözləyir, amma interfeys donmur."
        },
        {
          "az": "`Future.wait([a, b])` — bir neçə işi paralel gözləyir."
        },
        {
          "az": "`throw Exception('...')` və `try { } catch (e) { } finally { }`."
        }
      ],
      "code": "Future<int> fetchPrice(String item) async {\n  await Future.delayed(Duration(milliseconds: 100));\n  if (item.isEmpty) throw ArgumentError('boş ad');\n  return item == 'kitab' ? 12 : 3;\n}\n\nFuture<void> main() async {\n  final prices = await Future.wait([fetchPrice('kitab'), fetchPrice('qələm')]);\n  print('Cəm: ${prices.reduce((a, b) => a + b)}');\n  try {\n    await fetchPrice('');\n  } catch (e) {\n    print('Xəta: $e');\n  }\n}",
      "output": "Cəm: 15\nXəta: Invalid argument(s): boş ad"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
