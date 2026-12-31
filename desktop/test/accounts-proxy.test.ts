import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountManager, type AccountHost } from "../src/main/accounts";
import type { Proxy } from "../src/shared/types";

const mockState = vi.hoisted(() => ({
  fixtures: [] as Array<{ statusCode: number; body: string; hold?: boolean } | { error: string; hold?: boolean }>,
  requests: [] as Array<{ url: string; abort: ReturnType<typeof vi.fn> }>,
  pendingResponses: [] as Array<() => void>,
  partitions: [] as string[],
  proxyConfigs: [] as Array<Record<string, unknown>>,
  sessions: new Map<string, unknown>(),
}));

vi.mock("electron", () => {
  const makeTestSession = () => ({
    setProxy: vi.fn(async (config: Record<string, unknown>) => {
      mockState.proxyConfigs.push(config);
    }),
    clearStorageData: vi.fn(async () => undefined),
    closeAllConnections: vi.fn(async () => undefined),
    setUserAgent: vi.fn(),
    setPermissionRequestHandler: vi.fn(),
    setPermissionCheckHandler: vi.fn(),
    on: vi.fn(),
    webRequest: { onBeforeRequest: vi.fn() },
  });

  return {
    app: { on: vi.fn() },
    net: {
      request: vi.fn((options: { url: string }) => {
        const fixture = mockState.fixtures.shift() ?? { statusCode: 200, body: "{}" };
        const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
        const emit = (event: string, ...args: unknown[]) => {
          for (const listener of listeners.get(event) ?? []) listener(...args);
        };
        const abort = vi.fn();
        const request = {
          abort,
          on: (event: string, listener: (...args: unknown[]) => void) => {
            const current = listeners.get(event) ?? [];
            current.push(listener);
            listeners.set(event, current);
            return request;
          },
          end: () => {
            const respond = () => queueMicrotask(() => {
              if ("error" in fixture) {
                emit("error", new Error(fixture.error));
                return;
              }
              const responseListeners = new Map<string, Array<(...args: unknown[]) => void>>();
              const response = {
                statusCode: fixture.statusCode,
                on: (event: string, listener: (...args: unknown[]) => void) => {
                  const current = responseListeners.get(event) ?? [];
                  current.push(listener);
                  responseListeners.set(event, current);
                  return response;
                },
              };
              emit("response", response);
              for (const listener of responseListeners.get("data") ?? []) listener(Buffer.from(fixture.body));
              for (const listener of responseListeners.get("end") ?? []) listener();
            });
            if (fixture.hold) mockState.pendingResponses.push(respond);
            else respond();
            return request;
          },
        };
        mockState.requests.push({ url: options.url, abort });
        return request;
      }),
    },
    session: {
      fromPartition: vi.fn((partition: string) => {
        mockState.partitions.push(partition);
        let testSession = mockState.sessions.get(partition) as ReturnType<typeof makeTestSession> | undefined;
        if (!testSession) {
          testSession = makeTestSession();
          mockState.sessions.set(partition, testSession);
        }
        return testSession;
      }),
    },
  };
});

const proxy = { id: "proxy-test", scheme: "http", host: "127.0.0.1", port: 7890 } as Proxy;
let manager: AccountManager | undefined;
const originalChromeVersion = process.versions.chrome;

function accountManager(): AccountManager {
  if (!process.versions.chrome) Object.defineProperty(process.versions, "chrome", { configurable: true, value: "123.0.0.0" });
  const host = {
    proxyFor: () => proxy,
    getProxy: () => proxy,
    creds: () => ({ username: null, password: null }),
    alias: () => "probe",
    onPreviewFrame: () => undefined,
  } as AccountHost;
  manager = new AccountManager(host);
  return manager;
}

afterEach(() => {
  manager?.closeAll();
  manager = undefined;
  mockState.fixtures.length = 0;
  mockState.requests.length = 0;
  mockState.pendingResponses.length = 0;
  mockState.partitions.length = 0;
  mockState.proxyConfigs.length = 0;
  mockState.sessions.clear();
  if (originalChromeVersion) Object.defineProperty(process.versions, "chrome", { configurable: true, value: originalChromeVersion });
  else Reflect.deleteProperty(process.versions, "chrome");
  vi.useRealTimers();
});

