import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "ruby",
  "codeLang": "ruby",
  "intro": {
    "az": "Ruby proqramçının xoşbəxtliyi üçün yaradılıb: kod təbii dilə bənzəyir. Ruby on Rails veb freymvorku ilə məşhurdur. Bu dərslik ilk proqramdan bloklara, massivlərə, hash-lərə, siniflərə və istisnalara qədər əsasları izah edir. Kodu `ruby fayl.rb` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Ruby-də hər şey obyektdir, hətta ədədlər də: `5.times` beş dəfə təkrarlayır. Nöqtəli vergül və mötərizələr çox vaxt lazım deyil — kod sadə cümlə kimi oxunur."
      },
      "points": [
        {
          "az": "`puts` çap edib yeni sətrə keçir, `print` keçmir."
        },
        {
          "az": "`#{}` ikiqat dırnaq içində dəyəri mətnə yerləşdirir."
        },
        {
          "az": "Şərh `#` ilə yazılır."
        }
      ],
      "code": "puts \"Salam, Ruby!\"\nname = \"Aysel\"\nputs \"Xoş gəldin, #{name}!\"\n3.times { |i| print i, \" \" }\nputs",
      "output": "Salam, Ruby!\nXoş gəldin, Aysel!\n0 1 2 "
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Ruby dinamik tiplidir: dəyişənə istənilən dəyər qoyula bilər. Simvol (`:name`) dəyişməz addır və hash açarı kimi çox istifadə olunur."
      },
      "points": [
        {
          "az": "Tiplər: `Integer`, `Float`, `String`, `Symbol`, `Array`, `Hash`, `nil`, `true/false`."
        },
        {
          "az": "`x.class` dəyərin sinfini göstərir."
        },
        {
          "az": "Böyük hərflə başlayan ad sabitdir: `MAX = 100`."
        },
        {
          "az": "Yalnız `nil` və `false` \"yalan\" sayılır; `0` və boş mətn doğrudur."
        }
      ],
      "code": "age = 24\nprice = 12.5\ncity = \"Baku\"\nstatus = :active\nputs \"#{city} #{age} #{price} #{status}\"\nputs age.class, status.class\nputs 0 ? \"0 doğrudur\" : \"0 yalandır\"",
      "output": "Baku 24 12.5 active\nInteger\nSymbol\n0 doğrudur"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərtlər `if/elsif/else/end`, dövrlər isə adətən iteratorlarla yazılır: `each`, `times`, `upto`. `unless` \"əgər ... deyilsə\" deməkdir."
      },
      "points": [
        {
          "az": "Bloklar `end` ilə bağlanır."
        },
        {
          "az": "Sətir sonu şərti: `puts \"ok\" if valid`."
        },
        {
          "az": "`case ... when` çoxlu seçim üçündür, diapazonlarla işləyir: `when 90..`."
        }
      ],
      "code": "[95, 72, 40].each do |score|\n  grade = case score\n          when 90.. then \"A\"\n          when 60...90 then \"B\"\n          else \"F\"\n          end\n  puts \"#{score}: #{grade}\"\nend",
      "output": "95: A\n72: B\n40: F"
    },
    {
      "id": "methods",
      "title": {
        "az": "Metodlar"
      },
      "simple": {
        "az": "Metod `def ... end` ilə yazılır. Ruby-də son hesablanan ifadə avtomatik qaytarılır, ona görə `return` çox vaxt yazılmır."
      },
      "points": [
        {
          "az": "Standart parametr: `def greet(name = \"dost\")`."
        },
        {
          "az": "Açar sözlü parametr: `def area(width:, height:)`."
        },
        {
          "az": "`?` ilə bitən metodlar doğru/yalan qaytarır (`even?`), `!` ilə bitənlər obyekti dəyişir (`sort!`)."
        }
      ],
      "code": "def greet(name = \"dost\")\n  \"Salam, #{name}!\"\nend\n\ndef area(width:, height:)\n  width * height\nend\n\nputs greet\nputs greet(\"Leyla\")\nputs area(width: 3, height: 4)\nputs 7.even?",
      "output": "Salam, dost!\nSalam, Leyla!\n12\nfalse"
    },
    {
      "id": "blocks",
      "title": {
        "az": "Bloklar və iteratorlar"
      },
      "simple": {
        "az": "Blok metoda verilən kiçik təlimatdır: \"hər element üçün bunu et\". `map`, `select`, `reduce` kimi metodlar blok qəbul edir — bu, Ruby-nin ən sevilən xüsusiyyətidir."
      },
      "points": [
        {
          "az": "Qısa blok `{ |x| ... }`, uzun blok `do |x| ... end`."
        },
        {
          "az": "`map` çevirir, `select` süzür, `reduce`/`sum` toplayır."
        },
        {
          "az": "`&:upcase` — `{ |s| s.upcase }`-in qısa yazılışı."
        }
      ],
      "code": "nums = [1, 2, 3, 4, 5, 6]\np nums.select(&:even?).map { |n| n * n }\np nums.sum\np %w[baku ganja].map(&:capitalize)",
      "output": "[4, 16, 36]\n21\n[\"Baku\", \"Ganja\"]"
    },
    {
      "id": "collections",
      "title": {
        "az": "Massivlər və hash-lər"
      },
      "simple": {
        "az": "Massiv sıralı siyahıdır, hash isə açar-dəyər lüğətidir. Hash açarları adətən simvol olur: `{ name: \"Aysel\" }`."
      },
      "points": [
        {
          "az": "`arr << x` sona əlavə edir; `arr.first`, `arr.last`, `arr.include?(x)`."
        },
        {
          "az": "`h = Hash.new(0)` — olmayan açar üçün standart dəyər 0 (sayğaclar üçün ideal)."
        },
        {
          "az": "`h.each { |k, v| ... }` — hash-i gəzmək."
        }
      ],
      "code": "cities = [\"Baku\", \"Ganja\"]\ncities << \"Shaki\"\nputs cities.length\n\ncounts = Hash.new(0)\n\"to be or not to be\".split.each { |w| counts[w] += 1 }\nputs counts.map { |w, n| \"#{w}=#{n}\" }.join(\" \")\n\nuser = { name: \"Murad\", age: 31 }\nputs user[:name]",
      "output": "3\nto=2 be=2 or=1 not=1\nMurad"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər"
      },
      "simple": {
        "az": "Sinif çertyojdur. `initialize` konstruktordur, `@` ilə başlayan dəyişənlər obyektin sahələridir. `attr_reader` sahəni oxumaq üçün metodu avtomatik yaradır."
      },
      "points": [
        {
          "az": "`attr_reader :owner` — oxumaq, `attr_accessor` — oxumaq və yazmaq."
        },
        {
          "az": "`to_s` metodu obyektin mətn görünüşünü təyin edir."
        },
        {
          "az": "Varislik: `class Savings < Account`."
        }
      ],
      "code": "class Account\n  attr_reader :owner, :balance\n\n  def initialize(owner, balance = 0)\n    @owner = owner\n    @balance = balance\n  end\n\n  def deposit(amount)\n    @balance += amount if amount.positive?\n    self\n  end\nend\n\nacc = Account.new(\"Aysel\", 100)\nacc.deposit(50).deposit(-5)\nputs \"#{acc.owner}: #{acc.balance}\"",
      "output": "Aysel: 150"
    },
    {
      "id": "errors",
      "title": {
        "az": "İstisnalar"
      },
      "simple": {
        "az": "Ruby-də istisna `raise` ilə atılır, `begin/rescue/ensure` ilə tutulur. `ensure` bloku hər halda işləyir."
      },
      "points": [
        {
          "az": "`raise ArgumentError, \"mesaj\"`."
        },
        {
          "az": "`rescue ZeroDivisionError => e` — konkret növü tutmaq; `e.message` mesajdır."
        },
        {
          "az": "Metod içində `begin` yazmadan birbaşa `rescue` istifadə etmək olar."
        }
      ],
      "code": "def divide(a, b)\n  a / b\nrescue ZeroDivisionError => e\n  puts \"Xəta: #{e.message}\"\n  nil\nensure\n  puts \"yoxlandı\"\nend\n\np divide(10, 2)\np divide(1, 0)",
      "output": "yoxlandı\n5\nXəta: divided by 0\nyoxlandı\nnil"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
