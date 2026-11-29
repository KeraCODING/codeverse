import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "visualbasic",
  "codeLang": "vb",
  "intro": {
    "az": "Visual Basic .NET Microsoft-un .NET platformasında işləyən, oxunaqlı, ingilis sözlərinə əsaslanan dildir. Windows Forms tətbiqləri, ofis avtomatlaşdırması (VBA ilə qohumdur) və köhnə biznes sistemləri onunla yazılır. Bu dərslik əsaslardan siniflərə, kolleksiyalara, LINQ-ə və xətalara qədər izah edir. Kodu Visual Studio-da və ya `dotnet new console -lang VB` ilə yaradılan layihədə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "VB.NET proqramı modulun içindəki `Sub Main()`-dən başlayır. Bloklar `End` sözü ilə bağlanır (`End Sub`, `End If`), nöqtəli vergül yoxdur, böyük-kiçik hərf fərqi yoxdur."
      },
      "points": [
        {
          "az": "`Console.WriteLine` çap edir."
        },
        {
          "az": "Mətn birləşdirmə `&` ilə; interpolyasiya: `$\"Salam, {name}\"`."
        },
        {
          "az": "Şərh `'` (təkqat dırnaq) ilə yazılır."
        }
      ],
      "code": "Module Program\n    Sub Main()\n        Dim name As String = \"Aysel\"\n        Console.WriteLine(\"Salam, Visual Basic!\")\n        Console.WriteLine($\"Xoş gəldin, {name}!\")\n        Console.WriteLine(\"2 + 3 = \" & (2 + 3))\n    End Sub\nEnd Module",
      "output": "Salam, Visual Basic!\nXoş gəldin, Aysel!\n2 + 3 = 5"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Dəyişən `Dim ad As Tip` ilə elan olunur. Faylın əvvəlində `Option Strict On` yazmaq tövsiyə olunur: gizli tip çevirmələrini qadağan edir və səhvləri erkən tutur. Sabit `Const` ilə elan olunur."
      },
      "points": [
        {
          "az": "Tiplər: `Integer`, `Long`, `Double`, `Decimal` (pul üçün), `Boolean`, `String`, `Date`."
        },
        {
          "az": "`Dim count = 0` — tip avtomatik çıxarılır (`Option Infer On`)."
        },
        {
          "az": "Çevirmə: `CInt(\"42\")`, `CDbl(x)`, `Integer.TryParse(s, n)`."
        },
        {
          "az": "Bərabərlik və mənimsətmə eyni işarədir: `=`; bərabər deyil: `<>`."
        }
      ],
      "code": "Option Strict On\nModule Program\n    Sub Main()\n        Const City As String = \"Baku\"\n        Dim age As Integer = 24\n        age += 1\n        Dim price As Decimal = 12.5D\n        Console.WriteLine($\"{City} {age} {price * 3}\")\n        Dim n As Integer\n        Console.WriteLine(Integer.TryParse(\"abc\", n))\n    End Sub\nEnd Module",
      "output": "Baku 25 37.5\nFalse",
      "tip": {
        "az": "Kəsr ədədlər kompüterin regional ayarlarına görə çap olunur: Azərbaycan və ya Türkiyə ayarında `37,5` görünə bilər. Hər yerdə eyni format üçün `price.ToString(CultureInfo.InvariantCulture)` istifadə edin."
      }
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `If ... Then ... ElseIf ... Else ... End If`. `Select Case` çoxlu seçim üçündür və diapazonları dəstəkləyir. Dövrlər: `For ... Next`, `For Each ... Next`, `Do While ... Loop`."
      },
      "points": [
        {
          "az": "Məntiqi operatorlar: `AndAlso`, `OrElse` (qısa dövrəli), `Not`."
        },
        {
          "az": "`Case Is >= 90` və `Case 60 To 89` — diapazonlar."
        },
        {
          "az": "`For i = 1 To 10 Step 2` — addımlı dövr."
        },
        {
          "az": "`Exit For` dövrdən çıxır, `Continue For` növbəti addıma keçir."
        }
      ],
      "code": "Module Program\n    Sub Main()\n        For Each score In {95, 72, 40}\n            Dim grade As String\n            Select Case score\n                Case Is >= 90 : grade = \"A\"\n                Case 60 To 89 : grade = \"B\"\n                Case Else : grade = \"F\"\n            End Select\n            Console.WriteLine($\"{score}: {grade}\")\n        Next\n        Dim total = 0\n        For i = 1 To 5\n            total += i\n        Next\n        Console.WriteLine($\"Cəm: {total}\")\n    End Sub\nEnd Module",
      "output": "95: A\n72: B\n40: F\nCəm: 15"
    },
    {
      "id": "procedures",
      "title": {
        "az": "Sub və Function"
      },
      "simple": {
        "az": "VB-də iki növ prosedur var: `Sub` dəyər qaytarmır, `Function` qaytarır. Parametrlər standart olaraq `ByVal` (nüsxə) ötürülür; `ByRef` orijinal dəyişəni dəyişməyə imkan verir. `Optional` parametrin standart dəyəri olur."
      },
      "points": [
        {
          "az": "`Function Add(a As Integer, b As Integer) As Integer`."
        },
        {
          "az": "`Optional name As String = \"dost\"`."
        },
        {
          "az": "Adlı arqument: `Greet(name:=\"Leyla\")`."
        },
        {
          "az": "Lambda: `Function(x) x * 2`."
        }
      ],
      "code": "Module Program\n    Function Greet(Optional name As String = \"dost\") As String\n        Return $\"Salam, {name}!\"\n    End Function\n\n    Sub Swap(ByRef a As Integer, ByRef b As Integer)\n        Dim t = a : a = b : b = t\n    End Sub\n\n    Sub Main()\n        Console.WriteLine(Greet())\n        Console.WriteLine(Greet(name:=\"Leyla\"))\n        Dim x = 1, y = 2\n        Swap(x, y)\n        Console.WriteLine($\"{x} {y}\")\n        Dim square = Function(n As Integer) n * n\n        Console.WriteLine(square(7))\n    End Sub\nEnd Module",
      "output": "Salam, dost!\nSalam, Leyla!\n2 1\n49"
    },
    {
      "id": "collections",
      "title": {
        "az": "Massivlər və kolleksiyalar"
      },
      "simple": {
        "az": "VB massivləri `Dim a(4)` ilə yaradılanda yuxarı sərhəd göstərilir — yəni 5 element (0–4) olur, bu, başqa dillərdən fərqlidir. Müasir kodda .NET kolleksiyaları istifadə olunur: `List(Of T)` və `Dictionary(Of K, V)`."
      },
      "points": [
        {
          "az": "`Dim nums() As Integer = {5, 2, 8}` — massiv literalı."
        },
        {
          "az": "`Dim list As New List(Of String)` → `list.Add(\"Baku\")`, `list.Count`."
        },
        {
          "az": "`Dim ages As New Dictionary(Of String, Integer)` → `ages(\"Aysel\") = 24`."
        },
        {
          "az": "Elementə müraciət mötərizə ilədir: `nums(0)`, kvadrat mötərizə deyil."
        }
      ],
      "code": "Imports System.Collections.Generic\n\nModule Program\n    Sub Main()\n        Dim cities As New List(Of String) From {\"Baku\", \"Ganja\"}\n        cities.Add(\"Shaki\")\n        Console.WriteLine($\"{cities.Count} şəhər: {String.Join(\", \", cities)}\")\n\n        Dim ages As New Dictionary(Of String, Integer)\n        ages(\"Aysel\") = 24\n        ages(\"Murad\") = 31\n        Console.WriteLine($\"Murad: {ages(\"Murad\")}\")\n        Console.WriteLine(ages.ContainsKey(\"Leyla\"))\n    End Sub\nEnd Module",
      "output": "3 şəhər: Baku, Ganja, Shaki\nMurad: 31\nFalse"
    },
    {
      "id": "classes",
      "title": {
        "az": "Siniflər və xassələr"
      },
      "simple": {
        "az": "Sinif `Class ... End Class` ilə yazılır. Konstruktor `Sub New` adlanır. Xassələr (`Property`) sahələrə idarə olunan girişdir. Varislik `Inherits`, interfeys `Implements` ilə göstərilir."
      },
      "points": [
        {
          "az": "`Public Property Owner As String` — avtomatik xassə."
        },
        {
          "az": "`Private _balance As Decimal` — gizli sahə."
        },
        {
          "az": "`ReadOnly Property Balance As Decimal` — yalnız oxunan xassə."
        },
        {
          "az": "`Me` cari obyektdir (C#-dakı `this`)."
        }
      ],
      "code": "Public Class Account\n    Public ReadOnly Property Owner As String\n    Private _balance As Decimal\n\n    Public Sub New(owner As String, Optional balance As Decimal = 0D)\n        Me.Owner = owner\n        _balance = balance\n    End Sub\n\n    Public Sub Deposit(amount As Decimal)\n        If amount > 0 Then _balance += amount\n    End Sub\n\n    Public ReadOnly Property Balance As Decimal\n        Get\n            Return _balance\n        End Get\n    End Property\nEnd Class\n\nModule Program\n    Sub Main()\n        Dim acc As New Account(\"Aysel\", 100D)\n        acc.Deposit(50D)\n        Console.WriteLine($\"{acc.Owner}: {acc.Balance}\")\n    End Sub\nEnd Module",
      "output": "Aysel: 150"
    },
    {
      "id": "linq",
      "title": {
        "az": "LINQ"
      },
      "simple": {
        "az": "LINQ kolleksiyalara SQL-ə bənzər sorğular yazmağa imkan verir. VB-də LINQ sintaksisi xüsusilə oxunaqlıdır: `From ... Where ... Order By ... Select`. Metod zənciri (`Where`, `Select`) də istifadə oluna bilər."
      },
      "points": [
        {
          "az": "`From n In nums Where n Mod 2 = 0 Select n * n`."
        },
        {
          "az": "`Order By x Descending`, `Group By`, `Take`, `Skip`."
        },
        {
          "az": "`.Sum()`, `.Average()`, `.Count()`, `.First()`."
        },
        {
          "az": "Nəticə tənbəldir: `.ToList()` çağırılana qədər hesablanmır."
        }
      ],
      "code": "Imports System.Linq\n\nModule Program\n    Sub Main()\n        Dim nums = {5, 2, 8, 1, 6}\n        Dim evens = From n In nums\n                    Where n Mod 2 = 0\n                    Order By n\n                    Select n * n\n        Console.WriteLine(String.Join(\" \", evens))\n        Console.WriteLine(nums.Where(Function(n) n > 2).Sum())\n        Console.WriteLine(nums.Max())\n    End Sub\nEnd Module",
      "output": "4 36 64\n19\n8"
    },
    {
      "id": "errors",
      "title": {
        "az": "Xətalar: Try/Catch"
      },
      "simple": {
        "az": "İstisnalar `Try ... Catch ... Finally ... End Try` ilə tutulur. Konkret növləri əvvəl, ümumi `Exception`-u sonda tutun. `Throw New ...` ilə öz xətanızı atırsınız. `Using` bloku faylları və bağlantıları avtomatik bağlayır."
      },
      "points": [
        {
          "az": "`Catch ex As DivideByZeroException` — konkret növ."
        },
        {
          "az": "`ex.Message` — xəta mesajı."
        },
        {
          "az": "`Throw New ArgumentException(\"...\")`."
        },
        {
          "az": "`Using reader As New StreamReader(path) ... End Using`."
        }
      ],
      "code": "Module Program\n    Function Divide(a As Integer, b As Integer) As Integer\n        If b = 0 Then Throw New ArgumentException(\"sıfıra bölmək olmaz\")\n        Return a \\ b\n    End Function\n\n    Sub Main()\n        Try\n            Console.WriteLine(Divide(10, 3))\n            Console.WriteLine(Divide(1, 0))\n        Catch ex As ArgumentException\n            Console.WriteLine(\"Xəta: \" & ex.Message)\n        Finally\n            Console.WriteLine(\"son\")\n        End Try\n    End Sub\nEnd Module",
      "output": "3\nXəta: sıfıra bölmək olmaz\nson",
      "tip": {
        "az": "VB-də `/` həmişə kəsr nəticə verir (`10 / 4 = 2.5`), `\\` isə tam bölmədir (`10 \\ 3 = 3`)."
      }
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
