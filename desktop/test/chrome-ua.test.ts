import { describe, expect, it } from "vitest";
import { CHROME_UA } from "../src/main/adapter/muse/selectors";

// Issue #52 finding 2: the Linux build announced itself as Windows while the page itself reported "Linux x86_64".

describe("AC-UA-01 the browser identity names the system the app actually runs on", () => {
  const v = "156.0.8078.159";
  const tail = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";

  it("Windows", () => {
    expect(CHROME_UA(v, "win32")).toBe(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${tail}`);
  });
  it("Linux", () => {
    expect(CHROME_UA(v, "linux")).toBe(`Mozilla/5.0 (X11; Linux x86_64) ${tail}`);
  });
  it("macOS", () => {
    expect(CHROME_UA(v, "darwin")).toBe(`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${tail}`);
  });
  it("an unknown system falls back to the Windows identity instead of an empty one", () => {
    expect(CHROME_UA(v, "freebsd")).toBe(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${tail}`);
  });
  it("with no platform given it uses the machine the app is running on", () => {
    expect(CHROME_UA(v)).toBe(CHROME_UA(v, process.platform));
  });
});
