import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "perl",
  "codeLang": "perl",
  "intro": {
    "az": "Perl mətn emalı və sistem skriptləri üçün güclü dildir — \"İsveçrə bıçağı\" adlanır. Bu dərslik ilk skriptdən skalyar, massiv və hash dəyişənlərə, alt proqramlara, müntəzəm ifadələrə (regex) və fayllarla işə qədər əsasları izah edir. Kodu `perl fayl.pl` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk skript"
      },
      "simple": {
        "az": "Perl skripti yuxarıdan aşağı icra olunur. `use strict; use warnings;` sətirləri səhvləri erkən tutan təhlükəsizlik kəmərləridir — hər skripti onlarla başlayın."
      },
      "points": [
        {
          "az": "`print` çap edir, `say` (`use feature 'say'` ilə) sonda yeni sətir əlavə edir."
        },
        {
          "az": "Hər əmr `;` ilə bitir, şərh `#` ilə yazılır."
        },
        {
          "az": "İkiqat dırnaq içində dəyişənlər əvəz olunur."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nmy $name = \"Aysel\";\nsay \"Salam, Perl!\";\nsay \"Xoş gəldin, $name!\";",
      "output": "Salam, Perl!\nXoş gəldin, Aysel!"
    },
    {
      "id": "variables",
      "title": {
        "az": "Skalyar, massiv və hash"
      },
      "simple": {
        "az": "Perl dəyişənin növünü işarə ilə göstərir: `$` tək dəyər (skalyar), `@` siyahı (massiv), `%` lüğət (hash). Bu, qutunun üstündəki rəngli etiket kimidir."
      },
      "points": [
        {
          "az": "`my $x = 5;`, `my @list = (1, 2, 3);`, `my %age = (Aysel => 24);`."
        },
        {
          "az": "Massiv elementi `$list[0]`, hash elementi `$age{Aysel}` — tək dəyər olduğu üçün `$` ilə."
        },
        {
          "az": "`scalar(@list)` massivin uzunluğudur."
        },
        {
          "az": "`my` dəyişəni cari bloka bağlayır."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nmy $city = \"Baku\";\nmy @nums = (4, 8, 15);\nmy %age = (Aysel => 24, Murad => 31);\npush @nums, 16;\nsay \"$city \", scalar(@nums), \" $nums[1] $age{Murad}\";",
      "output": "Baku 4 8 31"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərtlər `if/elsif/else`, dövrlər `for`, `foreach`, `while`. Perl-də `unless` və sətir sonu şərtlər də var: `say \"ok\" if $x;`."
      },
      "points": [
        {
          "az": "Ədəd müqayisəsi: `==`, `<`, `>`; mətn müqayisəsi: `eq`, `ne`, `lt`."
        },
        {
          "az": "`foreach my $x (@list) { }` — massivi gəzmək."
        },
        {
          "az": "`next` növbəti addıma keçir, `last` dövrdən çıxır."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nforeach my $score (95, 72, 40) {\n    my $grade = $score >= 90 ? \"A\" : $score >= 60 ? \"B\" : \"F\";\n    say \"$score: $grade\";\n}\nsay \"bərabər\" if \"abc\" eq \"abc\";",
      "output": "95: A\n72: B\n40: F\nbərabər"
    },
    {
      "id": "subs",
      "title": {
        "az": "Alt proqramlar (sub)"
      },
      "simple": {
        "az": "Funksiya Perl-də `sub` adlanır. Arqumentlər xüsusi `@_` massivinə düşür; onları adətən dərhal adlı dəyişənlərə köçürürlər."
      },
      "points": [
        {
          "az": "`sub add { my ($a, $b) = @_; return $a + $b; }`."
        },
        {
          "az": "Massiv qaytarmaq olar: `return ($min, $max);`."
        },
        {
          "az": "İstinad (`\\@list`) böyük massivi surətsiz ötürür."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nsub min_max {\n    my @nums = sort { $a <=> $b } @_;\n    return ($nums[0], $nums[-1]);\n}\n\nmy ($min, $max) = min_max(7, 2, 9, 4);\nsay \"min=$min max=$max\";",
      "output": "min=2 max=9"
    },
    {
      "id": "hashes",
      "title": {
        "az": "Hash-lərlə iş"
      },
      "simple": {
        "az": "Hash açar-dəyər lüğətidir və Perl-in əsas alətlərindən biridir. Söz saymaq, qruplaşdırmaq və axtarmaq üçün idealdır."
      },
      "points": [
        {
          "az": "`keys %h`, `values %h`, `exists $h{k}`, `delete $h{k}`."
        },
        {
          "az": "Hash-in sırası təsadüfidir; sıralı çap üçün `sort keys %h`."
        },
        {
          "az": "`$h{$w}++` — sayğac üçün tipik üsul."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nmy %count;\n$count{$_}++ for split / /, \"to be or not to be\";\nfor my $word (sort keys %count) {\n    say \"$word=$count{$word}\";\n}",
      "output": "be=2\nnot=1\nor=1\nto=2"
    },
    {
      "id": "regex",
      "title": {
        "az": "Müntəzəm ifadələr (regex)"
      },
      "simple": {
        "az": "Regex mətndə axtarış şablonudur: \"rəqəmlərdən sonra @ işarəsi\" kimi. Perl regex-i dilin özünə daxil edib və bu sahədə ən güclü dillərdən biridir — bir çox dil öz regex-ini Perl-dən götürüb."
      },
      "points": [
        {
          "az": "`=~ /naxış/` uyğunluğu yoxlayır; mötərizələr hissələri tutur (`$1`, `$2`)."
        },
        {
          "az": "`s/köhnə/yeni/g` əvəz edir (`g` — hamısını)."
        },
        {
          "az": "`\\d` rəqəm, `\\w` hərf/rəqəm, `+` bir və ya çox, `^`/`$` sətrin əvvəli/sonu."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nmy $text = \"Sifariş #1042, məbləğ 37.50 AZN\";\nif ($text =~ /#(\\d+).*?(\\d+\\.\\d+)/) {\n    say \"nömrə=$1 məbləğ=$2\";\n}\n(my $clean = \"  çox   boşluq  \") =~ s/\\s+/ /g;\nsay \"[$clean]\";",
      "output": "nömrə=1042 məbləğ=37.50\n[ çox boşluq ]"
    },
    {
      "id": "files",
      "title": {
        "az": "Fayllar"
      },
      "simple": {
        "az": "Perl fayl emalı üçün yaradılıb: faylı açır, sətir-sətir oxuyur, lazımi hissəni çıxarır. `open` ilə açılan fayl `close` ilə bağlanır; açılmasa, `die` proqramı izahla dayandırır."
      },
      "points": [
        {
          "az": "`open(my $fh, '<', $path) or die \"...: $!\";` — oxumaq üçün açmaq (`>` yazmaq, `>>` əlavə)."
        },
        {
          "az": "`while (my $line = <$fh>) { chomp $line; }` — sətir-sətir oxumaq."
        },
        {
          "az": "`$!` sistem xətasının mesajıdır."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nopen(my $out, '>', 'qeyd.txt') or die \"açılmadı: $!\";\nprint $out \"alma 12\\narmud 0\\n\";\nclose $out;\n\nopen(my $in, '<', 'qeyd.txt') or die \"açılmadı: $!\";\nwhile (my $line = <$in>) {\n    chomp $line;\n    my ($name, $n) = split / /, $line;\n    say \"$name: \", ($n > 0 ? \"var\" : \"bitib\");\n}\nclose $in;",
      "output": "alma: var\narmud: bitib"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar: die və eval"
      },
      "simple": {
        "az": "Perl-də xəta `die` ilə atılır və `eval { }` bloku ilə tutulur; xəta mesajı `$@` dəyişəninə düşür. Böyük layihələrdə `Try::Tiny` kimi modullar daha səliqəli yazılış verir."
      },
      "points": [
        {
          "az": "`die \"mesaj\\n\"` — xətanı atmaq (sonda `\\n` olmasa, sətir nömrəsi əlavə olunur)."
        },
        {
          "az": "`eval { ...; 1 } or do { ... $@ ... };` — etibarlı tutma şablonu."
        },
        {
          "az": "`warn` proqramı dayandırmadan xəbərdarlıq çap edir."
        }
      ],
      "code": "use strict;\nuse warnings;\nuse feature 'say';\n\nsub divide {\n    my ($a, $b) = @_;\n    die \"sıfıra bölmək olmaz\\n\" if $b == 0;\n    return $a / $b;\n}\n\nfor my $b (4, 0) {\n    my $r = eval { divide(10, $b) };\n    if (defined $r) { say \"nəticə: $r\" }\n    else            { print \"Xəta: $@\" }\n}",
      "output": "nəticə: 2.5\nXəta: sıfıra bölmək olmaz"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
