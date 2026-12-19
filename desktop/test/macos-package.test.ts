import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { appMenuRoles, trayScaleFactor } from "../src/shared/platform";
// @ts-expect-error Plain JavaScript build helper is intentionally outside the app tsconfig.
import { icnsFromPng, pngSize } from "../scripts/mac-icns.mjs";

// Experimental macOS build (issue #29). Windows and Linux keep what they had; macOS gets the menus that make
// ⌘C/⌘V/⌘Q work, a sharp menu-bar icon and an .icns made from the app's own icon.png at packaging time.

describe("macOS window and tray rules", () => {
  it("only macOS gets an application menu (App, Edit, Window); Windows and Linux keep none", () => {
    expect(appMenuRoles("darwin")).toEqual(["appMenu", "editMenu", "windowMenu"]);
    expect(appMenuRoles("win32")).toBeNull();
    expect(appMenuRoles("linux")).toBeNull();
  });
  it("the 32×32 tray picture is read at 2× on macOS only", () => {
    expect(trayScaleFactor("darwin")).toBe(2);
    expect(trayScaleFactor("win32")).toBe(1);
    expect(trayScaleFactor("linux")).toBe(1);
  });
});

describe("macOS app icon (.icns) from resources/icon.png", () => {
  const png = fs.readFileSync(path.resolve(__dirname, "../resources/icon.png"));

  it("wraps the 1024×1024 icon.png as one ic10 entry with correct lengths", () => {
    expect(pngSize(png)).toEqual({ width: 1024, height: 1024 });
    const icns: Buffer = icnsFromPng(png);
    expect(icns.subarray(0, 4).toString("latin1")).toBe("icns");
    expect(icns.readUInt32BE(4)).toBe(icns.length);
    expect(icns.subarray(8, 12).toString("latin1")).toBe("ic10");
    expect(icns.readUInt32BE(12)).toBe(png.length + 8);
    expect(icns.subarray(16).equals(png)).toBe(true);
  });

  it("refuses a file that is not a PNG, or a size macOS has no icon slot for", () => {
    expect(() => icnsFromPng(Buffer.from("not a png at all, just text"))).toThrow();
    const odd = Buffer.from(png);
    odd.writeUInt32BE(1000, 16); // IHDR width
    odd.writeUInt32BE(1000, 20); // IHDR height
    expect(() => icnsFromPng(odd)).toThrow();
    const wide = Buffer.from(png);
    wide.writeUInt32BE(512, 20);
    expect(() => icnsFromPng(wide)).toThrow();
  });
});
