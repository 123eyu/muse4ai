import { describe, expect, it } from "vitest";
import { collect } from "../scripts/i18n/extract";
import { routeByPath } from "./routes";
import { HOME } from "./copy";
import { localizedPath, pick, registerLocale, splitLocale } from "./i18n";
import { LOCALES, WEB_LOCALES, localeDir } from "./types";
import ar from "./locales/ar";
import ja from "./locales/ja";
import zh from "./locales/zh";

// Build 5.2: Chinese, Japanese and Arabic visitors must never get an English sentence in the middle of a translated page.
describe("Chinese, Japanese and Arabic dictionaries", () => {
  for (const [locale, dict] of [["zh", zh], ["ja", ja], ["ar", ar]] as const) {
    it(`${locale}: every website and guide string without an inline translation has one in the dictionary`, () => {
      const missing = [...collect(locale).keys()].filter((en) => !dict[en]?.trim());
      expect(missing).toEqual([]);
    });
    it(`${locale}: translations keep the placeholders, code and links of the English text`, () => {
      const tokens = (s: string) => [...s.matchAll(/\{[a-zA-Z0-9_]+\}|`[^`]+`|\]\([^)]+\)/g)].map((m) => m[0]).sort();
      const broken = Object.entries(dict).filter(([en, tr]) => tokens(en).join("|") !== tokens(tr).join("|")).map(([en]) => en.slice(0, 80));
      expect(broken).toEqual([]);
    });
    it(`${locale}: the homepage clip labels are translated and the page shows the English clips`, () => {
      registerLocale(locale, dict);
      expect(HOME.mediaLocale(locale)).toBe("en");
      for (const path of ["/docs/install", "/use-cases/short-ads", "/agents/cursor"]) {
        const route = routeByPath(path); expect(route).toBeDefined();
        expect(pick(route!.title, locale)).toMatch(locale === "ar" ? /[\u0600-\u06ff]/ : /[\u3040-\u30ff\u4e00-\u9fff]/);
      }
      for (const s of HOME.showcase.en) expect(pick({ en: s.label, vi: s.label }, locale)).not.toBe(s.label);
    });
  }
  it("Chinese has no Japanese kana", () => {
    expect(Object.values(zh).filter((v) => /[\u3041-\u3096\u30a1-\u30fa]/.test(v))).toEqual([]);
  });
  it("Vietnamese pages keep their own clips", () => {
    expect(HOME.mediaLocale("vi")).toBe("vi");
  });
});

// Arabic (public PR #42) is in the app and, since 29/12/2026, on the website, read right to left.
describe("languages of the website", () => {
  it("the website serves every language of the app, Arabic right to left", () => {
    expect([...WEB_LOCALES]).toEqual([...LOCALES]);
    expect(LOCALES.filter((l) => localeDir(l) === "rtl")).toEqual(["ar"]);
  });
  it("Arabic pages live under /ar", () => {
    expect(localizedPath("/docs/install", "ar")).toBe("/ar/docs/install");
    expect(localizedPath("/", "ar")).toBe("/ar");
    expect(splitLocale("/ar/docs/install")).toEqual({ locale: "ar", path: "/docs/install" });
    expect(splitLocale("/arabic")).toEqual({ locale: "en", path: "/arabic" });
  });
});
