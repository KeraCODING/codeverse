import type { Handbook } from "../types";

// Written from the language's official documentation; az text (other locales not translated yet).
const handbook: Handbook = {
  "language": "assembly",
  "codeLang": "asm",
  "intro": {
    "az": "Assembly prosessorun öz dilinə ən yaxın proqramlaşdırma dilidir: hər sətir bir maşın əmrinə uyğun gəlir. Onu öyrənmək kompüterin həqiqətən necə işlədiyini — registrləri, yaddaşı, steki — başa düşməyə kömək edir. Bu dərslik x86-64 Linux üçün NASM sintaksisini izah edir: `nasm -f elf64 fayl.asm && ld fayl.o -o fayl && ./fayl`."
  },
  "chapters": [
    {
      "id": "intro",
      "title": {
        "az": "İlk proqram"
      },
      "simple": {
        "az": "Assembly proqramında `printf` kimi hazır funksiyalar yoxdur — ekrana yazmaq üçün birbaşa əməliyyat sisteminə müraciət edirik (system call). `rax` registrinə əmrin nömrəsini, digər registrlərə arqumentləri qoyub `syscall` çağırırıq. Linux-da 1 nömrəsi `write`, 60 isə `exit` deməkdir."
      },
      "points": [
        {
          "az": "`section .data` — məlumatlar, `section .text` — kod."
        },
        {
          "az": "`_start` — proqramın giriş nöqtəsi (`global _start` ilə elan olunur)."
        },
        {
          "az": "`db` bayt-bayt məlumat yazır; `10` yeni sətir simvoludur."
        },
        {
          "az": "Şərh `;` ilə yazılır."
        }
      ],
      "code": "section .data\nmsg db \"Salam, Assembly!\", 10\nlen equ $ - msg\n\nsection .text\nglobal _start\n_start:\n    mov rax, 1          ; write\n    mov rdi, 1          ; stdout\n    mov rsi, msg        ; mətnin ünvanı\n    mov rdx, len        ; uzunluq\n    syscall\n    mov rax, 60         ; exit\n    xor rdi, rdi        ; kod 0\n    syscall",
      "output": "Salam, Assembly!"
    },
    {
      "id": "registers",
      "title": {
        "az": "Registrlər"
      },
      "simple": {
        "az": "Registrlər prosessorun içindəki çox sürətli, kiçik \"qutulardır\". x86-64-də 16 ümumi təyinatlı 64-bitlik registr var. Hesablamalar əsasən registrlərdə aparılır, çünki yaddaşa müraciət daha yavaşdır."
      },
      "points": [
        {
          "az": "`rax, rbx, rcx, rdx, rsi, rdi, rbp, rsp, r8–r15` — 64 bit."
        },
        {
          "az": "Kiçik hissələr: `eax` (32 bit), `ax` (16), `al` (8) — eyni registrin aşağı hissəsi."
        },
        {
          "az": "`rsp` stekin zirvəsini, `rip` növbəti əmrin ünvanını göstərir."
        },
        {
          "az": "Linux syscall arqumentləri: `rdi, rsi, rdx, r10, r8, r9`."
        }
      ],
      "code": "section .bss\nbuf resb 2\n\nsection .text\nglobal _start\n_start:\n    mov al, 3\n    mov bl, 4\n    add al, bl          ; al = 7\n    add al, '0'         ; rəqəmi simvola çevir: '7'\n    mov [buf], al\n    mov byte [buf + 1], 10\n    mov rax, 1\n    mov rdi, 1\n    mov rsi, buf\n    mov rdx, 2\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
      "output": "7"
    },
    {
      "id": "arithmetic",
      "title": {
        "az": "Hesab əmrləri"
      },
      "simple": {
        "az": "Əsas hesab əmrləri iki operand götürür və nəticəni birincidə saxlayır: `add rax, rbx` → `rax = rax + rbx`. Vurma və bölmə xüsusi registrlərlə işləyir: `mul` nəticəni `rdx:rax` cütündə saxlayır, `div` isə qisməti `rax`-a, qalığı `rdx`-ə yazır."
      },
      "points": [
        {
          "az": "`mov` köçürür, `add`/`sub` toplayır/çıxır, `inc`/`dec` 1 artırır/azaldır."
        },
        {
          "az": "`imul rax, rbx` — işarəli vurma (sadə forma)."
        },
        {
          "az": "`div rbx` — `rdx:rax`-ı `rbx`-ə bölür; əvvəlcə `rdx`-i sıfırlayın."
        },
        {
          "az": "`xor rax, rax` registri sıfırlamağın ən sürətli yoludur."
        }
      ],
      "code": "section .bss\nbuf resb 3\n\nsection .text\nglobal _start\n_start:\n    mov rax, 47\n    xor rdx, rdx\n    mov rbx, 10\n    div rbx             ; rax = 4 (qismət), rdx = 7 (qalıq)\n    add al, '0'\n    add dl, '0'\n    mov [buf], al\n    mov [buf + 1], dl\n    mov byte [buf + 2], 10\n    mov rax, 1\n    mov rdi, 1\n    mov rsi, buf\n    mov rdx, 3\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
      "output": "47"
    },
    {
      "id": "jumps",
      "title": {
        "az": "Müqayisə və keçidlər"
      },
      "simple": {
        "az": "Assembly-də `if` və dövr yoxdur — onlar müqayisə (`cmp`) və şərti keçidlərlə (`je`, `jl`, `jg`...) qurulur. `cmp` bayraqları (flags) təyin edir, keçid əmri isə bayrağa baxıb müəyyən etiketə (label) atlayır."
      },
      "points": [
        {
          "az": "`cmp rax, 5` — `rax - 5` hesablanır, nəticə yox, yalnız bayraqlar saxlanır."
        },
        {
          "az": "`je` bərabərdirsə, `jne` deyilsə, `jl`/`jg` kiçik/böyükdürsə keçir."
        },
        {
          "az": "`jmp` şərtsiz keçiddir."
        },
        {
          "az": "Etiket: `loop_start:` — keçidin hədəfi."
        }
      ],
      "code": "section .data\nstar db \"*\"\nnl   db 10\n\nsection .text\nglobal _start\n_start:\n    mov r12, 5          ; sayğac\nprint_star:\n    mov rax, 1\n    mov rdi, 1\n    mov rsi, star\n    mov rdx, 1\n    syscall\n    dec r12\n    cmp r12, 0\n    jg print_star       ; r12 > 0 isə təkrarla\n    mov rax, 1\n    mov rdi, 1\n    mov rsi, nl\n    mov rdx, 1\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
      "output": "*****"
    },
    {
      "id": "memory",
      "title": {
        "az": "Yaddaş və ünvanlama"
      },
      "simple": {
        "az": "Kvadrat mötərizə `[ ]` \"bu ünvandakı dəyər\" deməkdir — C-dəki göstərici (pointer) kimi. Massivin elementinə baza ünvan + indeks × ölçü ilə müraciət olunur. Ölçü açıq yazılmalıdır: `byte`, `word` (2), `dword` (4), `qword` (8)."
      },
      "points": [
        {
          "az": "`mov rax, [num]` — ünvandakı dəyəri oxuyur; `mov rax, num` — ünvanın özünü."
        },
        {
          "az": "`[arr + rcx*8]` — 8 baytlıq elementlərdən ibarət massivin `rcx`-ci elementi."
        },
        {
          "az": "`lea rsi, [arr + 8]` — ünvanı hesablayır, yaddaşa müraciət etmir."
        },
        {
          "az": "`.bss` bölməsi başlanğıc dəyəri olmayan yer ayırır (`resb`, `resq`)."
        }
      ],
      "code": "section .data\nnums dq 2, 3, 4         ; 3 ədəd, hər biri 8 bayt\n\nsection .bss\nbuf resb 2\n\nsection .text\nglobal _start\n_start:\n    xor rax, rax\n    xor rcx, rcx\nsum_loop:\n    add rax, [nums + rcx*8]\n    inc rcx\n    cmp rcx, 3\n    jl sum_loop         ; rax = 9\n    add al, '0'\n    mov [buf], al\n    mov byte [buf + 1], 10\n    mov rax, 1\n    mov rdi, 1\n    mov rsi, buf\n    mov rdx, 2\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
      "output": "9"
    },
    {
      "id": "stack",
      "title": {
        "az": "Stek"
      },
      "simple": {
        "az": "Stek \"son girən ilk çıxır\" prinsipi ilə işləyən yaddaş sahəsidir — boşqab qalağı kimi. `push` zirvəyə qoyur, `pop` götürür. Funksiya çağırışları, qayıdış ünvanları və müvəqqəti dəyərlər stekdə saxlanır. x86-64-də stek aşağıya doğru böyüyür."
      },
      "points": [
        {
          "az": "`push rax` — `rsp` 8 azalır, dəyər yazılır."
        },
        {
          "az": "`pop rbx` — dəyər oxunur, `rsp` 8 artır."
        },
        {
          "az": "Hər `push` üçün bir `pop` olmalıdır, yoxsa stek pozulur."
        },
        {
          "az": "Stek ilə dəyərləri tərs sıraya çevirmək asandır."
        }
      ],
      "code": "section .data\nword_ db \"ABC\"\n\nsection .bss\nbuf resb 4\n\nsection .text\nglobal _start\n_start:\n    xor rcx, rcx\npush_loop:                ; hərfləri stekə qoy\n    movzx rax, byte [word_ + rcx]\n    push rax\n    inc rcx\n    cmp rcx, 3\n    jl push_loop\n    xor rcx, rcx\npop_loop:                 ; tərs sırada götür\n    pop rax\n    mov [buf + rcx], al\n    inc rcx\n    cmp rcx, 3\n    jl pop_loop\n    mov byte [buf + 3], 10\n    mov rax, 1\n    mov rdi, 1\n    mov rsi, buf\n    mov rdx, 4\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
      "output": "CBA"
    },
    {
      "id": "procedures",
      "title": {
        "az": "Prosedurlar: call və ret"
      },
      "simple": {
        "az": "`call` qayıdış ünvanını stekə qoyub prosedura keçir, `ret` isə həmin ünvanı stekdən götürüb geri qayıdır. Arqumentlər adətən registrlərdə ötürülür (System V ABI: `rdi`, `rsi`, `rdx`...), nəticə `rax`-da qaytarılır."
      },
      "points": [
        {
          "az": "`call print` — prosedurun çağırılması."
        },
        {
          "az": "`ret` — çağırıldığı yerə qayıtmaq."
        },
        {
          "az": "Prosedurun dəyişdirdiyi \"qorunan\" registrləri (`rbx`, `rbp`, `r12–r15`) əvvəlcə `push`, sonda `pop` edin."
        }
      ],
      "code": "section .data\na db \"Bir\", 10\nb db \"Iki\", 10\n\nsection .text\nglobal _start\n\nprint4:                   ; rsi = mətnin ünvanı (4 bayt)\n    mov rax, 1\n    mov rdi, 1\n    mov rdx, 4\n    syscall\n    ret\n\n_start:\n    mov rsi, a\n    call print4\n    mov rsi, b\n    call print4\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
      "output": "Bir\nIki"
    },
    {
      "id": "c-interop",
      "title": {
        "az": "C ilə birlikdə"
      },
      "simple": {
        "az": "Real həyatda assembly nadir hallarda tək istifadə olunur: adətən C proqramının ən kritik hissəsi assembly-də yazılır və ya kompilyatorun yaratdığı kod oxunur. `gcc -S fayl.c` C kodunun assembly versiyasını göstərir — optimallaşdırmanı başa düşmək üçün əla vasitədir."
      },
      "points": [
        {
          "az": "C-dən çağırılan funksiya `global` ilə elan olunur və ABI qaydalarına əməl edir."
        },
        {
          "az": "Birinci arqument `rdi`, ikinci `rsi`-də gəlir, nəticə `rax`-a yazılır."
        },
        {
          "az": "Birləşdirmə: `nasm -f elf64 add.asm && gcc main.c add.o -o prog`."
        },
        {
          "az": "Godbolt Compiler Explorer (godbolt.org) C/C++ kodunun assembly-sini canlı göstərir."
        }
      ],
      "code": "; add.asm — C-dən çağırmaq üçün\n; C tərəfində: long add3(long a, long b, long c);\nsection .text\nglobal add3\nadd3:\n    mov rax, rdi        ; a\n    add rax, rsi        ; + b\n    add rax, rdx        ; + c\n    ret                 ; nəticə rax-da"
    }
  ],
  "reviewedAt": "2026-11-29"
};

export default handbook;
