import { describe, expect, it } from "vitest";
import { htmlToText, kindOf, searchDocs, type VaultDoc } from "./vault";

const doc = (title: string, text: string, tags: string[] = []): VaultDoc => ({ id: title, title, kind: "md", source: title, text, tags, added: 0, updated: 0 });

describe("docs vault", () => {
  it("turns HTML into readable text without scripts", () => {
    expect(htmlToText("<html><body><h1>API</h1><script>alert(1)</script><p>GET /users</p></body></html>")).toBe("API\nGET /users");
  });
  it("detects kinds", () => {
    expect([kindOf("a.md"), kindOf("b.HTML"), kindOf("c.txt"), kindOf("d.rs")]).toEqual(["md", "html", "txt", "code"]);
  });
  it("needs every word, ranks title hits first and points at the line", () => {
    const docs = [doc("Rust notes", "ownership\nborrow checker rules"), doc("Borrow checker", "intro\nthe borrow checker"), doc("Python", "lists")];
    const hits = searchDocs(docs, "borrow checker");
    expect(hits.map((h) => h.doc.title)).toEqual(["Borrow checker", "Rust notes"]);
    expect(hits[1].line).toBe(2);
    expect(searchDocs(docs, "x")).toEqual([]);
  });
});
