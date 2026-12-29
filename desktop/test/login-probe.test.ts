import { describe, expect, it } from "vitest";
import { loginProbeNote, loginSignedIn, loginStage } from "../src/shared/loginProbe";
import { TEXT } from "../src/main/adapter/muse/selectors";

// Public issue #44: a sign-in window stuck on Muse's "Something went wrong" left nothing in the log. The window now
// records which step fails, once per change.
describe("sign-in window diagnostics", () => {
  it("signed in only when Muse answers 200 and assigned", () => {
    expect(loginSignedIn({ http: 200, status: "assigned" })).toBe(true);
    expect(loginSignedIn({ http: 200, status: "unavailable" })).toBe(false);
    expect(loginSignedIn({ http: 401, status: null })).toBe(false);
  });
  it("names the failing step", () => {
    expect(loginStage({ http: 0, status: null, errorScreen: false })).toBe("connection");
    expect(loginStage({ http: 200, status: "unavailable", errorScreen: true })).toBe("muse_page_error");
    expect(loginStage({ http: 200, status: "unavailable", errorScreen: false })).toBe("session_not_ready");
    expect(loginStage({ http: 401, status: null, errorScreen: false })).toBe("sign_in_needed");
    expect(loginStage({ http: 200, status: "assigned", errorScreen: true })).toBe("signed_in");
  });
  it("the log value is the reporter's case in words, with nothing but status words in it", () => {
    expect(loginProbeNote({ http: 200, status: "unavailable", errorScreen: true })).toBe("muse_page_error (session 200 · unavailable · error screen)");
    expect(loginProbeNote({ http: 401, status: null, errorScreen: false })).toBe("sign_in_needed (session 401)");
    expect(loginProbeNote({ http: 200, status: "a b<c>=secret;" + "x".repeat(80), errorScreen: false })).toMatch(/^session_not_ready \(session 200 · abcsecretx{31}\)$/);
  });
  it("recognises Muse's error screen and not an ordinary page", () => {
    expect(TEXT.pageError.test("Something went wrong\nTry again")).toBe(true);
    expect(TEXT.pageError.test("What do you want to create today?")).toBe(false);
  });
});
