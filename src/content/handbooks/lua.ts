import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "lua",
  "codeLang": "lua",
  "intro": {
    "az": "Lua kiçik, sürətli və başqa proqramların içinə yerləşdirilən skript dilidir: Roblox, World of Warcraft əlavələri, Neovim konfiqurasiyası və bir çox oyun mühərriki onu istifadə edir. Bu dərslik dəyişənlərdən cədvəllərə, funksiyalara, metatable-lara və xətalara qədər əsasları izah edir. Kodu `lua fayl.lua` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Lua minimalist dildir: az açar söz, sadə qaydalar. Bloklar `end` ilə bağlanır, nöqtəli vergül lazım deyil. Ən böyük fərqi: siyahılar 1-dən nömrələnir, 0-dan yox."
      },
      "points": [
        {
          "az": "`print(...)` çap edir; bir neçə dəyəri tab ilə ayırır."
        },
        {
          "az": "Mətnləri birləşdirmək üçün `..` operatoru: `\"Salam, \" .. name`."
        },
        {
          "az": "Şərh `--` ilə, çoxsətirli şərh `--[[ ... ]]` ilə yazılır."
        }
      ],
      "code": "local name = \"Aysel\"\nprint(\"Salam, Lua!\")\nprint(\"Xoş gəldin, \" .. name .. \"!\")",
      "output": "Salam, Lua!\nXoş gəldin, Aysel!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Lua-da dəyişənlər standart olaraq qlobaldır — bu, səhvlərə yol açır. Ona görə hər dəyişəni `local` ilə elan edin. Tiplər azdır: `nil`, `boolean`, `number`, `string`, `table`, `function`."
      },
      "points": [
        {
          "az": "`local x = 10` — yalnız cari blokda görünür."
        },
        {
          "az": "`type(x)` tipin adını qaytarır."
        },
        {
          "az": "`#s` mətnin (və ya siyahının) uzunluğudur."
        },
        {
          "az": "Yalnız `nil` və `false` yalan sayılır; `0` doğrudur."
        }
      ],
      "code": "local age = 24\nlocal price = 12.5\nlocal city = \"Baku\"\nprint(city, age, price)\nprint(type(age), type(city), #city)\nprint(0 and \"0 doğrudur\" or \"yalan\")",
      "output": "Baku\t24\t12.5\nnumber\tstring\t4\n0 doğrudur"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if ... then ... elseif ... else ... end` şəklindədir. Rəqəmli dövr `for i = 1, 5 do`, cədvəli gəzmək üçün `ipairs` (siyahı) və `pairs` (lüğət) istifadə olunur."
      },
      "points": [
        {
          "az": "Bərabər deyil: `~=` (başqa dillərdəki `!=` deyil)."
        },
        {
          "az": "Məntiqi operatorlar sözlərlədir: `and`, `or`, `not`."
        },
        {
          "az": "`for i = 10, 1, -1` — addım mənfi olarsa geriyə sayır."
        },
        {
          "az": "`while ... do ... end` və `repeat ... until şərt`."
        }
      ],
      "code": "for _, score in ipairs({95, 72, 40}) do\n  local grade\n  if score >= 90 then grade = \"A\"\n  elseif score >= 60 then grade = \"B\"\n  else grade = \"F\" end\n  print(score .. \": \" .. grade)\nend",
      "output": "95: A\n72: B\n40: F"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Lua-da funksiya adi dəyərdir: dəyişənə yazmaq, başqa funksiyaya ötürmək olar. Funksiya bir neçə dəyər qaytara bilər — bu, Lua-nın rahat xüsusiyyətlərindən biridir."
      },
      "points": [
        {
          "az": "`local function add(a, b) return a + b end`."
        },
        {
          "az": "Çoxlu nəticə: `return min, max` → `local lo, hi = f()`."
        },
        {
          "az": "Çatışmayan arqument `nil` olur; standart dəyər üçün `name = name or \"dost\"`."
        },
        {
          "az": "Anonim funksiya: `function(x) return x * 2 end`."
        }
      ],
      "code": "local function greet(name)\n  name = name or \"dost\"\n  return \"Salam, \" .. name .. \"!\"\nend\n\nlocal function minmax(a, b)\n  if a < b then return a, b end\n  return b, a\nend\n\nprint(greet())\nprint(greet(\"Leyla\"))\nlocal lo, hi = minmax(9, 4)\nprint(lo, hi)",
      "output": "Salam, dost!\nSalam, Leyla!\n4\t9"
    },
    {
      "id": "tables",
      "title": {
        "az": "Cədvəllər (table)"
      },
      "simple": {
        "az": "Cədvəl Lua-nın yeganə məlumat strukturudur və hər şeyi əvəz edir: siyahı, lüğət, obyekt, modul. Bir qutu kimidir ki, ona həm nömrəli, həm də adlı çəkmələr qoymaq olar."
      },
      "points": [
        {
          "az": "Siyahı: `local t = {\"a\", \"b\"}` — `t[1]` birinci elementdir."
        },
        {
          "az": "Lüğət: `local u = {name = \"Aysel\", age = 24}` — `u.name` və ya `u[\"name\"]`."
        },
        {
          "az": "`table.insert(t, x)`, `table.remove(t)`, `table.concat(t, \", \")`, `table.sort(t)`."
        },
        {
          "az": "`pairs` sırasız gəzir; sıra lazımdırsa, açarları ayrıca sıralayın."
        }
      ],
      "code": "local nums = {5, 2, 8}\ntable.insert(nums, 1)\ntable.sort(nums)\nprint(table.concat(nums, \", \"), #nums)\n\nlocal user = {name = \"Murad\", age = 31}\nuser.city = \"Ganja\"\nprint(user.name, user.city)",
      "output": "1, 2, 5, 8\t4\nMurad\tGanja"
    },
    {
      "id": "strings",
      "title": {
        "az": "Mətn funksiyaları"
      },
      "simple": {
        "az": "`string` kitabxanası mətnlə iş üçündür. Lua-nın öz \"şablon\" (pattern) sistemi var — regex-in sadələşdirilmiş versiyası."
      },
      "points": [
        {
          "az": "`string.upper(s)` və ya qısa yazılış `s:upper()`."
        },
        {
          "az": "`s:format` → `string.format(\"%.2f\", x)` ədədi formatlayır."
        },
        {
          "az": "`s:gmatch(\"%a+\")` sözləri gəzir; `%d` rəqəm, `%a` hərf, `%s` boşluq."
        },
        {
          "az": "`s:gsub(\"a\", \"b\")` əvəz edir."
        }
      ],
      "code": "local text = \"to be or not to be\"\nlocal count = 0\nfor word in text:gmatch(\"%a+\") do count = count + 1 end\nprint(count, text:upper())\nprint(string.format(\"Cəm: %.2f AZN\", 12.5 * 3))\nprint((text:gsub(\"be\", \"BE\")))",
      "output": "6\tTO BE OR NOT TO BE\nCəm: 37.50 AZN\nto BE or not to BE"
    },
    {
      "id": "oop",
      "title": {
        "az": "Obyektlər və metatable"
      },
      "simple": {
        "az": "Lua-da sinif yoxdur, amma cədvəllər və metatable ilə obyekt yaradılır. Metatable cədvələ \"tapılmayan açarı başqa yerdə axtar\" (`__index`) kimi davranış verir. İki nöqtə (`obj:method()`) obyekti avtomatik `self` kimi ötürür."
      },
      "points": [
        {
          "az": "`setmetatable(obj, Class)` obyekti sinfə bağlayır."
        },
        {
          "az": "`Class.__index = Class` — metodlar sinif cədvəlindən tapılır."
        },
        {
          "az": "`function Class:deposit(x)` — `self` avtomatik gəlir."
        }
      ],
      "code": "local Account = {}\nAccount.__index = Account\n\nfunction Account.new(owner, balance)\n  return setmetatable({owner = owner, balance = balance or 0}, Account)\nend\n\nfunction Account:deposit(amount)\n  if amount > 0 then self.balance = self.balance + amount end\nend\n\nlocal a = Account.new(\"Aysel\", 100)\na:deposit(50)\nprint(a.owner .. \": \" .. a.balance)",
      "output": "Aysel: 150"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar: error və pcall"
      },
      "simple": {
        "az": "Lua-da xəta `error()` ilə atılır. `pcall` (protected call) funksiyanı \"qorunan\" rejimdə çağırır: xəta olsa proqram dayanmır, `false` və xəta mesajı qaytarılır."
      },
      "points": [
        {
          "az": "`error(\"mesaj\")` — xəta atmaq; ikinci arqument `0` mövqe məlumatını çıxarır."
        },
        {
          "az": "`local ok, result = pcall(f, arg)` — `ok` uğur olub-olmadığını göstərir."
        },
        {
          "az": "`assert(şərt, \"mesaj\")` — şərt yalandırsa xəta atır."
        }
      ],
      "code": "local function divide(a, b)\n  if b == 0 then error(\"sıfıra bölmək olmaz\", 0) end\n  return a / b\nend\n\nfor _, b in ipairs({4, 0}) do\n  local ok, result = pcall(divide, 10, b)\n  if ok then print(\"nəticə: \" .. result)\n  else print(\"Xəta: \" .. result) end\nend",
      "output": "nəticə: 2.5\nXəta: sıfıra bölmək olmaz"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