describe("account proxy connectivity test", () => {
  it("uses the account proxy for Muse and passes when the optional IP lookup is rate-limited", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 429, body: '{"error":"rate limit"}' },
    );

    const result = await accountManager().testProxy(proxy);

    expect(result).toMatchObject({ ok: true });
    expect(result.ip).toBeUndefined();
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/", "https://ipinfo.io/json"]);
    expect(mockState.partitions[0]).toMatch(/^proxytest-proxy-test-/);
    expect(mockState.proxyConfigs[0]).toMatchObject({
      mode: "fixed_servers",
      proxyRules: "127.0.0.1:7890",
      proxyBypassRules: "<-loopback>",
    });
  });

  it("keeps Muse HTTP failures distinct and skips the optional IP lookup", async () => {
    mockState.fixtures.push({ statusCode: 503, body: "Muse unavailable" });

    await expect(accountManager().testProxy(proxy)).resolves.toEqual({
      ok: false,
      error: "Muse trả lỗi HTTP 503",
    });
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/"]);
  });

  it("treats a Muse 403 response as a failed proxy health check", async () => {
    mockState.fixtures.push({ statusCode: 403, body: "Forbidden" });

    await expect(accountManager().testProxy(proxy)).resolves.toEqual({
      ok: false,
      error: "Muse trả lỗi HTTP 403",
    });
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/"]);
  });

  it("reports proxy authentication failures returned by Muse", async () => {
    mockState.fixtures.push({ statusCode: 407, body: "proxy authentication required" });

    await expect(accountManager().testProxy(proxy)).resolves.toEqual({
      ok: false,
      error: "Proxy từ chối tên/mật khẩu",
    });
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/"]);
  });

  it("retains exit IP details when the optional lookup succeeds", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}' },
    );

    await expect(accountManager().testProxy(proxy)).resolves.toMatchObject({
      ok: true,
      ip: "203.0.113.4",
      country: "US",
    });
  });

  it("caches successful exit IP details for repeated checks", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}' },
      { statusCode: 200, body: "" },
    );

    const current = accountManager();
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.4", country: "US" });
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.4", country: "US" });

    expect(mockState.requests.map(({ url }) => url)).toEqual([
      "https://muse.ai/",
      "https://ipinfo.io/json",
      "https://muse.ai/",
    ]);
  });

  it("refreshes successful exit IP details after the cache TTL", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}' },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.5","country":"CA"}' },
    );

    const current = accountManager();
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.4" });
    vi.setSystemTime(Date.now() + 5 * 60_000 + 1);
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.5", country: "CA" });

    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(2);
  });

  it("shares one in-flight exit IP lookup between concurrent checks", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}', hold: true },
    );

    const current = accountManager();
    const checks = [current.testProxy(proxy), current.testProxy(proxy)];
    await vi.waitFor(() => {
      expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(1);
    });
    expect(mockState.pendingResponses).toHaveLength(1);
    for (const respond of mockState.pendingResponses.splice(0)) respond();

    await expect(Promise.all(checks)).resolves.toEqual([
      { ok: true, ip: "203.0.113.4", country: "US", latencyMs: expect.any(Number) },
      { ok: true, ip: "203.0.113.4", country: "US", latencyMs: expect.any(Number) },
    ]);
    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(1);
  });

  it("does not cache an unavailable lookup and recovers on the next test", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 429, body: '{"error":"rate limit"}' },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}' },
    );

    const current = accountManager();
    const unavailable = await current.testProxy(proxy);
    expect(unavailable).toMatchObject({ ok: true });
    expect(unavailable.ip).toBeUndefined();
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.4", country: "US" });

    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(2);
  });

  it("keeps Muse healthy when IPinfo returns HTTP 500", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 500, body: "Internal Server Error" },
    );

    await expect(accountManager().testProxy(proxy)).resolves.toEqual({
      ok: true,
      latencyMs: expect.any(Number),
    });
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/", "https://ipinfo.io/json"]);
  });

  it("keeps Muse healthy and aborts an IPinfo request that times out", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}', hold: true },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.5","country":"CA"}' },
    );

    const current = accountManager();
    const check = current.testProxy(proxy);
    await vi.waitFor(() => {
      expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(1);
    });
    await vi.advanceTimersByTimeAsync(3_000);

    await expect(check).resolves.toEqual({
      ok: true,
      latencyMs: expect.any(Number),
    });
    expect(mockState.requests.find(({ url }) => url === "https://ipinfo.io/json")?.abort).toHaveBeenCalledOnce();
    await expect(current.testProxy(proxy)).resolves.toMatchObject({
      ok: true,
      ip: "203.0.113.5",
      country: "CA",
    });
    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(2);
  });

  it("coalesces one exit IP request for two accounts sharing the same proxy", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}', hold: true },
    );

    const current = accountManager();
    const lookups = [
      current.adapter("account-one").exitIp(),
      current.adapter("account-two").exitIp(),
    ];
    await vi.waitFor(() => {
      expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(1);
    });
    expect(mockState.partitions).toContain("persist:acc-account-one");
    expect(mockState.partitions).toContain("persist:acc-account-two");
    expect(mockState.proxyConfigs.filter(({ proxyRules }) => proxyRules === "127.0.0.1:7890")).toHaveLength(2);
    expect(mockState.pendingResponses).toHaveLength(1);
    for (const respond of mockState.pendingResponses.splice(0)) respond();

    await expect(Promise.all(lookups)).resolves.toEqual([
      { ip: "203.0.113.4", country: "US" },
      { ip: "203.0.113.4", country: "US" },
    ]);
    expect(mockState.requests.filter(({ url }) => url === "https://muse.ai/")).toHaveLength(2);
    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(1);
  });

  it("keeps cached exit IP details isolated by proxy configuration", async () => {
    const otherProxy = { ...proxy, host: "127.0.0.2" };
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}' },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.5","country":"CA"}' },
    );

    const current = accountManager();
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.4" });
    await expect(current.testProxy(otherProxy)).resolves.toMatchObject({ ok: true, ip: "203.0.113.5", country: "CA" });

    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(2);
  });

  it("reports connection errors from the Muse request", async () => {
    mockState.fixtures.push({ error: "net::ERR_PROXY_CONNECTION_FAILED" });

    await expect(accountManager().testProxy(proxy)).resolves.toMatchObject({
      ok: false,
      error: "net::ERR_PROXY_CONNECTION_FAILED",
    });
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/"]);
  });

  it("treats an unavailable IPinfo lookup as missing account metadata when Muse is reachable", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 429, body: '{"error":"rate limit"}' },
    );

    const current = accountManager();
    await expect(current.adapter("account-test").exitIp()).resolves.toEqual({ ip: null, country: null });
    expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/", "https://ipinfo.io/json"]);
  });

  for (const statusCode of [400, 401, 404, 429]) {
    it(`AC-PX63-01: Muse HTTP ${statusCode} is not a healthy proxy`, async () => {
      mockState.fixtures.push({ statusCode, body: "unavailable" }, { statusCode, body: "unavailable" });
      const current = accountManager();
      await expect(current.testProxy(proxy)).resolves.toMatchObject({ ok: false });
      await expect(current.adapter("account-one").exitIp()).rejects.toThrow(`HTTP ${statusCode}`);
      expect(mockState.requests.map(({ url }) => url)).toEqual(["https://muse.ai/", "https://muse.ai/"]);
    });
  }

  for (const ip of ["not-an-ip", "203.0.113.999", "https://example.invalid/payload"]) {
    it(`AC-PX63-02: does not cache invalid IP metadata (${ip})`, async () => {
      mockState.fixtures.push(
        { statusCode: 200, body: "" },
        { statusCode: 200, body: JSON.stringify({ ip, country: "US" }) },
        { statusCode: 200, body: "" },
        { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}' },
      );
      const current = accountManager();
      const first = await current.testProxy(proxy);
      expect(first.ok).toBe(true);
      expect(first.ip).toBeUndefined();
      await expect(current.testProxy(proxy)).resolves.toMatchObject({ ip: "203.0.113.4" });
      expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(2);
    });
  }

  it("AC-PX63-02: accepts IPv6 but not free text as a country code", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"2001:db8::1","country":"advertisement"}' },
    );
    await expect(accountManager().testProxy(proxy)).resolves.toMatchObject({ ok: true, ip: "2001:db8::1", country: null });
  });

  it("AC-PX63-02: aborts oversized IPinfo metadata without failing Muse health", async () => {
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: JSON.stringify({ ip: "203.0.113.4", country: "US", padding: "x".repeat(64 * 1024) }) },
    );
    const result = await accountManager().testProxy(proxy);
    expect(result.ok).toBe(true);
    expect(result.ip).toBeUndefined();
    expect(mockState.requests.find(({ url }) => url === "https://ipinfo.io/json")?.abort).toHaveBeenCalledOnce();
  });

  it("AC-PX63-02: a late response after timeout does not replace the next lookup", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    mockState.fixtures.push(
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.4","country":"US"}', hold: true },
      { statusCode: 200, body: "" },
      { statusCode: 200, body: '{"ip":"203.0.113.5","country":"CA"}' },
      { statusCode: 200, body: "" },
    );
    const current = accountManager();
    const first = current.testProxy(proxy);
    await vi.waitFor(() => expect(mockState.pendingResponses).toHaveLength(1));
    await vi.advanceTimersByTimeAsync(3_000);
    await expect(first).resolves.toMatchObject({ ok: true });
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ip: "203.0.113.5" });
    for (const respond of mockState.pendingResponses.splice(0)) respond();
    await expect(current.testProxy(proxy)).resolves.toMatchObject({ ip: "203.0.113.5", country: "CA" });
    expect(mockState.requests.filter(({ url }) => url === "https://ipinfo.io/json")).toHaveLength(2);
  });
});
