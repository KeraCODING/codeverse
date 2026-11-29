import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "cobol",
  "codeLang": "cobol",
  "intro": {
    "az": "COBOL (COmmon Business-Oriented Language) 1959-cu ildə biznes üçün yaradılıb və bu gün də bankların, sığorta şirkətlərinin və dövlət sistemlərinin meynfreymlərində milyardlarla əməliyyatı idarə edir. Sintaksisi ingilis cümlələrinə bənzəyir. Bu dərslik müasir \"free format\" COBOL ilə əsasları izah edir. GnuCOBOL ilə: `cobc -x -free fayl.cob && ./fayl`."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram və bölmələr"
      },
      "simple": {
        "az": "COBOL proqramı dörd bölmədən (DIVISION) ibarətdir: IDENTIFICATION (proqramın adı), ENVIRONMENT (mühit, fayllar), DATA (dəyişənlər) və PROCEDURE (əmrlər). Rəsmi sənəd kimidir: hər şeyin öz yeri var. Hər cümlə nöqtə ilə bitir."
      },
      "points": [
        {
          "az": "`DISPLAY` ekrana çap edir."
        },
        {
          "az": "`STOP RUN.` proqramı bitirir."
        },
        {
          "az": "Açar sözlər böyük hərflə yazılması ənənədir, amma kiçik hərf də işləyir."
        },
        {
          "az": "Şərh `*>` ilə yazılır."
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. HELLO.\nPROCEDURE DIVISION.\n    DISPLAY \"Salam, COBOL!\".\n    DISPLAY \"Biznes dili 1959-dan\".\n    STOP RUN.",
      "output": "Salam, COBOL!\nBiznes dili 1959-dan"
    },
    {
      "id": "data",
      "title": {
        "az": "Dəyişənlər və PICTURE"
      },
      "simple": {
        "az": "Dəyişənlər DATA DIVISION-ın WORKING-STORAGE bölməsində elan olunur. Hər dəyişənin \"şəkli\" (PIC) var: neçə rəqəm və ya simvol saxladığını dəqiq göstərir. `9` rəqəm, `X` simvol, `V` gizli onluq nöqtə deməkdir. Pul hesablamaları üçün bu dəqiqlik çox vacibdir."
      },
      "points": [
        {
          "az": "`01 WS-AGE PIC 99 VALUE 24.` — iki rəqəmli ədəd."
        },
        {
          "az": "`PIC X(10)` — 10 simvollu mətn; `PIC 9(5)V99` — 5 tam + 2 onluq rəqəm."
        },
        {
          "az": "Göstəriş üçün format: `PIC Z(4)9.99` — öndəki sıfırları boşluqla əvəz edir."
        },
        {
          "az": "`MOVE` dəyəri dəyişənə köçürür."
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. VARS.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-NAME    PIC X(10) VALUE \"Aysel\".\n01 WS-AGE     PIC 99    VALUE 24.\n01 WS-PRICE   PIC 9(4)V99 VALUE 12.50.\n01 WS-OUT     PIC Z(3)9.99.\nPROCEDURE DIVISION.\n    MOVE WS-PRICE TO WS-OUT.\n    DISPLAY \"Ad: \" WS-NAME \"Yas: \" WS-AGE.\n    DISPLAY \"Qiymet:\" WS-OUT.\n    STOP RUN.",
      "output": "Ad: Aysel     Yas: 24\nQiymet:  12.50"
    },
    {
      "id": "arithmetic",
      "title": {
        "az": "Hesablama"
      },
      "simple": {
        "az": "COBOL-da hesablama ya ingilis sözləri ilə (`ADD`, `SUBTRACT`, `MULTIPLY`, `DIVIDE`), ya da `COMPUTE` ilə riyazi ifadə şəklində yazılır. Onluq hesablama dəqiqdir — float yuvarlaqlaşdırma xətası olmur, ona görə banklar COBOL-a etibar edir."
      },
      "points": [
        {
          "az": "`ADD 10 TO WS-TOTAL.`, `MULTIPLY WS-QTY BY WS-PRICE GIVING WS-SUM.`"
        },
        {
          "az": "`COMPUTE WS-TOTAL = WS-PRICE * WS-QTY * 1.18.`"
        },
        {
          "az": "`ROUNDED` nəticəni yuvarlaqlaşdırır."
        },
        {
          "az": "`ON SIZE ERROR` nəticə sahəyə sığmayanda işləyir."
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. CALC.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-PRICE  PIC 9(4)V99 VALUE 12.50.\n01 WS-QTY    PIC 99      VALUE 3.\n01 WS-TOTAL  PIC 9(5)V99.\n01 WS-OUT    PIC Z(4)9.99.\nPROCEDURE DIVISION.\n    COMPUTE WS-TOTAL ROUNDED = WS-PRICE * WS-QTY * 1.18.\n    MOVE WS-TOTAL TO WS-OUT.\n    DISPLAY \"EDV ile cem:\" WS-OUT.\n    ADD 10 TO WS-TOTAL.\n    MOVE WS-TOTAL TO WS-OUT.\n    DISPLAY \"Catdirilma ile:\" WS-OUT.\n    STOP RUN.",
      "output": "EDV ile cem:   44.25\nCatdirilma ile:   54.25"
    },
    {
      "id": "conditions",
      "title": {
        "az": "Şərtlər: IF və EVALUATE"
      },
      "simple": {
        "az": "`IF ... ELSE ... END-IF` adi şərtdir. `EVALUATE` isə başqa dillərdəki `switch`-in güclü variantıdır — biznes qaydalarını cədvəl kimi yazmağa imkan verir. Şərt adları (88 səviyyəsi) kodu oxunaqlı edir."
      },
      "points": [
        {
          "az": "`IF WS-AGE >= 18 DISPLAY \"Yetkin\" END-IF.`"
        },
        {
          "az": "`EVALUATE TRUE WHEN WS-SCORE >= 90 ... WHEN OTHER ... END-EVALUATE.`"
        },
        {
          "az": "`88 IS-VIP VALUE \"V\".` — sonra `IF IS-VIP` yazmaq olar."
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. GRADES.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-SCORE  PIC 999 VALUE 72.\n01 WS-TYPE   PIC X   VALUE \"V\".\n   88 IS-VIP VALUE \"V\".\nPROCEDURE DIVISION.\n    EVALUATE TRUE\n        WHEN WS-SCORE >= 90 DISPLAY \"Qiymet: A\"\n        WHEN WS-SCORE >= 60 DISPLAY \"Qiymet: B\"\n        WHEN OTHER          DISPLAY \"Qiymet: F\"\n    END-EVALUATE.\n    IF IS-VIP\n        DISPLAY \"VIP musteri\"\n    END-IF.\n    STOP RUN.",
      "output": "Qiymet: B\nVIP musteri"
    },
    {
      "id": "loops",
      "title": {
        "az": "Dövrlər: PERFORM"
      },
      "simple": {
        "az": "COBOL-da dövr `PERFORM` ilə yazılır: `PERFORM VARYING` sayğaclı dövrdür, `PERFORM UNTIL` şərt ödənənə qədər təkrarlayır. `PERFORM paraqraf-adı` isə ayrıca adlandırılmış bloku çağırır — funksiya kimi."
      },
      "points": [
        {
          "az": "`PERFORM VARYING I FROM 1 BY 1 UNTIL I > 5 ... END-PERFORM.`"
        },
        {
          "az": "`PERFORM 5 TIMES ... END-PERFORM.`"
        },
        {
          "az": "Paraqraf: `CALC-TOTAL.` adı ilə başlayan blok, `PERFORM CALC-TOTAL` ilə çağırılır."
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. LOOPS.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 I         PIC 9.\n01 WS-TOTAL  PIC 99 VALUE 0.\nPROCEDURE DIVISION.\nMAIN-PARA.\n    PERFORM VARYING I FROM 1 BY 1 UNTIL I > 5\n        ADD I TO WS-TOTAL\n    END-PERFORM.\n    PERFORM SHOW-TOTAL.\n    STOP RUN.\nSHOW-TOTAL.\n    DISPLAY \"Cem: \" WS-TOTAL.",
      "output": "Cem: 15"
    },
    {
      "id": "tables",
      "title": {
        "az": "Cədvəllər (OCCURS)"
      },
      "simple": {
        "az": "COBOL-da massiv \"cədvəl\" adlanır və `OCCURS` ilə elan olunur. İndekslər 1-dən başlayır. Qruplu dəyişənlər (01 altında 05) bir qeydin (record) sahələrini təsvir edir."
      },
      "points": [
        {
          "az": "`05 WS-MONTH PIC 9(4) OCCURS 3 TIMES.` — 3 elementli cədvəl."
        },
        {
          "az": "Müraciət: `WS-MONTH(2)`."
        },
        {
          "az": "Qrup: `01 CUSTOMER. 05 C-NAME PIC X(10). 05 C-BAL PIC 9(5).`"
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. TABLES.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-SALES.\n   05 WS-MONTH PIC 9(4) OCCURS 3 TIMES.\n01 I         PIC 9.\n01 WS-SUM    PIC 9(5) VALUE 0.\n01 WS-OUT    PIC Z(4)9.\nPROCEDURE DIVISION.\n    MOVE 120 TO WS-MONTH(1).\n    MOVE 95  TO WS-MONTH(2).\n    MOVE 140 TO WS-MONTH(3).\n    PERFORM VARYING I FROM 1 BY 1 UNTIL I > 3\n        ADD WS-MONTH(I) TO WS-SUM\n    END-PERFORM.\n    MOVE WS-SUM TO WS-OUT.\n    DISPLAY \"Rubluk satis:\" WS-OUT.\n    STOP RUN.",
      "output": "Rubluk satis:  355"
    },
    {
      "id": "strings",
      "title": {
        "az": "Mətnlərlə iş"
      },
      "simple": {
        "az": "COBOL-da mətnlər sabit uzunluqludur və boşluqla doldurulur. Birləşdirmək üçün `STRING`, bölmək üçün `UNSTRING`, saymaq və əvəz etmək üçün `INSPECT` istifadə olunur. `FUNCTION` ilə daxili funksiyalar çağırılır."
      },
      "points": [
        {
          "az": "`STRING A DELIMITED BY SPACE \" \" B DELIMITED BY SIZE INTO C.`"
        },
        {
          "az": "`FUNCTION UPPER-CASE(WS-NAME)`, `FUNCTION TRIM(WS-NAME)`."
        },
        {
          "az": "`INSPECT WS-TEXT TALLYING WS-N FOR ALL \"a\".`"
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. STRS.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-FIRST  PIC X(10) VALUE \"Aysel\".\n01 WS-LAST   PIC X(10) VALUE \"Mammadova\".\n01 WS-FULL   PIC X(25).\n01 WS-N      PIC 99 VALUE 0.\nPROCEDURE DIVISION.\n    STRING WS-FIRST DELIMITED BY SPACE\n           \" \" DELIMITED BY SIZE\n           WS-LAST DELIMITED BY SPACE\n           INTO WS-FULL.\n    DISPLAY FUNCTION TRIM(WS-FULL).\n    DISPLAY FUNCTION UPPER-CASE(WS-FIRST).\n    INSPECT WS-LAST TALLYING WS-N FOR ALL \"a\".\n    DISPLAY \"a sayi: \" WS-N.\n    STOP RUN.",
      "output": "Aysel Mammadova\nAYSEL     \na sayi: 03"
    },
    {
      "id": "files",
      "title": {
        "az": "Fayllar və qeydlər"
      },
      "simple": {
        "az": "COBOL-ın əsas işi böyük fayllardakı qeydləri (record) emal etməkdir: hər sətir müştəri, hesab və ya əməliyyatdır. Fayl ENVIRONMENT DIVISION-da təsvir olunur, `OPEN`, `READ`, `WRITE`, `CLOSE` ilə işlənir. Bu nümunə faylı yazıb sonra oxuyur."
      },
      "points": [
        {
          "az": "`SELECT CUST-FILE ASSIGN TO \"cust.dat\" ORGANIZATION IS LINE SEQUENTIAL.`"
        },
        {
          "az": "`FD CUST-FILE.` altında qeydin quruluşu təsvir olunur."
        },
        {
          "az": "`READ ... AT END SET EOF TO TRUE END-READ` — faylın sonunu tutmaq."
        },
        {
          "az": "Real sistemlərdə indeksli (VSAM) fayllar və DB2 verilənlər bazası da istifadə olunur."
        }
      ],
      "code": "IDENTIFICATION DIVISION.\nPROGRAM-ID. FILES.\nENVIRONMENT DIVISION.\nINPUT-OUTPUT SECTION.\nFILE-CONTROL.\n    SELECT CUST-FILE ASSIGN TO \"cust.dat\"\n        ORGANIZATION IS LINE SEQUENTIAL.\nDATA DIVISION.\nFILE SECTION.\nFD CUST-FILE.\n01 CUST-REC.\n   05 C-NAME PIC X(6).\n   05 C-BAL  PIC 9(4).\nWORKING-STORAGE SECTION.\n01 WS-EOF PIC X VALUE \"N\".\n   88 EOF VALUE \"Y\".\nPROCEDURE DIVISION.\n    OPEN OUTPUT CUST-FILE.\n    MOVE \"Aysel \" TO C-NAME. MOVE 150 TO C-BAL. WRITE CUST-REC.\n    MOVE \"Murad \" TO C-NAME. MOVE 20  TO C-BAL. WRITE CUST-REC.\n    CLOSE CUST-FILE.\n    OPEN INPUT CUST-FILE.\n    PERFORM UNTIL EOF\n        READ CUST-FILE\n            AT END SET EOF TO TRUE\n            NOT AT END\n                IF C-BAL < 100\n                    DISPLAY C-NAME \"- az balans\"\n                ELSE\n                    DISPLAY C-NAME \"- ok\"\n                END-IF\n        END-READ\n    END-PERFORM.\n    CLOSE CUST-FILE.\n    STOP RUN.",
      "output": "Aysel - ok\nMurad - az balans"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
