import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "go",
  "codeLang": "go",
  "intro": {
    "az": "Go (Golang) Google-da sadə, sürətli və paralel işləyən serverlər üçün yaradılıb. Bu dərslik ilk proqramdan dilimlərə (slice), xəritələrə, strukturlara, xəta idarəetməsinə və goroutine-lərə qədər əsasları izah edir. Kodu `go run main.go` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Go proqramı `package main` və `func main()` ilə başlayır. Go qəsdən sadə saxlanılıb: az açar söz, bir formatlama standartı (`gofmt`) və sürətli kompilyasiya."
      },
      "points": [
        {
          "az": "`import \"fmt\"` çap funksiyalarını qoşur."
        },
        {
          "az": "İşə salmaq: `go run main.go`; icra faylı yaratmaq: `go build`."
        },
        {
          "az": "İstifadə olunmayan dəyişən və ya import kompilyasiya xətasıdır."
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\nfunc main() {\n    fmt.Println(\"Salam, Go!\")\n}",
      "output": "Salam, Go!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Go-da dəyişən iki yolla yaradılır: tam yazılış `var x int = 5` və qısa `x := 5`. Tip bir dəfə təyin olunur və dəyişmir. Dəyər verilməyən dəyişən \"sıfır dəyər\" alır: `0`, `\"\"`, `false`."
      },
      "points": [
        {
          "az": "`:=` yalnız funksiya içində istifadə olunur."
        },
        {
          "az": "Əsas tiplər: `int`, `float64`, `string`, `bool`."
        },
        {
          "az": "Tiplər arasında avtomatik çevirmə yoxdur: `float64(n)` yazmaq lazımdır."
        },
        {
          "az": "`fmt.Printf` formatları: `%d`, `%.2f`, `%s`, `%v` (istənilən dəyər)."
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\nfunc main() {\n    var age int = 24\n    name := \"Aysel\"\n    height := 1.68\n    var active bool\n    fmt.Printf(\"%s %d %.2f %v\\n\", name, age, height, active)\n    fmt.Println(float64(age) / 5)\n}",
      "output": "Aysel 24 1.68 false\n4.8"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Go-da yalnız bir dövr var: `for`. O, həm klassik sayğac, həm `while`, həm də sonsuz dövr kimi yazılır. `if` şərtində mötərizə yazılmır, fiqurlu mötərizə isə məcburidir."
      },
      "points": [
        {
          "az": "`for i := 0; i < 3; i++ { }` — klassik; `for x < 10 { }` — while kimi."
        },
        {
          "az": "`for i, v := range slice` — indeks və dəyər."
        },
        {
          "az": "`switch`-də `break` lazım deyil; növbəti hala keçmək üçün `fallthrough` yazılır."
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\nfunc main() {\n    for i := 1; i <= 3; i++ {\n        if i%2 == 0 {\n            fmt.Println(i, \"cüt\")\n        } else {\n            fmt.Println(i, \"tək\")\n        }\n    }\n    n := 1\n    for n < 100 {\n        n *= 3\n    }\n    fmt.Println(n)\n}",
      "output": "1 tək\n2 cüt\n3 tək\n243"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Go funksiyası bir neçə nəticə qaytara bilər — bu, xətaları qaytarmaq üçün istifadə olunur. Parametrin tipi addan sonra yazılır."
      },
      "points": [
        {
          "az": "`func add(a, b int) int` — eyni tipli parametrləri birləşdirmək olar."
        },
        {
          "az": "Bir neçə nəticə: `func divmod(a, b int) (int, int)`."
        },
        {
          "az": "Lazım olmayan nəticəni `_` ilə atmaq olar."
        },
        {
          "az": "Funksiyalar dəyər kimi ötürülə bilər (closure)."
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\nfunc divmod(a, b int) (int, int) {\n    return a / b, a % b\n}\n\nfunc main() {\n    q, r := divmod(17, 5)\n    fmt.Println(q, r)\n    double := func(x int) int { return x * 2 }\n    fmt.Println(double(21))\n}",
      "output": "3 2\n42"
    },
    {
      "id": "slices-maps",
      "title": {
        "az": "Dilimlər (slice) və xəritələr (map)"
      },
      "simple": {
        "az": "Dilim ölçüsü dəyişə bilən siyahıdır — massivin üzərindəki pəncərə. Xəritə (map) isə açar-dəyər lüğətidir. Go-da kolleksiyalarla işin 90%-i bu ikisi ilədir."
      },
      "points": [
        {
          "az": "`s := []int{1, 2}`, `s = append(s, 3)` — `append` nəticəsini mütləq yenidən yazın."
        },
        {
          "az": "`s[1:3]` — 1-dən 3-ə qədər (3 daxil deyil) alt dilim."
        },
        {
          "az": "`m := map[string]int{}`; `v, ok := m[\"x\"]` — `ok` açarın olub-olmadığını göstərir."
        },
        {
          "az": "Map-in sırası təsadüfidir; sıralı çap üçün açarları ayrıca sıralayın."
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\nfunc main() {\n    nums := []int{4, 8}\n    nums = append(nums, 15, 16)\n    fmt.Println(nums, len(nums), nums[1:3])\n\n    stock := map[string]int{\"alma\": 12}\n    stock[\"armud\"] = 0\n    if v, ok := stock[\"gilas\"]; ok {\n        fmt.Println(v)\n    } else {\n        fmt.Println(\"gilas yoxdur\")\n    }\n}",
      "output": "[4 8 15 16] 4 [8 15]\ngilas yoxdur"
    },
    {
      "id": "structs",
      "title": {
        "az": "Strukturlar və metodlar"
      },
      "simple": {
        "az": "Go-da sinif yoxdur, struktur (struct) var: məlumat sahələrinin toplusu. Metodlar struktura \"qəbul edən\" (receiver) vasitəsilə bağlanır. Strukturu dəyişən metod göstərici qəbul edən (`*Account`) olmalıdır."
      },
      "points": [
        {
          "az": "`type Account struct { Owner string; Balance float64 }`."
        },
        {
          "az": "`func (a *Account) Deposit(x float64)` — strukturu dəyişən metod."
        },
        {
          "az": "Böyük hərflə başlayan adlar paketdən kənarda görünür (export olunur)."
        },
        {
          "az": "İnterfeyslər avtomatik ödənilir: lazım olan metodlar varsa, tip interfeysə uyğundur."
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\ntype Account struct {\n    Owner   string\n    Balance float64\n}\n\nfunc (a *Account) Deposit(x float64) {\n    if x > 0 {\n        a.Balance += x\n    }\n}\n\nfunc main() {\n    acc := Account{Owner: \"Aysel\", Balance: 100}\n    acc.Deposit(50)\n    fmt.Printf(\"%s: %.0f\\n\", acc.Owner, acc.Balance)\n}",
      "output": "Aysel: 150"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar"
      },
      "simple": {
        "az": "Go-da istisna yoxdur: xəta adi dəyərdir və funksiyadan son nəticə kimi qaytarılır. Hər çağırışdan sonra `if err != nil` yoxlanılır — səliqəli mühasib kimi, hər qəbzi yerindəcə yoxlamaq."
      },
      "points": [
        {
          "az": "`errors.New(\"...\")` və ya `fmt.Errorf(\"...: %w\", err)` xəta yaradır."
        },
        {
          "az": "Xəta yoxdursa `nil` qaytarılır."
        },
        {
          "az": "`defer` funksiya bitəndə işləyəcək əmri planlaşdırır (məs. faylı bağlamaq)."
        }
      ],
      "code": "package main\n\nimport (\n    \"errors\"\n    \"fmt\"\n)\n\nfunc divide(a, b float64) (float64, error) {\n    if b == 0 {\n        return 0, errors.New(\"sıfıra bölmək olmaz\")\n    }\n    return a / b, nil\n}\n\nfunc main() {\n    defer fmt.Println(\"son\")\n    if r, err := divide(10, 4); err == nil {\n        fmt.Println(r)\n    }\n    if _, err := divide(1, 0); err != nil {\n        fmt.Println(\"Xəta:\", err)\n    }\n}",
      "output": "2.5\nXəta: sıfıra bölmək olmaz\nson"
    },
    {
      "id": "concurrency",
      "title": {
        "az": "Goroutine və kanallar"
      },
      "simple": {
        "az": "Goroutine eyni anda işləyən yüngül işçidir: `go f()` yazmaq kifayətdir. Kanal (channel) işçilər arasında boru kəməridir — biri nəticəni boruya qoyur, digəri oradan götürür. Go-nun gücü məhz buradadır."
      },
      "points": [
        {
          "az": "`go work()` — funksiyanı ayrıca goroutine-də işə salır."
        },
        {
          "az": "`ch := make(chan int)`; `ch <- 5` göndərir, `x := <-ch` qəbul edir."
        },
        {
          "az": "`sync.WaitGroup` bir neçə goroutine-in bitməsini gözləyir."
        },
        {
          "az": "\"Yaddaşı paylaşmaqla əlaqə qurmayın; əlaqə quraraq yaddaşı paylaşın.\""
        }
      ],
      "code": "package main\n\nimport \"fmt\"\n\nfunc square(n int, out chan<- int) {\n    out <- n * n\n}\n\nfunc main() {\n    ch := make(chan int)\n    for i := 1; i <= 3; i++ {\n        go square(i, ch)\n    }\n    sum := 0\n    for i := 0; i < 3; i++ {\n        sum += <-ch\n    }\n    fmt.Println(\"Cəm:\", sum)\n}",
      "output": "Cəm: 14"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
