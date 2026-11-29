import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "elixir",
  "codeLang": "elixir",
  "intro": {
    "az": "Elixir Erlang virtual maşınında (BEAM) işləyən funksional dildir: milyonlarla eyni vaxtda bağlantını idarə edən, nasazlığa davamlı sistemlər üçün yaradılıb (WhatsApp, Discord). Phoenix veb freymvorku ilə məşhurdur. Bu dərslik əsaslardan proseslərə qədər izah edir. Kodu `elixir fayl.exs` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Elixir kodu oxunaqlıdır və Ruby-yə bənzəyir, amma tamamilə funksionaldır: məlumatlar dəyişmir, funksiyalar yeni dəyər qaytarır. `IO.puts` çap edir, `#{}` dəyəri mətnə yerləşdirir."
      },
      "points": [
        {
          "az": "`IO.puts` mətni çap edir, `IO.inspect` istənilən dəyəri göstərir."
        },
        {
          "az": "Şərh `#` ilə yazılır."
        },
        {
          "az": "`iex` interaktiv konsoldur — kodu sınamaq üçün ideal."
        }
      ],
      "code": "name = \"Aysel\"\nIO.puts(\"Salam, Elixir!\")\nIO.puts(\"Xoş gəldin, #{name}!\")\nIO.inspect(1 + 2 * 3)",
      "output": "Salam, Elixir!\nXoş gəldin, Aysel!\n7"
    },
    {
      "id": "types",
      "title": {
        "az": "Əsas tiplər"
      },
      "simple": {
        "az": "Elixir-də tiplər: tam və kəsr ədədlər, mətn, atom (`:ok` kimi sabit ad), siyahı, kortej (tuple) və map. Atomlar nəticənin vəziyyətini göstərmək üçün çox istifadə olunur: `{:ok, dəyər}` və ya `{:error, səbəb}`."
      },
      "points": [
        {
          "az": "Atom: `:ok`, `:error`; `true`/`false` da atomdur."
        },
        {
          "az": "Kortej: `{:ok, 42}` — sabit ölçülü; siyahı: `[1, 2, 3]` — dəyişkən ölçülü."
        },
        {
          "az": "Map: `%{name: \"Aysel\", age: 24}` — `user.name` ilə oxunur."
        },
        {
          "az": "Mətn birləşdirmə: `<>`."
        }
      ],
      "code": "user = %{name: \"Murad\", age: 31}\nresult = {:ok, 42}\nIO.puts(user.name <> \" \" <> Integer.to_string(user.age))\nIO.inspect(result)\nIO.inspect(is_atom(:ok))",
      "output": "Murad 31\n{:ok, 42}\ntrue"
    },
    {
      "id": "pattern-matching",
      "title": {
        "az": "Nümunə uyğunlaşdırma"
      },
      "simple": {
        "az": "Elixir-də `=` \"mənimsətmə\" deyil, \"uyğunlaşdırma\"dır: sol tərəfi sağ tərəfə uyğunlaşdırmağa çalışır və dəyişənləri doldurur. Bu, məlumatı açmağın ən rahat yoludur."
      },
      "points": [
        {
          "az": "`{:ok, value} = {:ok, 42}` — `value` 42 olur."
        },
        {
          "az": "`[head | tail] = [1, 2, 3]` — baş və qalan hissə."
        },
        {
          "az": "Uyğunlaşmazsa `MatchError` atılır."
        },
        {
          "az": "`case` bir neçə nümunəni ardıcıl yoxlayır."
        }
      ],
      "code": "{:ok, value} = {:ok, 42}\n[first | rest] = [10, 20, 30]\nIO.inspect({value, first, rest})\n\nfor res <- [{:ok, \"fayl.txt\"}, {:error, :enoent}] do\n  case res do\n    {:ok, name} -> IO.puts(\"Açıldı: #{name}\")\n    {:error, reason} -> IO.puts(\"Xəta: #{reason}\")\n  end\nend",
      "output": "{42, 10, [20, 30]}\nAçıldı: fayl.txt\nXəta: enoent"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və modullar"
      },
      "simple": {
        "az": "Adlı funksiyalar modulun içində `def` ilə yazılır. Eyni adlı funksiyanın bir neçə \"başı\" ola bilər — hansı nümunəyə uyğun gəlirsə, o işləyir. Anonim funksiya `fn` ilə yaradılır və nöqtə ilə çağırılır."
      },
      "points": [
        {
          "az": "`defmodule Math do def add(a, b), do: a + b end`."
        },
        {
          "az": "Mühafizəçi: `def grade(s) when s >= 90, do: \"A\"`."
        },
        {
          "az": "Anonim: `double = fn x -> x * 2 end` → `double.(5)`; qısa: `&(&1 * 2)`."
        },
        {
          "az": "`defp` modula xüsusi (private) funksiyadır."
        }
      ],
      "code": "defmodule School do\n  def grade(s) when s >= 90, do: \"A\"\n  def grade(s) when s >= 60, do: \"B\"\n  def grade(_), do: \"F\"\nend\n\ndouble = fn x -> x * 2 end\nIO.puts(Enum.map_join([95, 72, 40], \" \", &School.grade/1))\nIO.inspect(double.(21))",
      "output": "A B F\n42"
    },
    {
      "id": "pipe",
      "title": {
        "az": "Boru operatoru |>"
      },
      "simple": {
        "az": "Boru operatoru `|>` əvvəlki nəticəni növbəti funksiyanın birinci arqumenti kimi ötürür. İç-içə çağırışlar əvəzinə addımlar yuxarıdan aşağı oxunur — resept kimi."
      },
      "points": [
        {
          "az": "`x |> f() |> g()` = `g(f(x))`."
        },
        {
          "az": "`String.trim`, `String.downcase`, `String.split` boru ilə yaxşı işləyir."
        },
        {
          "az": "Uzun boru zəncirləri hər sətirdə bir addım yazılır."
        }
      ],
      "code": "\"  Salam Dunya Salam  \"\n|> String.trim()\n|> String.downcase()\n|> String.split()\n|> Enum.frequencies()\n|> IO.inspect()",
      "output": "%{\"dunya\" => 1, \"salam\" => 2}"
    },
    {
      "id": "enum",
      "title": {
        "az": "Enum: kolleksiyalarla iş"
      },
      "simple": {
        "az": "`Enum` modulu siyahılar və map-lər üçün onlarla funksiya təqdim edir. Dövr yoxdur — onun yerinə `map`, `filter`, `reduce` və rekursiya istifadə olunur."
      },
      "points": [
        {
          "az": "`Enum.map`, `Enum.filter`, `Enum.reduce`, `Enum.sum`, `Enum.sort`."
        },
        {
          "az": "`for x <- list, şərt, do: ...` — siyahı ifadəsi (comprehension)."
        },
        {
          "az": "`1..10` — diapazon."
        },
        {
          "az": "`Stream` böyük məlumat üçün tənbəl variantdır."
        }
      ],
      "code": "nums = 1..6\nIO.inspect(nums |> Enum.filter(&(rem(&1, 2) == 0)) |> Enum.map(&(&1 * &1)))\nIO.inspect(Enum.reduce(nums, 0, fn x, acc -> x + acc end))\nIO.inspect(for x <- nums, x > 3, do: x * 100)",
      "output": "[4, 16, 36]\n21\n[400, 500, 600]"
    },
    {
      "id": "recursion",
      "title": {
        "az": "Rekursiya"
      },
      "simple": {
        "az": "Dəyişməz məlumatla dövr yazmaq mümkün olmadığı üçün təkrar rekursiya ilə ifadə olunur: funksiya özünü kiçilmiş məsələ ilə çağırır. Boş siyahı halı dayanma nöqtəsidir."
      },
      "points": [
        {
          "az": "`def sum([]), do: 0` — baza halı."
        },
        {
          "az": "`def sum([h | t]), do: h + sum(t)` — rekursiv hal."
        },
        {
          "az": "Quyruq rekursiyası (akkumulyatorla) böyük siyahılarda yaddaşa qənaət edir."
        }
      ],
      "code": "defmodule MyList do\n  def sum(list), do: do_sum(list, 0)\n\n  defp do_sum([], acc), do: acc\n  defp do_sum([h | t], acc), do: do_sum(t, acc + h)\n\n  def count_down(0), do: IO.puts(\"Start!\")\n  def count_down(n) do\n    IO.puts(n)\n    count_down(n - 1)\n  end\nend\n\nIO.inspect(MyList.sum([4, 8, 15, 16]))\nMyList.count_down(3)",
      "output": "43\n3\n2\n1\nStart!"
    },
    {
      "id": "processes",
      "title": {
        "az": "Proseslər və mesajlar"
      },
      "simple": {
        "az": "Elixir-in super gücü yüngül proseslərdir: hər biri ayrıca kiçik \"işçi\"dir, öz yaddaşı var və digərləri ilə yalnız mesajla danışır. Bir proses çöksə, digərlərinə təsir etmir; nəzarətçilər (supervisor) onu yenidən başladır."
      },
      "points": [
        {
          "az": "`spawn(fn -> ... end)` yeni proses yaradır, `self()` cari prosesdir."
        },
        {
          "az": "`send(pid, mesaj)` göndərir, `receive do ... end` gözləyir."
        },
        {
          "az": "`Task.async` / `Task.await` paralel iş üçün sadə interfeysdir."
        },
        {
          "az": "Real tətbiqlərdə `GenServer` və `Supervisor` istifadə olunur."
        }
      ],
      "code": "parent = self()\nspawn(fn -> send(parent, {:hello, \"işçi prosesdən salam\"}) end)\n\nreceive do\n  {:hello, msg} -> IO.puts(msg)\nafter\n  1000 -> IO.puts(\"cavab gəlmədi\")\nend\n\nresults = [1, 2, 3] |> Enum.map(&Task.async(fn -> &1 * 100 end)) |> Enum.map(&Task.await/1)\nIO.inspect(results)",
      "output": "işçi prosesdən salam\n[100, 200, 300]"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
