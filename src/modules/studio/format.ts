// Format Document (Shift+Alt+F). Prettier runs fully offline as a lazily loaded chunk; JSON falls
// back to the built-in formatter. Languages without a formatter report "unsupported".

export const FORMATTABLE = new Set(["javascript", "jsx", "typescript", "tsx", "json", "css", "html", "markdown", "yaml"]);

export async function formatCode(text: string, lang: string, path: string, tabSize: number): Promise<string | null> {
  if (!FORMATTABLE.has(lang)) return null;
  if (lang === "json" && !/\.(jsonc|json5)$/i.test(path)) {
    try {
      return `${JSON.stringify(JSON.parse(text), null, tabSize)}\n`;
    } catch {
      /* comments or trailing commas: let Prettier try */
    }
  }
  const prettier = await import("prettier/standalone");
  const plugins = await Promise.all([
    import("prettier/plugins/estree"), import("prettier/plugins/babel"), import("prettier/plugins/typescript"),
    import("prettier/plugins/postcss"), import("prettier/plugins/html"), import("prettier/plugins/markdown"), import("prettier/plugins/yaml"),
  ]);
  const parser = ({ javascript: "babel", jsx: "babel", typescript: "typescript", tsx: "typescript", json: "json", css: /\.scss$/i.test(path) ? "scss" : /\.less$/i.test(path) ? "less" : "css", html: /\.vue$/i.test(path) ? "vue" : "html", markdown: "markdown", yaml: "yaml" } as Record<string, string>)[lang];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return prettier.format(text, { parser, plugins: plugins as any, tabWidth: tabSize, printWidth: 100 });
}
