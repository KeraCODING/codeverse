import { l } from "../../content/l";
import type { L } from "../../content/types";

export const SAMPLES: { id: string; title: L; code: string }[] = [
  {
    id: "arith",
    title: l("Hesab və sabitlərin qatlanması", "Arithmetic and constant folding", "Aritmetik ve sabit katlama", "Арифметика и свёртка констант"),
    code: "// The optimiser computes 2 + 3 * 4 at compile time.\nlet x = 2 + 3 * 4;\nlet y = x * 1 + 0;\nprint(y);",
  },
  {
    id: "branch",
    title: l("if / else", "if / else", "if / else", "if / else"),
    code: "let score = 72;\nif (score >= 90) {\n  print(1);\n} else if (score >= 60) {\n  print(2);\n} else {\n  print(3);\n}",
  },
  {
    id: "loop",
    title: l("while dövrü: faktorial", "while loop: factorial", "while döngüsü: faktöriyel", "Цикл while: факториал"),
    code: "let n = 5;\nlet result = 1;\nwhile (n > 1) {\n  result = result * n;\n  n = n - 1;\n}\nprint(result);",
  },
  {
    id: "dead",
    title: l("Ölü kod", "Dead code", "Ölü kod", "Мёртвый код"),
    code: "let debug = false;\nif (debug) {\n  print(999);\n}\nlet total = 10 * 10;\nprint(total);",
  },
  {
    id: "type-error",
    title: l("Semantik xəta: tip uyğunsuzluğu", "Semantic error: type mismatch", "Anlamsal hata: tip uyuşmazlığı", "Семантическая ошибка: несовпадение типов"),
    code: "let ready = true;\nlet n = 3;\nprint(n + ready);",
  },
  {
    id: "syntax-error",
    title: l("Sintaksis xətası", "Syntax error", "Sözdizimi hatası", "Синтаксическая ошибка"),
    code: "let a = 4;\nlet b = (a + 2;\nprint(b);",
  },
];

/** The same small program in several real languages, for the multi-language lexer view. */
export const LEXER_SAMPLES: { lang: "javascript" | "python" | "c" | "java" | "go" | "rust"; code: string }[] = [
  { lang: "javascript", code: 'const total = price * 2; // JS\nif (total > 10) console.log("big");' },
  { lang: "python", code: 'total = price * 2  # Python\nif total > 10: print("big")' },
  { lang: "c", code: 'int total = price * 2; /* C */\nif (total > 10) printf("big\\n");' },
  { lang: "java", code: 'int total = price * 2; // Java\nif (total > 10) System.out.println("big");' },
  { lang: "go", code: 'total := price * 2 // Go\nif total > 10 { fmt.Println("big") }' },
  { lang: "rust", code: 'let total = price * 2; // Rust\nif total > 10 { println!("big"); }' },
];
