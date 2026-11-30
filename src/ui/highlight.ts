// Minimal read-only syntax highlighter for lesson code (Python, JavaScript/TypeScript).
// The full editor (CodeMirror 6) arrives with Code Lab in phase 4; this keeps lessons light.
import type { CodeLang } from "../content/types";

export type TokenType = "kw" | "str" | "num" | "com" | "fn" | "text";
export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS: Record<string, Set<string>> = {
  python: new Set(
    "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" "),
  ),
  javascript: new Set(
    "async await break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof undefined var void while yield of".split(" "),
  ),
};
// SQL keywords are matched case-insensitively (stored upper-case).
KEYWORDS.sql = new Set(
  "SELECT FROM WHERE AND OR NOT ORDER BY ASC DESC LIMIT OFFSET AS IS NULL IN LIKE BETWEEN DISTINCT INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE JOIN LEFT INNER ON GROUP HAVING COUNT SUM AVG MIN MAX".split(" "),
);
KEYWORDS.java = new Set(
  "abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import int interface long new null package private protected public return short static super switch this throw throws true false try var void while String".split(" "),
);
KEYWORDS.csharp = new Set(
  "abstract as bool break byte case catch char class const continue decimal default do double else enum false finally float for foreach if in int interface internal is long namespace new null object out override private protected public readonly return static string struct switch this throw true try using var virtual void while".split(" "),
);
KEYWORDS.cpp = new Set(
  "auto bool break case catch char class const continue default delete do double else enum false float for if include int long namespace new nullptr private protected public return short signed sizeof static struct switch template this throw true try typedef typename unsigned using virtual void while std".split(" "),
);
KEYWORDS.go = new Set(
  "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false int string bool".split(" "),
);
KEYWORDS.typescript = new Set([...KEYWORDS.javascript, "interface", "type", "enum", "implements", "readonly", "as", "public", "private", "protected"]);
const kw = (s: string) => new Set(s.split(" "));
Object.assign(KEYWORDS, {
  c: kw("auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while include define NULL bool true false size_t"),
  objc: kw("auto break case char const continue default do double else enum float for if int long return self super static struct switch void while id nil YES NO import interface implementation end property nonatomic strong weak readonly NSString NSLog"),
  rust: kw("as break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while async await dyn Some None Ok Err String Vec Option Result i32 i64 u32 u64 f64 usize bool str"),
  php: kw("abstract and array as break case catch class clone const continue declare default do echo else elseif empty endif extends final finally fn for foreach function global if implements include interface isset match namespace new null or print private protected public readonly require return static switch throw trait true false try use var while yield"),
  ruby: kw("alias and begin break case class def defined do else elsif end ensure false for if in module next nil not or redo rescue retry return self super then true undef unless until when while yield puts require attr_accessor attr_reader"),
  swift: kw("as break case catch class continue default defer do else enum extension false for func guard if import in init inout is let nil private protocol public return self static struct switch throw throws true try var where while Int String Double Bool print"),
  kotlin: kw("as break class continue data do else false for fun if import in interface is null object override package private public return sealed super this throw true try typealias val var when while Int String Double Boolean println listOf mapOf"),
  dart: kw("abstract as async await break case catch class const continue default do dynamic else enum extends false final finally for if import in is late new null required return static super switch this throw true try var void while with int double String bool List Map print"),
  scala: kw("abstract case catch class def do else extends false final finally for if implicit import lazy match new null object override package private protected return sealed super this throw trait true try type val var while with yield println Int String Double Boolean List Map"),
  lua: kw("and break do else elseif end false for function goto if in local nil not or repeat return then true until while print"),
  bash: kw("if then else elif fi for in do done while until case esac function return local export echo read exit set unset shift test"),
  powershell: kw("begin break catch class continue do else elseif end exit filter finally for foreach function if in param process return switch throw trap try until while Write-Host Write-Output Get-ChildItem Get-Content Set-Content Where-Object ForEach-Object Select-Object"),
  r: kw("if else repeat while function for in next break TRUE FALSE NULL Inf NaN NA return library print cat c list data.frame"),
  julia: kw("abstract begin break catch const continue do else elseif end export false finally for function global if import in let local macro module mutable quote return struct true try using while println Int Float64 String"),
  haskell: kw("case class data default deriving do else if import in infix instance let module newtype of then type where Int Integer String Bool Maybe Just Nothing IO putStrLn print show map filter foldr True False"),
  elixir: kw("after alias and case catch cond def defmodule defp do else end false fn for if import in nil not or quote raise receive require rescue true try unless use when with IO Enum"),
  perl: kw("my our local sub if elsif else unless while until for foreach last next return print say use strict warnings package"),
  html: kw("html head body div span p a img ul ol li table tr td th form input button label h1 h2 h3 title meta link script style section header footer main nav article"),
  css: kw("color background display flex grid margin padding border width height font font-size font-weight position top left right bottom transition animation gap justify-content align-items"),
  solidity: kw("pragma solidity contract function returns return public private internal external view pure payable memory storage calldata uint uint256 int address bool string bytes mapping struct event emit require revert modifier constructor if else for while msg sender value true false"),
  matlab: kw("if elseif else end for while break continue function return switch case otherwise try catch disp fprintf zeros ones true false"),
  fortran: kw("PROGRAM END IMPLICIT NONE INTEGER REAL CHARACTER LOGICAL DO IF THEN ELSE PRINT WRITE READ FUNCTION SUBROUTINE CALL RETURN CONTAINS MODULE USE ALLOCATABLE DIMENSION"),
  cobol: kw("IDENTIFICATION DIVISION PROGRAM-ID DATA WORKING-STORAGE SECTION PROCEDURE DISPLAY MOVE TO ADD SUBTRACT COMPUTE IF ELSE END-IF PERFORM UNTIL VARYING FROM BY STOP RUN PIC VALUE"),
  vb: kw("Dim As Integer String Boolean Double If Then Else ElseIf End For To Next Each In While Do Loop Sub Function Return Module Class Public Private Console WriteLine True False Nothing New"),
  asm: kw("mov add sub mul div inc dec cmp jmp je jne jg jl jge jle call ret push pop syscall section global db dd dq rax rbx rcx rdx rsi rdi rsp rbp eax ebx ecx edx"),
});
// Languages whose keywords are case-insensitive.
const NOCASE = new Set(["sql", "fortran", "cobol", "vb", "asm"]);
const COMMENTS: Partial<Record<CodeLang, string[]>> = {
  python: ["#"], ruby: ["#"], r: ["#"], julia: ["#"], elixir: ["#"], perl: ["#"], bash: ["#"], powershell: ["#"],
  sql: ["--"], haskell: ["--"], lua: ["--"], matlab: ["%"], fortran: ["!"], asm: [";"], vb: ["'"], cobol: ["*>"],
  html: ["<!--"], css: ["/*"],
};

