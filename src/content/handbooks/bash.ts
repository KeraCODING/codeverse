import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "bash",
  "codeLang": "bash",
  "intro": {
    "az": "Bash Linux və macOS terminalının dilidir: əmrləri birləşdirib işləri avtomatlaşdırır. Bu dərslik ilk skriptdən dəyişənlərə, şərtlərə, dövrlərə, funksiyalara, boru kəmərlərinə (pipe) və xətaların idarəsinə qədər əsasları izah edir. Windows-da Git Bash və ya WSL ilə işlədə bilərsiniz."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk skript"
      },
      "simple": {
        "az": "Bash skripti terminala yazacağınız əmrlərin siyahısıdır — reseptdəki addımlar kimi ardıcıl icra olunur. Birinci sətirdəki `#!/bin/bash` (shebang) sistemə hansı proqramın işlədəcəyini deyir."
      },
      "points": [
        {
          "az": "Skripti işə salmaq: `bash salam.sh` və ya `chmod +x salam.sh && ./salam.sh`."
        },
        {
          "az": "`echo` mətni çap edir."
        },
        {
          "az": "Şərh `#` ilə yazılır."
        }
      ],
      "code": "#!/bin/bash\necho \"Salam, Bash!\"\necho \"Bugünkü qovluq: $(basename \"$PWD\")\" > /dev/null\necho \"Hazırdır\"",
      "output": "Salam, Bash!\nHazırdır"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər"
      },
      "simple": {
        "az": "Bash dəyişəni sadə etiketdir. Bərabərlik işarəsinin ətrafında boşluq olmamalıdır — `x = 5` səhvdir, `x=5` düzdür. Dəyəri oxumaq üçün `$` yazılır."
      },
      "points": [
        {
          "az": "`name=\"Alice\"`, istifadə: `\"$name\"` — dəyişənləri həmişə dırnağa alın."
        },
        {
          "az": "Əmrin nəticəsini dəyişənə yazmaq: `today=$(date +%F)`."
        },
        {
          "az": "Hesab: `$(( a + b ))`."
        },
        {
          "az": "Skriptin arqumentləri: `$1`, `$2`, hamısı `\"$@\"`, sayı `$#`."
        }
      ],
      "code": "#!/bin/bash\nname=\"Alice\"\nage=24\nnext=$(( age + 1 ))\nfiles=$(printf \"a\\nb\\nc\" | wc -l)\necho \"$name gələn il $next yaşında olacaq\"\necho \"sətir sayı: $files\"",
      "output": "Alice gələn il 25 yaşında olacaq\nsətir sayı: 2"
    },
    {
      "id": "conditions",
      "title": {
        "az": "Şərtlər"
      },
      "simple": {
        "az": "Bash-də şərt əmrin uğurlu olub-olmamasıdır: `0` uğur, digər kodlar xəta deməkdir. `[[ ]]` mötərizələri müqayisə üçün xüsusi əmrdir."
      },
      "points": [
        {
          "az": "`if [[ $x -gt 5 ]]; then ... elif ...; else ...; fi`."
        },
        {
          "az": "Ədədlər: `-eq`, `-ne`, `-lt`, `-gt`; mətnlər: `==`, `!=`, `-z` (boş)."
        },
        {
          "az": "Fayllar: `-f` (fayl var), `-d` (qovluq var)."
        },
        {
          "az": "`&&` əvvəlki uğurlu olanda, `||` uğursuz olanda işləyir."
        }
      ],
      "code": "#!/bin/bash\nscore=72\nif [[ $score -ge 90 ]]; then\n  echo \"A\"\nelif [[ $score -ge 60 ]]; then\n  echo \"B\"\nelse\n  echo \"F\"\nfi\n[[ -d /tmp ]] && echo \"/tmp mövcuddur\"",
      "output": "B\n/tmp mövcuddur"
    },
    {
      "id": "loops",
      "title": {
        "az": "Dövrlər"
      },
      "simple": {
        "az": "Dövr eyni əmri bir neçə element üçün təkrarlayır: faylların hamısının adını dəyişmək, siyahıdakı hər serverə qoşulmaq. `for` siyahını, `while` şərti gəzir."
      },
      "points": [
        {
          "az": "`for x in a b c; do ...; done` və `for i in {1..5}`."
        },
        {
          "az": "`for f in *.txt` — qovluqdakı fayllar."
        },
        {
          "az": "`while read -r line; do ...; done < fayl` — faylı sətir-sətir oxumaq."
        }
      ],
      "code": "#!/bin/bash\nfor city in Baku Ganja Shaki; do\n  echo \"Şəhər: $city\"\ndone\n\ntotal=0\nfor i in {1..5}; do\n  total=$(( total + i ))\ndone\necho \"Cəm: $total\"",
      "output": "Şəhər: Baku\nŞəhər: Ganja\nŞəhər: Shaki\nCəm: 15"
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya bir neçə əmri bir ad altında toplayır. Arqumentlər `$1`, `$2` kimi gəlir. Bash funksiyası \"nəticəni\" çap edərək qaytarır, `return` isə yalnız çıxış kodunu (0–255) verir."
      },
      "points": [
        {
          "az": "`greet() { echo \"Salam, $1\"; }` — elan, `greet Alice` — çağırış."
        },
        {
          "az": "`local` dəyişəni funksiya ilə məhdudlaşdırır."
        },
        {
          "az": "Nəticəni götürmək: `result=$(square 7)`."
        }
      ],
      "code": "#!/bin/bash\nsquare() {\n  local n=$1\n  echo $(( n * n ))\n}\n\ngreet() {\n  echo \"Salam, ${1:-dost}!\"\n}\n\nresult=$(square 7)\necho \"$result\"\ngreet\ngreet Laura",
      "output": "49\nSalam, dost!\nSalam, Laura!"
    },
    {
      "id": "pipes",
      "title": {
        "az": "Boru kəmərləri və yönləndirmə"
      },
      "simple": {
        "az": "Boru (`|`) bir əmrin nəticəsini digərinə ötürür — fabrik konveyeri kimi: biri süzür, digəri sıralayır, üçüncüsü sayır. Bash-in gücü kiçik əmrləri birləşdirməkdədir."
      },
      "points": [
        {
          "az": "`cmd1 | cmd2` — çıxışı növbəti əmrə ötürür."
        },
        {
          "az": "`> fayl` yazır (üzərinə), `>> fayl` əlavə edir, `< fayl` oxuyur."
        },
        {
          "az": "`2>&1` xəta çıxışını adi çıxışa birləşdirir."
        },
        {
          "az": "Faydalı alətlər: `grep`, `sort`, `uniq -c`, `wc -l`, `cut`, `head`."
        }
      ],
      "code": "#!/bin/bash\nprintf \"alma\\narmud\\nalma\\ngilas\\nalma\\n\" > meyveler.txt\nsort meyveler.txt | uniq -c | sort -rn | head -n 1\ngrep -c \"alma\" meyveler.txt\nrm meyveler.txt",
      "output": "      3 alma\n3"
    },
    {
      "id": "arrays",
      "title": {
        "az": "Massivlər"
      },
      "simple": {
        "az": "Bash massivi siyahı saxlayır. Sintaksisi bir az qəribədir, amma bir neçə şablonu yadda saxlamaq kifayətdir."
      },
      "points": [
        {
          "az": "`arr=(a b c)`, element `${arr[0]}`, hamısı `\"${arr[@]}\"`, sayı `${#arr[@]}`."
        },
        {
          "az": "Əlavə etmək: `arr+=(d)`."
        },
        {
          "az": "Assosiativ massiv (lüğət): `declare -A age; age[Alice]=24`."
        }
      ],
      "code": "#!/bin/bash\ncities=(Baku Ganja)\ncities+=(Shaki)\necho \"${#cities[@]} şəhər: ${cities[*]}\"\n\ndeclare -A age\nage[Alice]=24\nage[Mason]=31\necho \"Mason: ${age[Mason]}\"",
      "output": "3 şəhər: Baku Ganja Shaki\nMason: 31"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətaların idarəsi"
      },
      "simple": {
        "az": "Standart halda Bash xətanı görməzdən gəlib növbəti əmrə keçir — bu, təhlükəlidir. `set -euo pipefail` skripti \"ciddi rejimə\" keçirir: xəta olanda dayanır, təyin olunmamış dəyişəni səhv sayır."
      },
      "points": [
        {
          "az": "`set -e` — əmr uğursuz olsa dayan; `-u` — təyin olunmamış dəyişən xətadır; `-o pipefail` — borudakı xəta da sayılır."
        },
        {
          "az": "`$?` son əmrin çıxış kodudur."
        },
        {
          "az": "`trap 'echo xəta' ERR` xəta anında əmr işlədir."
        }
      ],
      "code": "#!/bin/bash\nset -euo pipefail\n\nif ! ls /yoxdur-bele-qovluq > /dev/null 2>&1; then\n  echo \"Qovluq tapılmadı (kod: 2)\"\nfi\n\nfalse || echo \"əvvəlki əmr uğursuz oldu\"\necho \"skript davam edir\"",
      "output": "Qovluq tapılmadı (kod: 2)\nəvvəlki əmr uğursuz oldu\nskript davam edir"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
