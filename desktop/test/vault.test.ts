import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SecretUnreadableError, Vault, VaultCorruptError, type Cipher } from "../src/main/vault";
import { setLocale, t } from "../src/shared/i18n";

// Issue #55 — a corrupt or unreadable vault must never be treated as a first run and overwritten. Only a missing file
// starts empty; an invalid file is preserved aside, every write is atomic, and a failed write rolls memory back.

const dirs: string[] = [];

function newFile(name = "vault.json"): { dir: string; file: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "muse4ai-vault-"));
  dirs.push(dir);
  return { dir, file: path.join(dir, name) };
}

function errorFrom(fn: () => unknown): Error {
  try {
    fn();
  } catch (e) {
    return e as Error;
  }
  throw new Error("expected the call to throw");
}

const plain: Cipher = {
  available: () => false,
  encrypt: () => {
    throw new Error("no key store");
  },
  decrypt: () => {
    throw new Error("no key store");
  },
};

const secure: Cipher = {
  available: () => true,
  encrypt: (s) => Buffer.from("sealed:" + s, "utf8"),
  decrypt: (b) => {
    const s = b.toString("utf8");
    if (!s.startsWith("sealed:")) throw new Error("not sealed by this key");
    return s.slice("sealed:".length);
  },
};

const brokenFiles = (dir: string): string[] => fs.readdirSync(dir).filter((n) => n.startsWith("vault.json.broken-"));
const blockTmp = (file: string): string => {
  const dir = `${file}.tmp`;
  fs.mkdirSync(dir);
  return dir;
};

