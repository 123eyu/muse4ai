import { afterEach, describe, expect, it } from "vitest";
import { blocksDirectEntry, DEAD_END_RULES, DIRECT_RULES, directChosen, isDirectProxy, proxyRulesFor } from "../src/shared/directConnection";
import { parseProxyList } from "../src/shared/proxyParse";
import { makeHarness, seedAccounts, type Harness } from "./helpers";
import type { FakeHttpChannel } from "../src/main/adapter/fakeGateway";

// Follow-up to the opt-in direct connection (PR #34): the route an account's session gets is one pure rule, and an
// account that loses its proxy — above all the direct entry — is put back on the dead end at once, not at the next start.

describe("direct connection — the route an account's session gets", () => {
  it("no proxy is the dead end; only the direct entry is direct; a real proxy is itself", () => {
    expect(proxyRulesFor(null)).toBe(DEAD_END_RULES);
    expect(proxyRulesFor(undefined)).toBe(DEAD_END_RULES);
    expect(DEAD_END_RULES).toBe("127.0.0.1:9");
    expect(proxyRulesFor({ scheme: "direct", host: "127.0.0.1", port: 9 })).toBe(DIRECT_RULES);
    expect(proxyRulesFor({ scheme: "http", host: "10.0.0.1", port: 8080 })).toBe("10.0.0.1:8080");
    expect(proxyRulesFor({ scheme: "https", host: "p.example.com", port: 443 })).toBe("https://p.example.com:443");
    expect(proxyRulesFor({ scheme: "socks5", host: "10.0.0.2", port: 1080 })).toBe("socks5://10.0.0.2:1080");
  });

  it("the address alone never means direct: an ordinary proxy stored at 127.0.0.1:9 stays a dead proxy", () => {
    for (const scheme of ["http", "https", "socks5", undefined]) {
      expect(proxyRulesFor({ scheme, host: "127.0.0.1", port: 9 })).not.toBe(DIRECT_RULES);
      expect(blocksDirectEntry({ scheme, host: "127.0.0.1", port: 9 })).toBe(true);
    }
    expect(blocksDirectEntry({ scheme: "direct", host: "127.0.0.1", port: 9 })).toBe(false);
    expect(blocksDirectEntry({ scheme: "http", host: "127.0.0.1", port: 8080 })).toBe(false);
  });

  it("a pasted list cannot create the entry: `direct://` lines are refused", () => {
    const parsed = parseProxyList("direct://127.0.0.1:9\ndirect://10.0.0.9:8080\n10.0.0.1:8080");
    expect(parsed.filter((r) => r.ok).map((r) => r.value?.scheme)).toEqual(["http"]);
    expect(parsed.filter((r) => !r.ok && !r.duplicate)).toHaveLength(2);
    expect(parsed.some((r) => (r.value?.scheme as string) === "direct")).toBe(false);
  });
});

describe("direct connection — losing the entry closes the route at once", () => {
  let h: Harness;
  afterEach(() => h?.close());
  const onDirect = (id: string) => directChosen(h.repo.getAccount(id), (pid) => h.repo.getProxy(pid));
  /** A harness with a direct channel per account, two accounts, and the first one switched to the direct entry. */
  const setup = async () => {
    h = makeHarness({ gw: () => ({}) });
    const [a, b] = await seedAccounts(h, ["Mây", "Gió"]);
    const d = await h.coord.addDirectProxy();
    await h.coord.setAccountProxy(a!, d.id);
    await h.coord.idle();
    expect(onDirect(a!)).toBe(true);
    // each account has an open channel socket, as after any HTTP job
    for (const id of [a!, b!]) h.channels.set(id, {} as FakeHttpChannel);
    h.routes.length = 0;
    return { a: a!, b: b!, d };
  };

  it("removing the entry: the account has no proxy, its session is re-routed and its channel is dropped; others are untouched", async () => {
    const { a, b, d } = await setup();
    h.coord.removeProxy(d.id);
    expect(h.repo.getAccount(a)!.proxyId).toBeNull();
    expect(onDirect(a)).toBe(false);
    expect(proxyRulesFor(null)).toBe(DEAD_END_RULES);
    expect(h.routes).toEqual([a]);
    expect(h.channels.has(a)).toBe(false);
    expect(h.channels.has(b)).toBe(true);
    expect(h.repo.listProxies().some((p) => isDirectProxy(p))).toBe(false);
  });

  it("removing it together with other proxies re-routes every account that lost one, each once", async () => {
    const { a, b, d } = await setup();
    const own = h.repo.getAccount(b)!.proxyId!;
    h.coord.removeProxies([d.id, own]);
    expect(h.repo.getAccount(a)!.proxyId).toBeNull();
    expect(h.repo.getAccount(b)!.proxyId).toBeNull();
    expect([...h.routes].sort()).toEqual([a, b].sort());
    expect(h.channels.size).toBe(0);
  });

  it("taking the entry off its accounts does the same, and the entry stays for a later choice", async () => {
    const { a, b, d } = await setup();
    h.coord.unassignProxy(d.id);
    expect(h.repo.getAccount(a)!.proxyId).toBeNull();
    expect(h.routes).toEqual([a]);
    expect(h.channels.has(a)).toBe(false);
    expect(h.channels.has(b)).toBe(true);
    expect(h.repo.getProxy(d.id)).toBeTruthy();
  });

  it("a pasted 127.0.0.1:9 never becomes a second entry or replaces it", async () => {
    const { d } = await setup();
    const r = h.coord.importProxies("127.0.0.1:9\nhttp://127.0.0.1:9");
    expect(r.added).toBe(0);
    expect(h.repo.listProxies().filter((p) => p.host === "127.0.0.1" && p.port === 9).map((p) => p.id)).toEqual([d.id]);
    expect(isDirectProxy(h.repo.getProxy(d.id))).toBe(true);
  });

  it("an ordinary proxy already at 127.0.0.1:9 is named as the reason, and no entry appears", async () => {
    h = makeHarness();
    h.coord.importProxies("127.0.0.1:9");
    await expect(h.coord.addDirectProxy()).rejects.toThrow("127.0.0.1:9");
    expect(h.repo.listProxies().some((p) => isDirectProxy(p))).toBe(false);
  });
});
