//! New projects from built-in templates (offline). A project is created in a new folder inside
//! a parent folder the user picked; existing folders are never written into.
use crate::aicenter::error::{AppError, AppResult};
use std::path::{Path, PathBuf};

#[cfg_attr(not(test), allow(dead_code))]
pub const TEMPLATES: &[&str] = &["html", "react-vite", "node-cli", "python", "rust", "csharp", "cpp-cmake", "go"];

fn slug(name: &str) -> String {
    let s: String = name.to_lowercase().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect();
    let s = s.trim_matches('-').to_string();
    if s.is_empty() { "app".into() } else { s }
}

/// The files of a template, with the project name filled in.
pub fn files(template: &str, name: &str) -> AppResult<Vec<(&'static str, String)>> {
    let n = name;
    let id = slug(name);
    let f = |s: &str| s.replace("{{name}}", n).replace("{{id}}", &id);
    let v: Vec<(&str, &str)> = match template {
        "html" => vec![
            ("index.html", "<!doctype html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n  <title>{{name}}</title>\n  <link rel=\"stylesheet\" href=\"style.css\" />\n</head>\n<body>\n  <main>\n    <h1>{{name}}</h1>\n    <button id=\"btn\">Click</button>\n    <p id=\"out\"></p>\n  </main>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"),
            ("style.css", "body { font-family: system-ui, sans-serif; background: #0b0816; color: #eee; display: grid; place-items: center; min-height: 100vh; margin: 0; }\nbutton { padding: 8px 16px; border-radius: 8px; border: 0; background: #8b5cf6; color: #fff; cursor: pointer; }\n"),
            ("script.js", "let n = 0;\ndocument.getElementById('btn').addEventListener('click', () => {\n  n += 1;\n  document.getElementById('out').textContent = `Clicked ${n} times`;\n});\n"),
        ],
        "react-vite" => vec![
            ("package.json", "{\n  \"name\": \"{{id}}\",\n  \"private\": true,\n  \"version\": \"0.1.0\",\n  \"type\": \"module\",\n  \"scripts\": { \"dev\": \"vite\", \"build\": \"tsc -b && vite build\", \"preview\": \"vite preview\" },\n  \"dependencies\": { \"react\": \"^19.0.0\", \"react-dom\": \"^19.0.0\" },\n  \"devDependencies\": { \"@types/react\": \"^19.0.0\", \"@types/react-dom\": \"^19.0.0\", \"@vitejs/plugin-react\": \"^5.0.0\", \"typescript\": \"^5.6.0\", \"vite\": \"^7.0.0\" }\n}\n"),
            ("index.html", "<!doctype html>\n<html lang=\"en\">\n  <head><meta charset=\"UTF-8\" /><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" /><title>{{name}}</title></head>\n  <body><div id=\"root\"></div><script type=\"module\" src=\"/src/main.tsx\"></script></body>\n</html>\n"),
            ("vite.config.ts", "import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({ plugins: [react()] });\n"),
            ("tsconfig.json", "{\n  \"compilerOptions\": { \"target\": \"ES2022\", \"lib\": [\"ES2022\", \"DOM\"], \"module\": \"ESNext\", \"moduleResolution\": \"bundler\", \"jsx\": \"react-jsx\", \"strict\": true, \"noEmit\": true, \"skipLibCheck\": true },\n  \"include\": [\"src\"]\n}\n"),
            ("src/main.tsx", "import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);\n"),
            ("src/App.tsx", "import { useState } from 'react';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <main style={{ fontFamily: 'system-ui', padding: 32 }}>\n      <h1>{{name}}</h1>\n      <button onClick={() => setCount((c) => c + 1)}>count is {count}</button>\n    </main>\n  );\n}\n"),
        ],
        "node-cli" => vec![
            ("package.json", "{\n  \"name\": \"{{id}}\",\n  \"version\": \"0.1.0\",\n  \"type\": \"module\",\n  \"bin\": { \"{{id}}\": \"index.js\" },\n  \"scripts\": { \"start\": \"node index.js\", \"test\": \"node --test\" }\n}\n"),
            ("index.js", "#!/usr/bin/env node\nexport function greet(name = 'world') {\n  return `Hello, ${name}!`;\n}\n\nif (import.meta.url === `file://${process.argv[1]}`) console.log(greet(process.argv[2]));\n"),
            ("index.test.js", "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { greet } from './index.js';\n\ntest('greets', () => assert.equal(greet('Ghost'), 'Hello, Ghost!'));\n"),
        ],
        "python" => vec![
            ("main.py", "def greet(name: str = \"world\") -> str:\n    return f\"Hello, {name}!\"\n\n\nif __name__ == \"__main__\":\n    print(greet(\"{{name}}\"))\n"),
            ("requirements.txt", "pytest>=8\n"),
            ("tests/test_main.py", "from main import greet\n\n\ndef test_greet():\n    assert greet(\"Ghost\") == \"Hello, Ghost!\"\n"),
            ("tests/conftest.py", "import sys, pathlib\n\nsys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))\n"),
        ],
        "rust" => vec![
            ("Cargo.toml", "[package]\nname = \"{{id}}\"\nversion = \"0.1.0\"\nedition = \"2021\"\n\n[dependencies]\n"),
            ("src/main.rs", "fn greet(name: &str) -> String {\n    format!(\"Hello, {name}!\")\n}\n\nfn main() {\n    println!(\"{}\", greet(\"{{name}}\"));\n}\n\n#[cfg(test)]\nmod tests {\n    #[test]\n    fn greets() {\n        assert_eq!(super::greet(\"Ghost\"), \"Hello, Ghost!\");\n    }\n}\n"),
            (".gitignore", "/target\n"),
        ],
        "csharp" => vec![
            ("App.csproj", "<Project Sdk=\"Microsoft.NET.Sdk\">\n  <PropertyGroup>\n    <OutputType>Exe</OutputType>\n    <TargetFramework>net8.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n    <AssemblyName>{{id}}</AssemblyName>\n  </PropertyGroup>\n</Project>\n"),
            ("Program.cs", "Console.WriteLine(Greet(\"{{name}}\"));\n\nstatic string Greet(string name) => $\"Hello, {name}!\";\n"),
            (".gitignore", "bin/\nobj/\n"),
        ],
        "cpp-cmake" => vec![
            ("CMakeLists.txt", "cmake_minimum_required(VERSION 3.16)\nproject({{id}} CXX)\nset(CMAKE_CXX_STANDARD 20)\nadd_executable({{id}} src/main.cpp)\n"),
            ("src/main.cpp", "#include <iostream>\n#include <string>\n\nstd::string greet(const std::string& name) { return \"Hello, \" + name + \"!\"; }\n\nint main() {\n    std::cout << greet(\"{{name}}\") << std::endl;\n    return 0;\n}\n"),
            (".gitignore", "build/\n"),
        ],
        "go" => vec![
            ("go.mod", "module {{id}}\n\ngo 1.22\n"),
            ("main.go", "package main\n\nimport \"fmt\"\n\nfunc greet(name string) string { return fmt.Sprintf(\"Hello, %s!\", name) }\n\nfunc main() { fmt.Println(greet(\"{{name}}\")) }\n"),
            ("main_test.go", "package main\n\nimport \"testing\"\n\nfunc TestGreet(t *testing.T) {\n\tif greet(\"Ghost\") != \"Hello, Ghost!\" {\n\t\tt.Fatal(\"unexpected greeting\")\n\t}\n}\n"),
        ],
        other => return Err(AppError::NotFound(format!("template {other}"))),
    };
    Ok(v.into_iter().map(|(p, c)| (p, f(c))).collect())
}