afterEach(() => {
  setLocale("vi");
  vi.restoreAllMocks();
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("vault — first run and normal writes", () => {
  it("treats only a missing file as empty and round-trips a secret without writing it in clear", () => {
    const { dir, file } = newFile();
    const v = new Vault(file, secure);
    expect(v.get("api:key")).toBeNull();
    expect(v.status()).toEqual({ level: "os", backend: "dpapi", unreadable: 0 });

    v.set("api:key", "msk_super_secret");
    expect(v.get("api:key")).toBe("msk_super_secret");
    expect(fs.readFileSync(file, "utf8")).not.toContain("msk_super_secret");
    expect(fs.existsSync(`${file}.tmp`)).toBe(false);

    const reopened = new Vault(file, secure);
    expect(reopened.get("api:key")).toBe("msk_super_secret");
    expect(brokenFiles(dir)).toEqual([]);
  });

  it("keeps plain fallback values readable and reports the store as plain", () => {
    const { file } = newFile();
    const v = new Vault(file, plain);
    v.set("api:key", "plain-secret");
    expect(v.status()).toEqual({ level: "plain", backend: "dpapi", unreadable: 0 });
    expect(v.get("api:key")).toBe("plain-secret");
    expect(new Vault(file, plain).get("api:key")).toBe("plain-secret");
  });

  it("leaves no temporary file behind and creates the vault owner-only on POSIX", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    v.set("api:key", "x");
    expect(fs.existsSync(`${file}.tmp`)).toBe(false);
    if (process.platform !== "win32") expect(fs.statSync(file).mode & 0o777).toBe(0o600);
  });
});

describe("vault — corrupt or unreadable files are preserved, never overwritten", () => {
  it("moves a truncated JSON file aside, throws a clear error, and keeps the bytes", () => {
    const { dir, file } = newFile();
    const original = '{"api:key":"dpapi:abc"';
    fs.writeFileSync(file, original, "utf8");

    const err = errorFrom(() => new Vault(file, secure));
    expect(err).toBeInstanceOf(VaultCorruptError);
    const corrupt = err as VaultCorruptError;
    expect(corrupt.code).toBe("vault_corrupt");
    expect(corrupt.reason).toBe("parse");
    expect(corrupt.file).toBe(file);
    expect(corrupt.backupPath).toBeTruthy();
    expect(fs.existsSync(file)).toBe(false);
    expect(fs.readFileSync(corrupt.backupPath!, "utf8")).toBe(original);
    expect(brokenFiles(dir)).toHaveLength(1);

    setLocale("en");
    expect(t(corrupt.message)).toBe(`Could not read the saved secrets file. The old file is kept at ${corrupt.backupPath} and has not been overwritten.`);

    // The next start can create a new vault, and doing so does not touch the preserved copy.
    const fresh = new Vault(file, secure);
    fresh.set("api:key", "new-secret");
    expect(fresh.get("api:key")).toBe("new-secret");
    expect(fs.readFileSync(corrupt.backupPath!, "utf8")).toBe(original);
  });

  it.each([
    ["an array", "[]"],
    ["null", "null"],
    ["a string", '"text"'],
    ["a number", "42"],
  ])("rejects %s as a vault without throwing a TypeError", (_name, content) => {
    const { dir, file } = newFile();
    fs.writeFileSync(file, content, "utf8");
    const err = errorFrom(() => new Vault(file, secure));
    expect(err).toBeInstanceOf(VaultCorruptError);
    expect((err as VaultCorruptError).reason).toBe("shape");
    expect(fs.existsSync(file)).toBe(false);
    expect(brokenFiles(dir)).toHaveLength(1);
    expect(fs.readFileSync((err as VaultCorruptError).backupPath!, "utf8")).toBe(content);
  });

  it.each([
    ["a number value", '{"api:key":7}'],
    ["an object value", '{"api:key":{"value":"x"}}'],
    ["a null value", '{"api:key":null}'],
  ])("rejects %s instead of silently dropping it", (_name, content) => {
    const { dir, file } = newFile();
    fs.writeFileSync(file, content, "utf8");
    const err = errorFrom(() => new Vault(file, secure));
    expect(err).toBeInstanceOf(VaultCorruptError);
    expect((err as VaultCorruptError).reason).toBe("shape");
    expect(fs.readFileSync((err as VaultCorruptError).backupPath!, "utf8")).toBe(content);
    expect(fs.existsSync(file)).toBe(false);
    expect(brokenFiles(dir)).toHaveLength(1);
  });

  it("does not rename or touch a file it simply cannot read, and still refuses to start empty", () => {
    const { dir, file } = newFile();
    fs.writeFileSync(file, '{"api:key":"dpapi:abc"}', "utf8");
    const denied = Object.assign(new Error("permission denied"), { code: "EACCES" });
    vi.spyOn(fs, "readFileSync").mockImplementationOnce(() => {
      throw denied;
    });

    const err = errorFrom(() => new Vault(file, secure));
    expect(err).toBeInstanceOf(VaultCorruptError);
    expect((err as VaultCorruptError).reason).toBe("read");
    expect((err as VaultCorruptError).backupPath).toBeNull();
    expect(fs.existsSync(file)).toBe(true);
    expect(fs.readFileSync(file, "utf8")).toBe('{"api:key":"dpapi:abc"}');
    expect(brokenFiles(dir)).toEqual([]);
    expect(err.message).toContain(file);
  });
});

describe("vault — unreadable secrets are never mistaken for 'not set'", () => {
  it("keeps an existing empty encoded entry unreadable instead of generating over it (AC-C66-01)", () => {
    const { file } = newFile();
    fs.writeFileSync(file, '{"api:key":""}', "utf8");
    const v = new Vault(file, secure);
    expect(() => v.get("api:key")).toThrow(SecretUnreadableError);
    expect(v.status().unreadable).toBe(1);
    v.set("api:other", "new-secret");
    expect(JSON.parse(fs.readFileSync(file, "utf8"))["api:key"]).toBe("");
    expect(() => new Vault(file, secure).get("api:key")).toThrow(SecretUnreadableError);
  });

  it("only own saved entries count as secrets (AC-C66-01)", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    expect(v.get("toString")).toBeNull();
    expect(v.get("constructor")).toBeNull();
    expect(v.status().unreadable).toBe(0);
  });

  it("throws for a value with an unknown prefix and keeps it when another secret is saved", () => {
    const { file } = newFile();
    fs.writeFileSync(file, '{"api:key":"future:abc"}', "utf8");
    const v = new Vault(file, secure);

    expect(() => v.get("api:key")).toThrow(SecretUnreadableError);
    expect(v.status().unreadable).toBe(1);
    expect(v.values()).toEqual([]);

    v.set("api:other", "new-secret");
    expect(v.get("api:other")).toBe("new-secret");
    expect(() => v.get("api:key")).toThrow(SecretUnreadableError);
    expect(fs.readFileSync(file, "utf8")).toContain("future:abc");
  });

  it("throws for an encrypted value this session cannot decrypt and leaves it on disk", () => {
    const { file } = newFile();
    fs.writeFileSync(file, JSON.stringify({ "api:key": "dpapi:" + Buffer.from("another-user", "utf8").toString("base64") }), "utf8");
    const v = new Vault(file, secure);

    expect(() => v.get("api:key")).toThrow(SecretUnreadableError);
    expect(v.status().unreadable).toBe(1);
    expect(v.values()).toEqual([]);
    expect(fs.readFileSync(file, "utf8")).toContain("dpapi:");
  });
});

