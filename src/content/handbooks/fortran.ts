import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "fortran",
  "codeLang": "fortran",
  "intro": {
    "az": "Fortran (FORmula TRANslation) 1957-ci ildə yaradılmış ilk yüksək səviyyəli dillərdən biridir və bu gün də elmi hesablamaların, hava proqnozunun, fizika simulyasiyalarının və superkompüterlərin əsas dilidir. Bu dərslik müasir Fortran (90 və sonrası) sintaksisi ilə əsasları izah edir. Kodu `gfortran fayl.f90 -o prog && ./prog` ilə işlədin."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Fortran proqramı `program ... end program` arasında yazılır. `implicit none` mütləq yazılmalıdır: köhnə Fortran adı i–n hərfi ilə başlayan dəyişənləri avtomatik tam ədəd sayırdı və bu, çətin tapılan səhvlərə səbəb olurdu."
      },
      "points": [
        {
          "az": "`print *, ...` — standart formatda çap edir."
        },
        {
          "az": "Fortran böyük-kiçik hərfə həssas deyil: `PRINT` və `print` eynidir."
        },
        {
          "az": "Şərh `!` ilə yazılır."
        }
      ],
      "code": "program hello\n  implicit none\n  print '(a)', 'Salam, Fortran!'\n  print '(a, i0)', 'Cavab: ', 6 * 7\nend program hello",
      "output": "Salam, Fortran!\nCavab: 42"
    },
    {
      "id": "variables",
      "title": {
        "az": "Dəyişənlər və tiplər"
      },
      "simple": {
        "az": "Bütün dəyişənlər proqramın əvvəlində elan olunur. Əsas tiplər: `integer`, `real` (kəsr), `logical` (doğru/yalan), `character` (mətn), `complex` (kompleks ədəd — elm üçün vacibdir)."
      },
      "points": [
        {
          "az": "`integer :: n = 10`, `real :: x`, `character(len=20) :: name`."
        },
        {
          "az": "İkiqat dəqiqlik: `real(8)` və ya `use iso_fortran_env` ilə `real(real64)`."
        },
        {
          "az": "Sabit: `real, parameter :: pi = 3.14159`."
        },
        {
          "az": "Qüvvət operatoru `**`: `2**10`."
        }
      ],
      "code": "program vars\n  implicit none\n  integer :: n = 10\n  real, parameter :: pi = 3.14159\n  character(len=5) :: city = 'Baku'\n  logical :: ok = .true.\n  print '(a, 1x, i0, 1x, f6.2)', trim(city), n, pi * 2\n  print '(l1, 1x, i0)', ok, 2**10\nend program vars",
      "output": "Baku 10   6.28\nT 1024"
    },
    {
      "id": "control",
      "title": {
        "az": "Şərtlər və dövrlər"
      },
      "simple": {
        "az": "Şərt `if (...) then ... else if ... else ... end if`. Dövr `do i = 1, n ... end do`. Müqayisə üçün həm `==`, `<`, həm də köhnə `.eq.`, `.lt.` yazılışı işləyir."
      },
      "points": [
        {
          "az": "`do i = 1, 10, 2` — üçüncü ədəd addımdır."
        },
        {
          "az": "`exit` dövrdən çıxır, `cycle` növbəti addıma keçir."
        },
        {
          "az": "`select case (x)` çoxlu seçim üçündür."
        },
        {
          "az": "Məntiqi operatorlar: `.and.`, `.or.`, `.not.`."
        }
      ],
      "code": "program control\n  implicit none\n  integer :: i, total\n  integer :: scores(3) = [95, 72, 40]\n  total = 0\n  do i = 1, 5\n    total = total + i\n  end do\n  print '(a, i0)', 'Cəm: ', total\n  do i = 1, 3\n    if (scores(i) >= 90) then\n      print '(i0, a)', scores(i), ': A'\n    else if (scores(i) >= 60) then\n      print '(i0, a)', scores(i), ': B'\n    else\n      print '(i0, a)', scores(i), ': F'\n    end if\n  end do\nend program control",
      "output": "Cəm: 15\n95: A\n72: B\n40: F"
    },
    {
      "id": "arrays",
      "title": {
        "az": "Massivlər"
      },
      "simple": {
        "az": "Fortran massivlərlə işdə çox güclüdür: bütün massivə birdən əməliyyat aparmaq olar (`a * 2`), döngü yazmadan. İndekslər standart olaraq 1-dən başlayır. Çoxölçülü massivlər (matrislər) dilin təbii hissəsidir."
      },
      "points": [
        {
          "az": "`real :: a(5)`, `integer :: m(3, 3)` — matris."
        },
        {
          "az": "Massiv ifadələri: `a = a * 2`, `sum(a)`, `maxval(a)`, `size(a)`."
        },
        {
          "az": "Kəsik: `a(2:4)` — 2-dən 4-ə qədər elementlər."
        },
        {
          "az": "`matmul(A, B)` matris hasilidir."
        }
      ],
      "code": "program arrays\n  implicit none\n  integer :: a(5) = [4, 8, 15, 16, 23]\n  integer :: m(2, 2)\n  a = a * 2\n  print '(5(i0, 1x))', a\n  print '(a, i0, a, i0)', 'cəm=', sum(a), ' max=', maxval(a)\n  print '(3(i0, 1x))', a(2:4)\n  m = reshape([1, 2, 3, 4], [2, 2])\n  print '(4(i0, 1x))', matmul(m, m)\nend program arrays",
      "output": "8 16 30 32 46\ncəm=132 max=46\n16 30 32\n7 10 15 22"
    },
    {
      "id": "procedures",
      "title": {
        "az": "Funksiyalar və subroutinlər"
      },
      "simple": {
        "az": "Fortran-da iki cür alt proqram var: `function` dəyər qaytarır, `subroutine` isə qaytarmır (amma arqumentləri dəyişə bilər, `call` ilə çağırılır). `intent` hər arqumentin rolunu göstərir."
      },
      "points": [
        {
          "az": "`intent(in)` — yalnız oxunur, `intent(out)` — nəticə, `intent(inout)` — hər ikisi."
        },
        {
          "az": "Alt proqramları `contains` bölməsində yazmaq kompilyatora arqumentləri yoxlamağa imkan verir."
        },
        {
          "az": "Rekursiv funksiya `recursive` açar sözü ilə elan olunur."
        }
      ],
      "code": "program procs\n  implicit none\n  integer :: lo, hi\n  print '(a, f6.2)', 'Sahə: ', area(2.0)\n  call min_max([7, 2, 9, 4], lo, hi)\n  print '(a, i0, a, i0)', 'min=', lo, ' max=', hi\ncontains\n  real function area(r)\n    real, intent(in) :: r\n    area = 3.14159 * r * r\n  end function area\n\n  subroutine min_max(v, lo, hi)\n    integer, intent(in) :: v(:)\n    integer, intent(out) :: lo, hi\n    lo = minval(v)\n    hi = maxval(v)\n  end subroutine min_max\nend program procs",
      "output": "Sahə:  12.57\nmin=2 max=9"
    },
    {
      "id": "modules",
      "title": {
        "az": "Modullar"
      },
      "simple": {
        "az": "Modul əlaqəli sabitləri, tipləri və funksiyaları bir yerə toplayır — böyük elmi layihələrin əsas təşkilat vahididir. `use` ilə istənilən proqrama qoşulur."
      },
      "points": [
        {
          "az": "`module ... contains ... end module` — modulun quruluşu."
        },
        {
          "az": "`use constants` modulu qoşur; `use m, only: pi` yalnız lazım olanı."
        },
        {
          "az": "`private` / `public` görünürlüyü idarə edir."
        }
      ],
      "code": "module geometry\n  implicit none\n  real, parameter :: pi = 3.14159\ncontains\n  real function circle_area(r)\n    real, intent(in) :: r\n    circle_area = pi * r**2\n  end function circle_area\nend module geometry\n\nprogram main\n  use geometry, only: circle_area\n  implicit none\n  print '(f8.3)', circle_area(1.5)\nend program main",
      "output": "   7.069"
    },
    {
      "id": "types",
      "title": {
        "az": "Öz tiplərimiz (derived types)"
      },
      "simple": {
        "az": "`type` ilə bir neçə sahəni birləşdirən struktur yaradılır — C-dəki `struct` kimi. Sahələrə `%` işarəsi ilə müraciət olunur."
      },
      "points": [
        {
          "az": "`type :: particle; real :: x, v; end type`."
        },
        {
          "az": "`p%x = 1.0` — sahəyə müraciət."
        },
        {
          "az": "Tiplərin massivi: `type(particle) :: ps(100)`."
        }
      ],
      "code": "program particles\n  implicit none\n  type :: particle\n    real :: x, v\n  end type particle\n  type(particle) :: p\n  integer :: step\n  p = particle(0.0, 2.5)\n  do step = 1, 4\n    p%x = p%x + p%v * 0.5\n  end do\n  print '(a, f5.2)', 'mövqe: ', p%x\nend program particles",
      "output": "mövqe:  5.00"
    },
    {
      "id": "numerics",
      "title": {
        "az": "Elmi hesablama"
      },
      "simple": {
        "az": "Fortran-ın əsas işi rəqəmli hesablamalardır: diferensial tənliklər, inteqrallar, böyük matrislər. Daxili riyazi funksiyalar (`sin`, `exp`, `sqrt`) və kompleks ədədlər birbaşa dildədir; LAPACK və BLAS kimi kitabxanalar da Fortran-da yazılıb."
      },
      "points": [
        {
          "az": "`sqrt`, `exp`, `log`, `sin`, `cos`, `abs` — daxili funksiyalar."
        },
        {
          "az": "`complex :: z = (1.0, 2.0)` — kompleks ədəd."
        },
        {
          "az": "`do concurrent` müstəqil addımları paralel icra etməyə icazə verir."
        },
        {
          "az": "Format: `f8.4` — 8 simvol, 4-ü vergüldən sonra; `es12.4` — elmi yazılış."
        }
      ],
      "code": "program integrate\n  implicit none\n  integer, parameter :: n = 1000\n  integer :: i\n  real(8) :: h, x, total\n  ! sin(x)-in 0..pi aralığında inteqralı (trapesiya üsulu)\n  h = acos(-1.0d0) / n\n  total = 0.5d0 * (sin(0.0d0) + sin(n * h))\n  do i = 1, n - 1\n    x = i * h\n    total = total + sin(x)\n  end do\n  print '(a, f10.7)', 'inteqral = ', total * h\nend program integrate",
      "output": "inteqral =  1.9999984"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
