import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "powershell",
  "codeLang": "powershell",
  "intro": {
    "az": "PowerShell Microsoft-un əmr qabığı və skript dilidir: Windows-u, serverləri, Azure və Microsoft 365-i avtomatlaşdırmaq üçün istifadə olunur. Bash-dan fərqi: əmrlər mətn yox, obyektlər ötürür. PowerShell 7 Windows, Linux və macOS-da işləyir. Bu dərslik əsaslardan skriptlərə qədər izah edir. Kodu `pwsh fayl.ps1` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk skript və cmdlet-lər"
      },
      "simple": {
        "az": "PowerShell əmrləri cmdlet adlanır və \"Fel-İsim\" şəklində adlanır: `Get-Process`, `Set-Location`, `New-Item`. Bu ardıcıllıq əmrləri tapmağı asanlaşdırır: `Get-Command *service*` bütün xidmət əmrlərini göstərir."
      },
      "points": [
        {
          "az": "`Write-Output` çap edir (sadəcə dəyəri yazmaq da kifayətdir)."
        },
        {
          "az": "`Get-Help Get-Process -Examples` — istənilən əmrin nümunələri."
        },
        {
          "az": "Şərh `#` ilə, çoxsətirli şərh `<# ... #>` ilə yazılır."
        },
        {
          "az": "Böyük-kiçik hərf fərqi yoxdur: `get-process` də işləyir."
        }
      ],
      "code": "$name = \"Aysel\"\nWrite-Output \"Salam, PowerShell!\"\nWrite-Output \"Xoş gəldin, $name!\"\n\"2 + 3 = $(2 + 3)\"",
      "output": "Salam, PowerShell!\nXoş gəldin, Aysel!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Dəyişənlər `$` ilə başlayır. PowerShell .NET üzərində qurulub, ona görə hər dəyər .NET obyektidir və metodları var: `\"salam\".ToUpper()`. Tipi kvadrat mötərizədə məcbur etmək olar: `[int]$x = \"42\"`."
      },
      "points": [
        {
          "az": "İkiqat dırnaqda dəyişənlər əvəz olunur, təkqatda yox."
        },
        {
          "az": "İfadə: `\"Cəm: $($a + $b)\"`."
        },
        {
          "az": "`$x.GetType().Name` — tipin adı."
        },
        {
          "az": "Müqayisə operatorları sözlədir: `-eq`, `-ne`, `-gt`, `-lt`, `-like`, `-match`."
        }
      ],
      "code": "$city = \"Baku\"\n[int]$age = \"24\"\n$age++\n$price = 12.5\n\"$city $age $($price * 3)\"\n$age.GetType().Name\n\"salam\".ToUpper()",
      "output": "Baku 25 37.5\nInt32\nSALAM"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if/elseif/else`, seçim `switch`, dövrlər `foreach`, `for`, `while`. Müqayisə `-ge` kimi operatorlarla yazılır, çünki `>` yönləndirmə (faylı yazmaq) deməkdir."
      },
      "points": [
        {
          "az": "`if ($x -gt 5) { ... } elseif (...) { ... } else { ... }`."
        },
        {
          "az": "`foreach ($item in $list) { ... }`."
        },
        {
          "az": "`switch` şərtləri skript bloku ilə yaza bilər: `{ $_ -ge 90 }`."
        },
        {
          "az": "`1..5` — diapazon."
        }
      ],
      "code": "foreach ($score in 95, 72, 40) {\n    if ($score -ge 90) { $grade = \"A\" }\n    elseif ($score -ge 60) { $grade = \"B\" }\n    else { $grade = \"F\" }\n    \"${score}: $grade\"\n}\n$total = 0\nforeach ($i in 1..5) { $total += $i }\n\"Cəm: $total\"",
      "output": "95: A\n72: B\n40: F\nCəm: 15"
    },
    {
      "id": "pipeline",
      "title": {
        "az": "Boru kəməri: obyektlərlə iş"
      },
      "simple": {
        "az": "PowerShell-in əsas gücü obyekt borusudur: `|` bir əmrin nəticəsini (obyektləri) növbətiyə ötürür. Mətn kəsib-doğramaq lazım deyil — xassələrə adla müraciət edirsiniz. `$_` borudakı cari obyektdir."
      },
      "points": [
        {
          "az": "`Where-Object { $_.CPU -gt 10 }` — süzmə (qısa: `?`)."
        },
        {
          "az": "`Select-Object Name, Id` — sütun seçmək; `Sort-Object` — sıralamaq."
        },
        {
          "az": "`ForEach-Object { $_ * 2 }` — hər element üçün (qısa: `%`)."
        },
        {
          "az": "`Measure-Object -Sum -Average` — statistika."
        }
      ],
      "code": "$nums = 5, 2, 8, 1\n$nums | Sort-Object | ForEach-Object { $_ * 10 }\n($nums | Where-Object { $_ % 2 -eq 0 }).Count\n($nums | Measure-Object -Sum).Sum\n\n# Real nümunə: ən çox yaddaş istifadə edən 3 proses\n# Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 3 Name",
      "output": "10\n20\n50\n80\n2\n16"
    },
    {
      "id": "collections",
      "title": {
        "az": "Massivlər və hash cədvəllər"
      },
      "simple": {
        "az": "Massiv `@()` və ya sadəcə vergüllə yaradılır. Hash cədvəl (lüğət) `@{}` ilə yaradılır. `[PSCustomObject]` isə öz obyektinizi qurmağın ən rahat yoludur — cədvəl kimi göstərilir və CSV/JSON-a çevrilir."
      },
      "points": [
        {
          "az": "`$list = @(1, 2, 3); $list += 4` — elementin sayı `$list.Count`."
        },
        {
          "az": "`$ages = @{ Aysel = 24; Murad = 31 }`, `$ages[\"Murad\"]` və ya `$ages.Murad`."
        },
        {
          "az": "`[PSCustomObject]@{ Name = \"Aysel\"; Age = 24 }`."
        },
        {
          "az": "`ConvertTo-Json`, `Export-Csv` — obyektləri fayla yazmaq."
        }
      ],
      "code": "$cities = @(\"Baku\", \"Ganja\")\n$cities += \"Shaki\"\n\"$($cities.Count) şəhər: $($cities -join ', ')\"\n\n$ages = @{ Aysel = 24; Murad = 31 }\n$ages[\"Leyla\"] = 19\n$ages.Murad\n\n$user = [PSCustomObject]@{ Name = \"Aysel\"; City = \"Baku\" }\n$user | ConvertTo-Json -Compress",
      "output": "3 şəhər: Baku, Ganja, Shaki\n31\n{\"Name\":\"Aysel\",\"City\":\"Baku\"}"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar və parametrlər"
      },
      "simple": {
        "az": "Funksiya `function Fel-İsim { param(...) }` şəklində yazılır. `param` blokunda tiplər, məcburi parametrlər və standart dəyərlər göstərilir. Funksiyanın çıxardığı hər dəyər nəticəyə düşür."
      },
      "points": [
        {
          "az": "`param([string]$Name = \"dost\")` — standart dəyər."
        },
        {
          "az": "`[Parameter(Mandatory)]` — parametr məcburidir."
        },
        {
          "az": "Çağırış: `Get-Greeting -Name Leyla` (mötərizə və vergül yox!)."
        },
        {
          "az": "`[CmdletBinding()]` funksiyanı tam cmdlet kimi edir (`-Verbose` və s.)."
        }
      ],
      "code": "function Get-Greeting {\n    param([string]$Name = \"dost\")\n    \"Salam, $Name!\"\n}\n\nfunction Get-Area {\n    param([Parameter(Mandatory)][double]$Width, [double]$Height = 1)\n    $Width * $Height\n}\n\nGet-Greeting\nGet-Greeting -Name Leyla\nGet-Area -Width 3 -Height 4",
      "output": "Salam, dost!\nSalam, Leyla!\n12"
    },
    {
      "id": "files",
      "title": {
        "az": "Fayllar və sistem"
      },
      "simple": {
        "az": "PowerShell fayl sistemi, reyestr və xidmətlərlə eyni əmrlərlə işləyir. `Get-ChildItem` qovluğu siyahılayır, `Get-Content` faylı oxuyur, `Set-Content` yazır. Sistem idarəçiləri bununla yüzlərlə kompüteri avtomatlaşdırır."
      },
      "points": [
        {
          "az": "`Get-ChildItem -Path . -Filter *.log -Recurse` — faylları tapmaq."
        },
        {
          "az": "`Get-Content fayl.txt`, `Set-Content`, `Add-Content`."
        },
        {
          "az": "`Test-Path` — fayl/qovluq mövcuddurmu."
        },
        {
          "az": "`Join-Path` yolları əməliyyat sisteminə uyğun birləşdirir."
        }
      ],
      "code": "$path = Join-Path ([IO.Path]::GetTempPath()) \"qeyd.txt\"\nSet-Content -Path $path -Value \"alma 12\", \"armud 0\"\nAdd-Content -Path $path -Value \"gilas 5\"\nforeach ($line in Get-Content $path) {\n    $name, $n = $line -split \" \"\n    if ([int]$n -gt 0) { \"${name}: var\" } else { \"${name}: bitib\" }\n}\nRemove-Item $path",
      "output": "alma: var\narmud: bitib\ngilas: var"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətaların idarəsi"
      },
      "simple": {
        "az": "PowerShell-də iki növ xəta var: dayandırmayan (əmr davam edir) və dayandıran. `try/catch` yalnız dayandıran xətaları tutur, ona görə `-ErrorAction Stop` ilə dayandırmayan xətanı dayandırana çevirmək lazımdır."
      },
      "points": [
        {
          "az": "`try { ... } catch { $_.Exception.Message } finally { ... }`."
        },
        {
          "az": "`Get-Item yoxdur.txt -ErrorAction Stop` — xətanı tutula bilən edir."
        },
        {
          "az": "`throw \"mesaj\"` — öz xətanızı atmaq."
        },
        {
          "az": "`$ErrorActionPreference = 'Stop'` bütün skript üçün ciddi rejimdir."
        }
      ],
      "code": "function Divide([double]$a, [double]$b) {\n    if ($b -eq 0) { throw \"sıfıra bölmək olmaz\" }\n    $a / $b\n}\n\ntry {\n    Divide 10 4\n    Divide 1 0\n} catch {\n    \"Xəta: $($_.Exception.Message)\"\n} finally {\n    \"son\"\n}",
      "output": "2.5\nXəta: sıfıra bölmək olmaz\nson"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
