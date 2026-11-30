import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "r",
  "codeLang": "r",
  "intro": {
    "az": "R statistika və məlumat təhlili üçün yaradılmış dildir: alimlər, analitiklər və data mütəxəssisləri onunla qrafiklər çəkir, modellər qurur. Bu dərslik vektorlardan data frame-lərə, funksiyalara, statistik hesablamalara və qrafiklərə qədər əsasları izah edir. Kodu RStudio-da və ya `Rscript fayl.R` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk addımlar"
      },
      "simple": {
        "az": "R-də ən kiçik vahid vektordur — hətta tək ədəd də bir elementli vektordur. Ona görə R \"hamısına birdən\" işləyir: `x * 2` vektorun bütün elementlərini ikiyə vurur, dövr yazmağa ehtiyac qalmır."
      },
      "points": [
        {
          "az": "Mənimsətmə `<-` ilə: `x <- 5` (`=` də işləyir, amma `<-` ənənəvidir)."
        },
        {
          "az": "`print()` və ya `cat()` çap edir; `cat` daha sadə formatda."
        },
        {
          "az": "Şərh `#` ilə yazılır."
        }
      ],
      "code": "name <- \"Alice\"\ncat(\"Salam, R!\\n\")\ncat(\"Xoş gəldin,\", name, \"\\n\")\nprint(1:5 * 2)",
      "output": "Salam, R!\nXoş gəldin, Alice \n[1]  2  4  6  8 10"
    },
    {
      "id": "vectors",
      "title": {
        "az": "Vektorlar"
      },
      "simple": {
        "az": "Vektor eyni tipli dəyərlər sırasıdır, `c()` ilə yaradılır. R-də indekslər 1-dən başlayır. Vektorlarla əməliyyatlar element-element aparılır."
      },
      "points": [
        {
          "az": "`c(4, 8, 15)` — vektor; `x[1]` birinci element."
        },
        {
          "az": "`length`, `sum`, `mean`, `max`, `sort`."
        },
        {
          "az": "Şərtlə süzmək: `x[x > 5]`."
        },
        {
          "az": "`seq(1, 10, by = 2)` və `rep(\"a\", 3)` ardıcıllıqlar yaradır."
        }
      ],
      "code": "scores <- c(95, 72, 40, 88)\ncat(length(scores), sum(scores), mean(scores), \"\\n\")\nprint(scores[scores >= 60])\nprint(sort(scores, decreasing = TRUE)[1:2])",
      "output": "4 295 73.75 \n[1] 95 72 88\n[1] 95 88"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "R-də `if/else` və `for` var, amma çox vaxt onların yerinə vektorlaşdırılmış funksiyalar (`ifelse`, `sapply`) istifadə olunur — daha qısa və sürətlidir."
      },
      "points": [
        {
          "az": "`if (x > 5) { ... } else { ... }`."
        },
        {
          "az": "`ifelse(şərt, bəli, xeyr)` bütün vektora birdən tətbiq olunur."
        },
        {
          "az": "`for (x in vektor) { ... }` və `while (şərt) { ... }`."
        }
      ],
      "code": "scores <- c(95, 72, 40)\ngrades <- ifelse(scores >= 90, \"A\", ifelse(scores >= 60, \"B\", \"F\"))\nfor (i in seq_along(scores)) {\n  cat(scores[i], \":\", grades[i], \"\\n\")\n}",
      "output": "95 : A \n72 : B \n40 : F "
    },
    {
      "id": "functions",
      "title": {
        "az": "Funksiyalar"
      },
      "simple": {
        "az": "Funksiya `function(...)` ilə yaradılıb dəyişənə yazılır. Son ifadə avtomatik qaytarılır. Parametrlərə standart dəyər vermək və adla çağırmaq olar."
      },
      "points": [
        {
          "az": "`square <- function(x) x^2`."
        },
        {
          "az": "Standart dəyər: `function(name = \"dost\")`."
        },
        {
          "az": "`sapply(vektor, funksiya)` funksiyanı hər elementə tətbiq edir."
        }
      ],
      "code": "greet <- function(name = \"dost\") {\n  paste0(\"Salam, \", name, \"!\")\n}\nsquare <- function(x) x^2\n\nprint(greet())\nprint(greet(name = \"Laura\"))\nprint(sapply(1:4, square))",
      "output": "[1] \"Salam, dost!\"\n[1] \"Salam, Laura!\"\n[1]  1  4  9 16"
    },
    {
      "id": "lists",
      "title": {
        "az": "Siyahılar (list)"
      },
      "simple": {
        "az": "Vektordan fərqli olaraq siyahı müxtəlif tipli elementləri saxlaya bilər: ad, yaş, qiymətlər vektoru — hamısı bir yerdə. Elementlərə ad verilir və `$` ilə müraciət olunur."
      },
      "points": [
        {
          "az": "`list(name = \"Alice\", scores = c(90, 85))`."
        },
        {
          "az": "`u$name` və ya `u[[\"name\"]]` — elementi götürmək."
        },
        {
          "az": "`names(u)` adları qaytarır; `str(u)` strukturu göstərir."
        }
      ],
      "code": "user <- list(name = \"Mason\", age = 31, scores = c(90, 85, 77))\nuser$city <- \"Ganja\"\ncat(user$name, user$city, \"\\n\")\ncat(\"Orta bal:\", mean(user$scores), \"\\n\")\nprint(names(user))",
      "output": "Mason Ganja \nOrta bal: 84 \n[1] \"name\"   \"age\"    \"scores\" \"city\"  "
    },
    {
      "id": "dataframes",
      "title": {
        "az": "Data frame — cədvəllər"
      },
      "simple": {
        "az": "Data frame Excel cədvəli kimidir: sütunlar vektorlardır, sətirlər müşahidələrdir. R-də məlumat təhlilinin mərkəzidir; CSV faylı `read.csv()` ilə birbaşa data frame-ə oxunur."
      },
      "points": [
        {
          "az": "`data.frame(name = ..., age = ...)` yaradır; `df$age` sütundur."
        },
        {
          "az": "Süzmə: `df[df$age > 20, ]` — vergüldən əvvəl sətir, sonra sütun şərti."
        },
        {
          "az": "`nrow`, `ncol`, `summary`, `head`, `order`."
        },
        {
          "az": "Qruplaşdırma: `aggregate(age ~ city, data = df, FUN = mean)`."
        }
      ],
      "code": "df <- data.frame(\n  name = c(\"Alice\", \"Mason\", \"Laura\"),\n  city = c(\"Baku\", \"Ganja\", \"Baku\"),\n  age  = c(24, 31, 19)\n)\nprint(df[df$age > 20, c(\"name\", \"age\")])\nprint(aggregate(age ~ city, data = df, FUN = mean))",
      "output": "   name age\n1 Alice  24\n2 Mason  31\n   city  age\n1  Baku 21.5\n2 Ganja 31.0"
    },
    {
      "id": "stats",
      "title": {
        "az": "Statistika"
      },
      "simple": {
        "az": "R-in əsas gücü statistikadır: orta, median, standart kənarlaşma, korrelyasiya və reqressiya bir sətirlə hesablanır."
      },
      "points": [
        {
          "az": "`mean`, `median`, `sd` (standart kənarlaşma), `quantile`."
        },
        {
          "az": "`cor(x, y)` — iki dəyişən arasındakı əlaqə (-1 ilə 1 arası)."
        },
        {
          "az": "`lm(y ~ x)` — xətti reqressiya modeli; `coef()` əmsalları verir."
        },
        {
          "az": "`round(x, 2)` nəticəni yuvarlaqlaşdırır."
        }
      ],
      "code": "hours <- c(1, 2, 3, 4, 5)\nscore <- c(52, 60, 71, 79, 88)\ncat(\"median:\", median(score), \" sd:\", round(sd(score), 2), \"\\n\")\ncat(\"cor:\", round(cor(hours, score), 3), \"\\n\")\nmodel <- lm(score ~ hours)\nprint(round(coef(model), 2))",
      "output": "median: 71  sd: 14.4 \ncor: 0.999 \n(Intercept)       hours \n       42.7         9.1 "
    },
    {
      "id": "plots",
      "title": {
        "az": "Qrafiklər"
      },
      "simple": {
        "az": "R bir əmrlə qrafik çəkir: `plot`, `hist`, `barplot`. Peşəkar qrafiklər üçün `ggplot2` paketi istifadə olunur — qrafiki qatlar şəklində qurur: məlumat + oxlar + forma."
      },
      "points": [
        {
          "az": "`plot(x, y)` — nöqtə qrafiki; `hist(x)` — histoqram; `barplot(v)` — sütunlu."
        },
        {
          "az": "Faylda saxlamaq: `png(\"qrafik.png\")` ... `dev.off()`."
        },
        {
          "az": "Paket quraşdırmaq: `install.packages(\"ggplot2\")`, istifadə: `library(ggplot2)`."
        }
      ],
      "code": "sales <- c(Yan = 120, Fev = 95, Mar = 140)\npng(tempfile(fileext = \".png\"))\nbarplot(sales, main = \"Satış\", col = \"steelblue\")\ninvisible(dev.off())\ncat(\"Ən yaxşı ay:\", names(which.max(sales)), \"\\n\")",
      "output": "Ən yaxşı ay: Mar "
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
