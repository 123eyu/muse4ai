import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Arabic (public PR #42) reads right to left: screens use logical classes (ms-/pe-/start-/text-start…), so one layout
// serves both directions. A physical left/right class would stay on the wrong side in Arabic.
const ROOT = path.join(__dirname, "..", "src", "renderer");
const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith(".tsx") ? [path.join(dir, e.name)] : []));
const PHYSICAL = /(?<![\w-])-?(?:(?:ml|mr|pl|pr)-(?:\d|\[|auto|px)|(?:left|right)-(?:\d|\[|full|px)|text-(?:left|right)(?![\w-])|border-[lr](?![\w])|rounded-[lr]-)/;
// Names a search-and-replace of "-l" to "-s" once produced; neither is a class of this app.
const MANGLED = /rounded-sg|border-sine/;

describe("right-to-left layout", () => {
  it("renderer screens use logical direction classes only", () => {
    const bad: string[] = [];
    for (const f of files(ROOT))
      fs.readFileSync(f, "utf8").split("\n").forEach((line, i) => {
        if (/^\s*(\/\/|\*)/.test(line)) return;
        if (PHYSICAL.test(line) || MANGLED.test(line)) bad.push(`${path.relative(ROOT, f)}:${i + 1}`);
      });
    expect(bad).toEqual([]);
  });
  it("the pattern catches a physical class and leaves logical ones alone", () => {
    for (const c of ["ml-2", "-mr-2", "pl-[52px]", "right-1.5", "text-left", "border-l-4", "rounded-r-[12px]"]) expect(PHYSICAL.test(`a ${c} b`)).toBe(true);
    for (const c of ["ms-2", "pe-3", "start-1/2", "text-start", "border-line", "rounded-lg", "max-w-md", "top-left corner"]) expect(PHYSICAL.test(`a ${c} b`)).toBe(false);
  });
});