describe("vault — failed writes roll back and leave the old file in place", () => {
  it("rolls back set when the write fails", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    v.set("api:key", "old-secret");
    const blocker = blockTmp(file);

    expect(() => v.set("api:key", "new-secret")).toThrow();
    expect(v.get("api:key")).toBe("old-secret");
    expect(new Vault(file, secure).get("api:key")).toBe("old-secret");

    fs.rmSync(blocker, { recursive: true, force: true });
    v.set("api:key", "new-secret");
    expect(new Vault(file, secure).get("api:key")).toBe("new-secret");
  });

  it("rolls back delete when the write fails", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    v.set("api:key", "keep-me");
    const blocker = blockTmp(file);

    expect(() => v.delete("api:key")).toThrow();
    expect(v.get("api:key")).toBe("keep-me");
    expect(new Vault(file, secure).get("api:key")).toBe("keep-me");

    fs.rmSync(blocker, { recursive: true, force: true });
    v.delete("api:key");
    expect(new Vault(file, secure).get("api:key")).toBeNull();
  });

  it("rolls back protectPlain when the write fails", () => {
    const { file } = newFile();
    new Vault(file, plain).set("api:key", "value");
    const v = new Vault(file, secure);
    const blocker = blockTmp(file);

    expect(() => v.protectPlain()).toThrow();
    expect(v.get("api:key")).toBe("value");
    expect(fs.readFileSync(file, "utf8")).toContain("plain:");

    fs.rmSync(blocker, { recursive: true, force: true });
    expect(v.protectPlain()).toBe(1);
    expect(v.get("api:key")).toBe("value");
    expect(fs.readFileSync(file, "utf8")).not.toContain("plain:");
  });

  it("removes the temporary file and rolls back when the final rename fails", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    v.set("api:key", "old-secret");
    vi.spyOn(fs, "renameSync").mockImplementationOnce(() => {
      throw new Error("disk full");
    });

    expect(() => v.set("api:key", "new-secret")).toThrow("disk full");
    expect(v.get("api:key")).toBe("old-secret");
    expect(fs.existsSync(`${file}.tmp`)).toBe(false);
    expect(new Vault(file, secure).get("api:key")).toBe("old-secret");
  });

  it("fsyncs before replacing the vault", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    const fsync = vi.spyOn(fs, "fsyncSync");
    v.set("api:key", "x");
    expect(fsync).toHaveBeenCalled();
  });

  it("rolls memory back and keeps old bytes when fsync fails (AC-C66-01)", () => {
    const { file } = newFile();
    const v = new Vault(file, secure);
    v.set("api:key", "old-secret");
    const bytes = fs.readFileSync(file);
    vi.spyOn(fs, "fsyncSync").mockImplementationOnce(() => { throw new Error("sync failed"); });
    expect(() => v.set("api:key", "new-secret")).toThrow("sync failed");
    expect(v.get("api:key")).toBe("old-secret");
    expect(fs.readFileSync(file)).toEqual(bytes);
    expect(new Vault(file, secure).get("api:key")).toBe("old-secret");
    expect(fs.existsSync(`${file}.tmp`)).toBe(false);
  });
});