/** Tokenises one line. Strings and comments are line-local (enough for lesson snippets). */
export function tokenizeLine(line: string, lang: CodeLang): Token[] {
  if (lang === "plain") return [{ type: "text", text: line }];
  const words = KEYWORDS[lang] ?? new Set<string>();
  const comments = COMMENTS[lang] ?? ["//"];
  const isKw = (w: string) => (NOCASE.has(lang) ? words.has(w.toUpperCase()) || words.has(w.toLowerCase()) || words.has(w) : words.has(w));
  const out: Token[] = [];
  let i = 0;
  const push = (type: TokenType, text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type && type === "text") last.text += text;
    else out.push({ type, text });
  };
  while (i < line.length) {
    const c = line[i];
    if (comments.some((m) => line.startsWith(m, i))) {
      push("com", line.slice(i));
      break;
    }
    if ((c === "'" && lang !== "vb" && lang !== "rust") || (c === '"' && lang !== "sql") || (c === "`" && ["javascript", "typescript"].includes(lang))) {
      let j = i + 1;
      while (j < line.length && line[j] !== c) j += line[j] === "\\" ? 2 : 1;
      // Python f-string / string prefixes are part of the identifier run before the quote.
      push("str", line.slice(i, Math.min(j + 1, line.length)));
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(c) && !/[\w$]/.test(line[i - 1] ?? "")) {
      const m = /^\d+(\.\d+)?/.exec(line.slice(i))!;
      push("num", m[0]);
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][\w$]*/.exec(line.slice(i))!;
      const word = m[0];
      const next = line[i + word.length];
      if (lang === "python" && (word === "f" || word === "r" || word === "b") && (next === '"' || next === "'")) {
        // prefix of a string literal: highlight together with the string
        const q = next;
        let j = i + 2;
        while (j < line.length && line[j] !== q) j += line[j] === "\\" ? 2 : 1;
        push("str", line.slice(i, Math.min(j + 1, line.length)));
        i = j + 1;
        continue;
      }
      push(isKw(word) ? "kw" : next === "(" ? "fn" : "text", word);
      i += word.length;
      continue;
    }
    push("text", c);
    i++;
  }
  return out;
}
