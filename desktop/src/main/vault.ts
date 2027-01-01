import fs from "node:fs";
import path from "node:path";
import type { SecretStore } from "../shared/platform";

// B11 — secrets encrypted by the operating system (safeStorage: DPAPI on Windows, the desktop's key store on Linux).
// Never stored in SQLite or logs. Build 4.0 (AC-LNX-03): a machine without a key store keeps them unencrypted in a
// file only this user can read, and says so (`status()`), instead of pretending.

export interface Cipher {
  /** True only when what `encrypt` returns is really protected for this user (shared/platform.ts secretsEncrypted). */
  available(): boolean;
  encrypt(s: string): Buffer;
  decrypt(b: Buffer): string;
}

/** A saved secret is there but cannot be opened here: another user's data, or a session without the key store that encrypted it. */
export class SecretUnreadableError extends Error {
  readonly code = "secret_unreadable";
  constructor(readonly ref: string) {
    super("Không mở được bí mật đã lưu: kho khoá của máy không sẵn sàng trong phiên này, hoặc dữ liệu thuộc tài khoản máy khác");
  }
}

/**
 * The vault file exists but cannot be read, or is not a valid vault (bad JSON, not a plain object of strings).
 * Never treated as an empty first run: an invalid file is moved aside before this is thrown, and an unreadable file is
 * left untouched, so a later write cannot destroy the only copy of the saved secrets.
 */
export class VaultCorruptError extends Error {
  readonly code = "vault_corrupt";
  constructor(
    readonly file: string,
    readonly backupPath: string | null,
    readonly reason: "read" | "parse" | "shape",
  ) {
    const keptAt = backupPath ?? file;
    super(`Không đọc được tệp bí mật đã lưu. Tệp cũ được giữ lại tại ${keptAt} và không bị ghi đè.`);
    this.name = "VaultCorruptError";
  }
}

// "dpapi:" is the historical name of "encrypted by the operating system"; it stays on every platform because an
// older build must still read a vault a newer one wrote.
const ENCRYPTED = "dpapi:";
const PLAIN = "plain:";

function isVaultData(value: unknown): value is Record<string, string> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every((v) => typeof v === "string");
}

export class Vault {
  private data: Record<string, string> = {};
  private unreadable = new Set<string>();

  constructor(
    private file: string,
    private cipher: Cipher,
    private backend = "dpapi",
  ) {
    let raw: string;
    try {
      raw = fs.readFileSync(file, "utf8");
    } catch (e) {
      // Only a missing file means "first run". Every other read failure keeps the file where it is and stops start-up
      // with a clear error, because starting empty would let the next save overwrite secrets we could not read.
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return;
      throw new VaultCorruptError(file, null, "read");
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new VaultCorruptError(file, this.preserveBroken(), "parse");
    }
    if (!isVaultData(parsed)) throw new VaultCorruptError(file, this.preserveBroken(), "shape");
    this.data = parsed;
  }

  get secure(): boolean {
    return this.cipher.available();
  }

  /** What Cài đặt › Bảo mật and the diagnostics show. */
  status(): SecretStore {
    return { level: this.secure ? "os" : "plain", backend: this.backend, unreadable: this.unreadable.size };
  }

  set(ref: string, value: string): void {
    const enc = this.cipher.available() ? ENCRYPTED + this.cipher.encrypt(value).toString("base64") : PLAIN + Buffer.from(value, "utf8").toString("base64");
    this.withRollback(() => {
      this.data[ref] = enc;
      this.unreadable.delete(ref);
      this.flush();
    });
  }

  /**
   * Null when nothing is saved under `ref`. Throws SecretUnreadableError when something is saved but cannot be
   * opened — never null, so no caller takes it for "not set yet" and writes a fresh secret over one that a session
   * with the key store could still read.
   */
  get(ref: string): string | null {
    if (!Object.hasOwn(this.data, ref)) return null;
    const v = this.data[ref];
    if (v.startsWith(PLAIN)) return Buffer.from(v.slice(PLAIN.length), "base64").toString("utf8");
    if (!v.startsWith(ENCRYPTED)) {
      // A saved value from a newer/unknown build is still a saved secret: report it as unreadable instead of "not set".
      this.unreadable.add(ref);
      throw new SecretUnreadableError(ref);
    }
    try {
      const s = this.cipher.decrypt(Buffer.from(v.slice(ENCRYPTED.length), "base64"));
      this.unreadable.delete(ref);
      return s;
    } catch {
      this.unreadable.add(ref);
      throw new SecretUnreadableError(ref);
    }
  }

  delete(ref: string): void {
    this.withRollback(() => {
      delete this.data[ref];
      this.unreadable.delete(ref);
      this.flush();
    });
  }

  /**
   * Encrypts what an earlier session had to save unencrypted, once this session has a key store. Returns how many
   * entries changed; nothing happens while the machine still has no key store.
   */
  protectPlain(): number {
    if (!this.cipher.available()) return 0;
    return this.withRollback(() => {
      let n = 0;
      for (const [k, v] of Object.entries(this.data)) {
        if (!v.startsWith(PLAIN)) continue;
        const value = Buffer.from(v.slice(PLAIN.length), "base64").toString("utf8");
        this.data[k] = ENCRYPTED + this.cipher.encrypt(value).toString("base64");
        n++;
      }
      if (n) this.flush();
      return n;
    });
  }

  /** Every secret that opens here (for log redaction at start-up); the ones that do not are counted in `status()`. */
  values(): string[] {
    const out: string[] = [];
    for (const k of Object.keys(this.data)) {
      try {
        const v = this.get(k);
        if (v) out.push(v);
      } catch {
        /* counted by get() */
      }
    }
    return out;
  }

  /**
   * Moves a vault whose content cannot be parsed or validated out of the way, so the preserved copy stays on disk
   * while the next start can create a fresh file. A rename failure keeps the original in place.
   */
  private preserveBroken(): string | null {
    const base = `${this.file}.broken-${Date.now()}`;
    for (let n = 1; n <= 1000; n++) {
      const dest = n === 1 ? base : `${base}-${n}`;
      if (fs.existsSync(dest)) continue;
      try {
        fs.renameSync(this.file, dest);
        return dest;
      } catch {
        return null;
      }
    }
    return null;
  }

  /** Restores the in-memory map when a change cannot be written, so memory never claims what the disk does not hold. */
  private withRollback<T>(change: () => T): T {
    const data = { ...this.data };
    const unreadable = new Set(this.unreadable);
    try {
      return change();
    } catch (e) {
      this.data = data;
      this.unreadable = unreadable;
      throw e;
    }
  }

  private flush(): void {
    const dir = path.dirname(this.file);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = this.file + ".tmp";
    fs.rmSync(tmp, { force: true });
    let fd: number | null = null;
    try {
      // Owner-only from the first byte (POSIX; Windows keeps the profile folder's own protection).
      fd = fs.openSync(tmp, "w", 0o600);
      fs.writeFileSync(fd, JSON.stringify(this.data), "utf8");
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fd = null;
      fs.renameSync(tmp, this.file);
    } catch (e) {
      if (fd !== null) {
        try {
          fs.closeSync(fd);
        } catch {
          /* the write already failed */
        }
      }
      try {
        fs.rmSync(tmp, { force: true });
      } catch {
        /* tmp is not ours to remove (for example, a directory is in the way) */
      }
      throw e;
    }
  }
}
