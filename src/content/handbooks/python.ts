import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "python",
  "codeLang": "python",
  "intro": {
    "az": "Python oxunaqlı sintaksisi ilə ən çox öyrənilən dildir: məlumat elmi, süni intellekt, avtomatlaşdırma, veb backend (Django, FastAPI) və skriptlər onunla yazılır. Bu dərslik bütün əsas mövzuları bir yerdə siyahılayır: dəyişənlərdən kolleksiyalara, funksiyalara, siniflərə, xətalara və modullara qədər. Nümunələr Code Lab-da oflayn işləyir."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Python-da bloklar fiqurlu mötərizə ilə yox, girinti (4 boşluq) ilə qurulur — kod səliqəli olmağa məcburdur. `print` çap edir, f-sətir (`f\"...\"`) dəyəri mətnin içinə yerləşdirir."
      },
      "points": [
        {
          "az": "`print(a, b)` dəyərləri boşluqla çap edir."
        },
        {
          "az": "f-sətir: `f\"Salam, {name}!\"`."
        },
        {
          "az": "Şərh `#` ilə yazılır."
        },
        {
          "az": "Girinti səhvi `IndentationError` verir — həmişə 4 boşluq istifadə edin."
        }
      ],
      "code": "name = \"Aysel\"\nprint(\"Salam, Python!\")\nprint(f\"Xoş gəldin, {name}!\")\nprint(\"2 + 3 =\", 2 + 3)",
      "output": "Salam, Python!\nXoş gəldin, Aysel!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Python dinamik tiplidir: dəyişən sadəcə dəyərin üzərindəki etiketdir. Əsas tiplər: `int`, `float`, `str`, `bool`, `None`. Tam ədədlər limitsizdir — çox böyük ədədlər də dəqiq hesablanır."
      },
      "points": [
        {
          "az": "`type(x)` tipi göstərir."
        },
        {
          "az": "`//` tam bölmə, `%` qalıq, `**` qüvvət; `/` həmişə `float` qaytarır."
        },
        {
          "az": "Çevirmə: `int(\"42\")`, `str(42)`, `float(\"3.5\")`."
        },
        {
          "az": "Bir sətirdə bir neçə mənimsətmə: `a, b = 1, 2`; yerini dəyişmək: `a, b = b, a`."
        }
      ],
      "code": "city = \"Baku\"\nage = 24\nage += 1\nprint(city, age, type(age).__name__)\nprint(7 / 2, 7 // 2, 7 % 2, 2 ** 100 > 10 ** 30)\na, b = 1, 2\na, b = b, a\nprint(a, b, int(\"42\") + 1)",
      "output": "Baku 25 int\n3.5 3 1 True\n2 1 43"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if/elif/else`, dövrlər `for` (kolleksiyanı gəzir) və `while` (şərt doğru olduqca). `range(n)` 0-dan n-1-ə qədər ədədlər verir. `enumerate` həm indeksi, həm dəyəri verir."
      },
      "points": [
        {
          "az": "Məntiqi operatorlar sözlərlədir: `and`, `or`, `not`."
        },
        {
          "az": "Zəncirli müqayisə: `0 <= x < 10`."
        },
        {
          "az": "`range(1, 6)` — 1..5; `range(0, 10, 2)` — addımlı."
        },
        {
          "az": "`match` (3.10+) — nümunə uyğunlaşdırma."
        }
      ],
      "code": "for score in [95, 72, 40]:\n    if score >= 90:\n        grade = \"A\"\n    elif score >= 60:\n        grade = \"B\"\n    else:\n        grade = \"F\"\n    print(f\"{score}: {grade}\")\n\ntotal = sum(range(1, 6))\nprint(\"Cəm:\", total)\nfor i, city in enumerate([\"Baku\", \"Ganja\"], start=1):\n    print(i, city)",
      "output": "95: A\n72: B\n40: F\nCəm: 15\n1 Baku\n2 Ganja"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya `def` ilə yazılır. Standart dəyərlər, adlı arqumentlər, `*args` və `**kwargs` funksiyaları çevik edir. Tip ipucları (`name: str -> str`) məcburi deyil, amma redaktorun köməyini artırır."
      },
      "points": [
        {
          "az": "`def greet(name: str = \"dost\") -> str:`."
        },
        {
          "az": "Adlı arqument: `greet(name=\"Leyla\")`."
        },
        {
          "az": "`*args` — istənilən sayda mövqeli arqument (kortej kimi)."
        },
        {
          "az": "`lambda x: x * 2` — kiçik anonim funksiya."
        }
      ],
      "code": "def greet(name: str = \"dost\") -> str:\n    return f\"Salam, {name}!\"\n\ndef total(*nums: float) -> float:\n    return sum(nums)\n\nprint(greet())\nprint(greet(name=\"Leyla\"))\nprint(total(1, 2, 3.5))\nprint(sorted([\"armud\", \"alma\", \"gilas\"], key=lambda w: len(w)))",
      "output": "Salam, dost!\nSalam, Leyla!\n6.5\n['alma', 'armud', 'gilas']"
    },
    {
      "id": "collections",
      "title": {
        "az": "Kolleksiyalar: list, tuple, dict, set"
      },
      "simple": {
        "az": "Python-un dörd əsas kolleksiyası var: `list` (dəyişkən siyahı), `tuple` (dəyişməz siyahı), `dict` (açar-dəyər lüğəti), `set` (təkrarsız elementlər). Düzgün kolleksiya seçmək kodu həm qısa, həm sürətli edir."
      },
      "points": [
        {
          "az": "`list`: `append`, `pop`, `sort`, kəsmə `a[1:3]`, `a[-1]` — sonuncu."
        },
        {
          "az": "`tuple`: `(lat, lng)` — dəyişməyən cütlər üçün."
        },
        {
          "az": "`dict`: `d[\"k\"]`, `d.get(\"k\", 0)`, `d.items()`."
        },
        {
          "az": "`set`: `a & b` (kəsişmə), `a | b` (birləşmə), `in` yoxlaması çox sürətlidir."
        }
      ],
      "code": "nums = [5, 2, 8]\nnums.append(1)\nnums.sort()\nprint(nums, nums[-1], nums[1:3])\n\npoint = (40.4, 49.9)\nages = {\"Aysel\": 24, \"Murad\": 31}\nages[\"Leyla\"] = 19\nprint(point[0], ages.get(\"Elvin\", \"yoxdur\"), len(ages))\n\na, b = {1, 2, 3}, {2, 3, 4}\nprint(a & b, 3 in a)",
      "output": "[1, 2, 5, 8] 8 [2, 5]\n40.4 yoxdur 3\n{2, 3} True"
    },
    {
      "id": "comprehensions",
      "title": {
        "az": "Comprehension və iteratorlar"
      },
      "simple": {
        "az": "Comprehension bir sətirdə siyahı, lüğət və ya çoxluq qurmağın Python-a xas üsuludur: \"hər x üçün, əgər şərt ödənirsə, bunu götür\". `zip` iki siyahını cüt-cüt birləşdirir, generator-lar isə böyük məlumatı yaddaşa yükləmədən emal edir."
      },
      "points": [
        {
          "az": "`[x * x for x in nums if x % 2 == 0]` — list comprehension."
        },
        {
          "az": "`{w: len(w) for w in words}` — dict comprehension."
        },
        {
          "az": "`zip(names, scores)` — cütlər."
        },
        {
          "az": "`sum(x * x for x in range(10**6))` — generator ifadəsi, siyahı yaratmır."
        }
      ],
      "code": "nums = range(1, 7)\nprint([x * x for x in nums if x % 2 == 0])\nwords = [\"alma\", \"gilas\"]\nprint({w: len(w) for w in words})\nnames, scores = [\"Aysel\", \"Murad\"], [95, 72]\nfor name, score in zip(names, scores):\n    print(name, score)\nprint(sum(x for x in range(101)))",
      "output": "[4, 16, 36]\n{'alma': 4, 'gilas': 5}\nAysel 95\nMurad 72\n5050"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər"
      },
      "simple": {
        "az": "Sinif məlumatı və onunla işləyən metodları bir yerə toplayır. `__init__` konstruktordur, `self` cari obyektdir. `@dataclass` sadə məlumat sinifləri üçün `__init__` və `__repr__`-i avtomatik yaradır."
      },
      "points": [
        {
          "az": "`class Account:` və `def __init__(self, owner):`."
        },
        {
          "az": "`_balance` — \"daxili istifadə üçün\" ənənəsi."
        },
        {
          "az": "`@property` metodu xassə kimi oxumağa imkan verir."
        },
        {
          "az": "Varislik: `class Savings(Account):`, üst sinif `super().__init__(...)`."
        }
      ],
      "code": "from dataclasses import dataclass\n\nclass Account:\n    def __init__(self, owner: str, balance: float = 0):\n        self.owner = owner\n        self._balance = balance\n\n    def deposit(self, amount: float) -> None:\n        if amount > 0:\n            self._balance += amount\n\n    @property\n    def balance(self) -> float:\n        return self._balance\n\n@dataclass\nclass User:\n    name: str\n    age: int\n\nacc = Account(\"Aysel\", 100)\nacc.deposit(50)\nprint(f\"{acc.owner}: {acc.balance}\")\nprint(User(\"Murad\", 31))",
      "output": "Aysel: 150\nUser(name='Murad', age=31)"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar və fayllar"
      },
      "simple": {
        "az": "Xəta `raise` ilə atılır, `try/except` ilə tutulur; `else` xəta olmayanda, `finally` həmişə işləyir. Faylları `with open(...)` ilə açın — blok bitəndə fayl avtomatik bağlanır, hətta xəta olsa belə."
      },
      "points": [
        {
          "az": "`except ValueError as e:` — konkret növü tutun, boş `except:` yazmayın."
        },
        {
          "az": "`raise ValueError(\"mesaj\")` — öz xətanızı atmaq."
        },
        {
          "az": "`with open(\"f.txt\", \"w\", encoding=\"utf-8\") as f: f.write(...)`."
        },
        {
          "az": "`for line in f:` — faylı sətir-sətir oxumaq."
        }
      ],
      "code": "def parse_age(text: str) -> int:\n    age = int(text)\n    if age < 0:\n        raise ValueError(\"yaş mənfi ola bilməz\")\n    return age\n\nfor value in [\"24\", \"abc\", \"-3\"]:\n    try:\n        print(\"yaş:\", parse_age(value))\n    except ValueError as e:\n        print(\"Xəta:\", e)\n\nwith open(\"qeyd.txt\", \"w\", encoding=\"utf-8\") as f:\n    f.write(\"alma 12\\narmud 0\\n\")\nwith open(\"qeyd.txt\", encoding=\"utf-8\") as f:\n    print([line.split()[0] for line in f])",
      "output": "yaş: 24\nXəta: invalid literal for int() with base 10: 'abc'\nXəta: yaş mənfi ola bilməz\n['alma', 'armud']"
    },
    {
      "id": "modules",
      "title": {
        "az": "Modullar və standart kitabxana"
      },
      "simple": {
        "az": "Python \"batareyalar daxil\" fəlsəfəsi ilə gəlir: riyaziyyat, tarix, JSON, təsadüfi ədədlər, fayl yolları üçün hazır modullar var. `import` ilə qoşulur. Əlavə paketlər `pip install` ilə quraşdırılır (məsələn, `requests`, `pandas`)."
      },
      "points": [
        {
          "az": "`import math` → `math.sqrt(16)`; `from math import pi`."
        },
        {
          "az": "`json.dumps` / `json.loads` — JSON ilə iş."
        },
        {
          "az": "`collections.Counter` — saymaq, `statistics.mean` — orta."
        },
        {
          "az": "Öz faylınız da moduldur: `utils.py` → `import utils`."
        }
      ],
      "code": "import json\nimport math\nfrom collections import Counter\nfrom statistics import mean\n\nprint(math.sqrt(16), round(math.pi, 3))\nprint(Counter(\"to be or not to be\".split()).most_common(2))\nprint(mean([95, 72, 40]))\ndata = json.loads('{\"name\": \"Aysel\", \"tags\": [\"py\", \"ai\"]}')\nprint(data[\"tags\"][1], json.dumps({\"ok\": True}))",
      "output": "4.0 3.142\n[('to', 2), ('be', 2)]\n69\nai {\"ok\": true}"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
