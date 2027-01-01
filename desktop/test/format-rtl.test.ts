import { afterEach, describe, expect, it } from "vitest";
import { formatElapsed, formatLatency } from "../src/shared/format";
import { setLocale } from "../src/shared/i18n";

// Build 6.1 on real Windows: Arabic drew an elapsed time as "s 23". A measured run has to keep its own order.

afterEach(() => setLocale("vi"));

describe("AC-RTL-01 a measured run keeps its order in Arabic", () => {
  it("Arabic pins the number and its unit left-to-right", () => {
    setLocale("ar");
    expect(formatElapsed(23_000)).toBe("\u206623 s\u2069");
    expect(formatElapsed(83_000)).toBe("\u20661:23\u2069");
    expect(formatLatency(850)).toBe("\u2066850 ms\u2069");
    expect(formatLatency(1296)).toBe("\u20661.3 s\u2069");
  });
  it("the other languages get the plain text", () => {
    setLocale("en");
    expect(formatElapsed(23_000)).toBe("23 s");
    expect(formatLatency(850)).toBe("850 ms");
    setLocale("vi");
    expect(formatElapsed(23_000)).toBe("23 s");
    expect(formatLatency(1296)).toBe("1,3 s");
  });
  it("the queue's short form still drops the space after the cut", () => {
    setLocale("ar");
    expect(formatElapsed(23_000).replace(" s", "s")).toBe("\u206623s\u2069");
  });
});