/// Creates `<parent>/<name>` with the template's files and a README. Returns the new folder.
pub fn create(parent: &Path, name: &str, template: &str) -> AppResult<PathBuf> {
    let name = name.trim();
    if !crate::studio::fsops::valid_name(name) {
        return Err(AppError::Launch("invalid project name".into()));
    }
    let files = files(template, name)?;
    let dir = parent.join(name);
    if dir.exists() {
        return Err(AppError::Conflict("a folder with that name already exists".into()));
    }
    std::fs::create_dir(&dir).map_err(|e| AppError::Launch(e.to_string()))?;
    for (rel, content) in files {
        let p = dir.join(rel);
        if let Some(parent) = p.parent() {
            std::fs::create_dir_all(parent).map_err(|e| AppError::Launch(e.to_string()))?;
        }
        std::fs::write(&p, content).map_err(|e| AppError::Launch(e.to_string()))?;
    }
    std::fs::write(dir.join("README.md"), format!("# {name}\n\nCreated with GhostCoder Project Factory ({template} template).\n"))
        .map_err(|e| AppError::Launch(e.to_string()))?;
    Ok(dir)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_template_creates_a_project_once() {
        let d = tempfile::tempdir().unwrap();
        for t in TEMPLATES {
            let dir = create(d.path(), &format!("My {t}"), t).unwrap();
            assert!(dir.join("README.md").is_file());
            let det = crate::studio::build::detect(&dir);
            if *t != "html" {
                assert!(!det.recipes.is_empty(), "{t} has no build recipe");
            }
        }
        assert_eq!(create(d.path(), "My rust", "rust").unwrap_err().code(), "conflict");
        assert!(create(d.path(), "../x", "rust").is_err());
        assert!(create(d.path(), "ok", "cobol").is_err());
        let cargo = std::fs::read_to_string(d.path().join("My rust/Cargo.toml")).unwrap();
        assert!(cargo.contains("name = \"my-rust\""));
    }
}
