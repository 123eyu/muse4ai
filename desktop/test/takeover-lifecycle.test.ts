import { afterEach, describe, expect, it } from "vitest";
import { makeHarness, seedAccounts, settle, job, textJob, type Harness } from "./helpers";

let h: Harness;
afterEach(() => h?.close());

const until = async (cond: () => boolean, ms = 3000) => {
  for (let t = 0; t < ms && !cond(); t += 10) await new Promise((r) => setTimeout(r, 10));
  expect(cond()).toBe(true);
};

/** The takeover bookkeeping lives in memory only: the tests read it the way the code keeps it. */
const inner = (hh: Harness) =>
  hh.coord as unknown as {
    leases: Map<string, { kind: string }>;
    pendingTakeover: Set<string>;
    takeoverSite: Map<string, string>;
    takeoverReturn: Map<string, { state: string; stateUntil: number | null; stateNote: string | null }>;
  };

describe("takeover hands the account back (R2)", () => {
  it("1. a ready account: ready again, exactly one session check, the queue resumes", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    await h.coord.checkSession(A);
    const checks = h.adapters.get(A)!.calls.session;
    h.coord.takeoverStart(A, "now");
    expect(h.repo.getAccount(A)!.state).toBe("takeover");
    const [id] = h.coord.createJobs(textJob("sau khi điều khiển", { accountPref: A }));
    await settle(h);
    expect(job(h, id).state).toBe("queued"); // nothing is sent while the account is under control
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("ready");
    expect(h.adapters.get(A)!.calls.session).toBe(checks + 1);
    await settle(h);
    expect(job(h, id).state).toBe("completed");
  });

  it("2. a pause during the takeover is refused and the takeover is untouched", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    h.coord.takeoverStart(A, "now");
    expect(() => h.coord.pauseAccount(A)).toThrow(/điều khiển/);
    expect(h.repo.getAccount(A)!.state).toBe("takeover");
    expect(inner(h).leases.get(A)?.kind).toBe("takeover");
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("ready");
  });

  it("3. an account paused before the takeover stays paused, without a session check", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    await h.coord.checkSession(A);
    const checks = h.adapters.get(A)!.calls.session;
    h.coord.pauseAccount(A);
    h.coord.takeoverStart(A, "now");
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("paused");
    expect(h.adapters.get(A)!.calls.session).toBe(checks);
    const [id] = h.coord.createJobs(textJob("không được gửi", { accountPref: A }));
    await settle(h);
    expect(job(h, id).state).toBe("queued");
  });

  it("4. a proxy that dies during the takeover: a real failed check, never a silent ready", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    const proxy = h.repo.getAccount(A)!.proxyId!;
    await h.coord.checkSession(A);
    const checks = h.adapters.get(A)!.calls.session;
    h.coord.takeoverStart(A, "now");
    h.fakeCfg(A).proxyDown = true; // the proxy stops answering while the user holds the account
    h.proxyTest.set(proxy, { ok: false, error: "không kết nối" });
    await h.coord.testProxy(proxy);
    expect(h.repo.getProxy(proxy)!.health).toBe("failed"); // the probe really ran
    expect(h.repo.getAccount(A)!.state).toBe("takeover"); // R147 never touches a controlled account
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("proxy_error"); // the hand-back check found it
    expect(h.adapters.get(A)!.calls.session).toBe(checks + 1); // and it is the only extra check
    expect(h.logs.some((l) => l.includes("session check failed"))).toBe(true);
  });

  it("5. an expired session at hand-back ends as needs_login and the queue waits", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    await h.coord.checkSession(A);
    h.fakeCfg(A).script = [{ phase: "session", error: "SESSION_EXPIRED" }];
    h.coord.takeoverStart(A, "now");
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("needs_login");
    const [id] = h.coord.createJobs(textJob("chờ đăng nhập", { accountPref: A }));
    await settle(h);
    expect(job(h, id).state).toBe("queued");
  });

  it("6. a quota limit carried into the takeover comes back with its reset time and note", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    const resetAt = h.clock.t + 60_000;
    h.repo.updateAccount(A, { state: "limit_reached", stateUntil: resetAt, stateNote: "hết hạn mức Muse" });
    h.coord.takeoverStart(A, "now");
    expect(h.repo.getAccount(A)!.state).toBe("takeover");
    await h.coord.takeoverEnd(A);
    const back = h.repo.getAccount(A)!;
    expect(back.state).toBe("limit_reached");
    expect(back.stateUntil).toBe(resetAt);
    expect(back.stateNote).toBe("hết hạn mức Muse");
    expect(h.adapters.get(A)).toBeUndefined(); // no session check on a state only the clock can lift
    const [id] = h.coord.createJobs(textJob("vượt hạn mức", { accountPref: A }));
    await settle(h);
    expect(job(h, id).state).toBe("queued");
  });

  it("7. removing the account during the takeover leaves no lease, marker or window behind", async () => {
    h = makeHarness({ cfg: () => ({ generateDelayMs: 4000 }) });
    const [A, B] = await seedAccounts(h, ["Mây", "Sương"]);

    h.coord.takeoverStart(A, "now");
    expect(inner(h).takeoverReturn.get(A)?.state).toBe("ready");
    expect((await h.coord.removeAccount(A, true)).removed).toBe(true);
    expect(h.repo.getAccount(A)).toBeNull();
    expect(inner(h).leases.has(A)).toBe(false);
    expect(inner(h).takeoverSite.has(A)).toBe(false);
    expect(inner(h).takeoverReturn.has(A)).toBe(false);
    expect(h.destroyed).toContain(A); // the takeover window died with the account
    await expect(h.coord.takeoverEnd(A)).rejects.toThrow(/không còn/i);

    // “After the current turn” queued behind a running turn dies with the account too.
    const [id] = h.coord.createJobs(textJob("lượt dài", { accountPref: B }));
    h.coord.runScheduler();
    await until(() => job(h, id).state === "generating");
    h.coord.takeoverStart(B, "afterCurrent");
    expect(inner(h).pendingTakeover.has(B)).toBe(true);
    await h.coord.removeAccount(B, true);
    expect(inner(h).pendingTakeover.has(B)).toBe(false);
    expect(inner(h).takeoverSite.has(B)).toBe(false);
    expect(inner(h).leases.has(B)).toBe(false);
  });

  it("8. a second takeover after the first leaves no stale pre-state to restore", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    h.coord.pauseAccount(A);
    h.coord.takeoverStart(A, "now");
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("paused"); // first hand-back: the pause is the truth
    h.coord.resumeAccount(A);
    await settle(h);
    expect(h.repo.getAccount(A)!.state).toBe("ready");
    h.coord.takeoverStart(A, "now");
    expect(inner(h).takeoverReturn.get(A)?.state).toBe("ready"); // not the stale “paused”
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe("ready");
  });

  it("9. a takeover window that fails to open leaves the account exactly as it was", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    h.coord.pauseAccount(A); // pre-takeover state with more than one field to give back
    const ui = (h.coord as unknown as { d: { ui: { showTakeover: (id: string) => void } } }).d.ui;
    const open = ui.showTakeover;
    ui.showTakeover = () => {
      throw new Error("no window");
    };
    try {
      expect(() => h.coord.takeoverStart(A, "now")).toThrow(/cửa sổ điều khiển/);
    } finally {
      ui.showTakeover = open;
    }
    expect(h.repo.getAccount(A)!.state).toBe("paused"); // rolled back, not stuck in takeover
    expect(inner(h).leases.has(A)).toBe(false);
    expect(inner(h).takeoverReturn.has(A)).toBe(false);
    expect(inner(h).takeoverSite.has(A)).toBe(false);
    expect(inner(h).pendingTakeover.has(A)).toBe(false);
    h.coord.resumeAccount(A); // and the account is still usable
    await settle(h);
    expect(h.repo.getAccount(A)!.state).toBe("ready");
  });

  it("10. pausing while a hand-over waits for the current turn cancels it for good", async () => {
    h = makeHarness({ cfg: () => ({ generateDelayMs: 300 }) });
    const [A] = await seedAccounts(h, ["Mây"]);
    const [id] = h.coord.createJobs(textJob("lượt đang chạy", { accountPref: A }));
    h.coord.runScheduler();
    await until(() => job(h, id).state === "generating");
    h.coord.takeoverStart(A, "afterCurrent");
    expect(inner(h).pendingTakeover.has(A)).toBe(true);
    h.coord.pauseAccount(A);
    expect(inner(h).pendingTakeover.has(A)).toBe(false);
    expect(h.repo.getAccount(A)!.stateNote).toBeNull(); // no note promising a hand-over that will not come
    await until(() => job(h, id).state === "completed");
    await settle(h);
    expect(h.repo.getAccount(A)!.state).toBe("paused"); // the finished turn did not enter takeover
    expect(inner(h).leases.has(A)).toBe(false);
  });

  it.each(["ready", "paused"] as const)("keeps ownership when hide fails, then retries Done back to %s (AC-C66-02)", async (state) => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    if (state === "paused") h.coord.pauseAccount(A);
    h.coord.takeoverStart(A, "now");
    const ui = (h.coord as unknown as { d: { ui: { hideTakeover: (id: string) => void } } }).d.ui;
    const hide = ui.hideTakeover;
    ui.hideTakeover = () => { throw new Error("hide failed"); };
    try {
      await expect(h.coord.takeoverEnd(A)).rejects.toThrow("hide failed");
      expect(h.repo.getAccount(A)!.state).toBe("takeover");
      expect(inner(h).leases.get(A)?.kind).toBe("takeover");
      expect(inner(h).takeoverReturn.get(A)?.state).toBe(state);
      const [id] = h.coord.createJobs(textJob("không gửi khi còn điều khiển", { accountPref: A }));
      await settle(h);
      expect(job(h, id).state).toBe("queued");
    } finally {
      ui.hideTakeover = hide;
    }
    await h.coord.takeoverEnd(A);
    expect(h.repo.getAccount(A)!.state).toBe(state);
    expect(inner(h).leases.has(A)).toBe(false);
    expect(inner(h).takeoverReturn.has(A)).toBe(false);
  });

  it("a removed account cleans takeover markers even when hiding fails (AC-C66-02)", async () => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    h.coord.takeoverStart(A, "now");
    h.repo.deleteAccount(A);
    const ui = (h.coord as unknown as { d: { ui: { hideTakeover: (id: string) => void } } }).d.ui;
    ui.hideTakeover = () => { throw new Error("already destroyed"); };
    await expect(h.coord.takeoverEnd(A)).rejects.toThrow(/không còn/i);
    expect(inner(h).leases.has(A)).toBe(false);
    expect(inner(h).takeoverReturn.has(A)).toBe(false);
    expect(inner(h).takeoverSite.has(A)).toBe(false);
    expect(inner(h).pendingTakeover.has(A)).toBe(false);
  });

  it.each(["before", "during"] as const)("keeps a cooldown set %s takeover until its clock releases it (AC-C66-02)", async (when) => {
    h = makeHarness();
    const [A] = await seedAccounts(h, ["Mây"]);
    const resetAt = h.clock.t + 60_000;
    const cooldown = { state: "cooling_down" as const, stateUntil: resetAt, stateNote: "nghỉ sau lỗi" };
    if (when === "before") h.repo.updateAccount(A, cooldown);
    h.coord.takeoverStart(A, "now");
    if (when === "during") h.repo.updateAccount(A, cooldown);
    await h.coord.takeoverEnd(A);
    const back = h.repo.getAccount(A)!;
    expect(back.state).toBe("cooling_down");
    expect(back.stateUntil).toBe(resetAt);
    expect(back.stateNote).toBe("nghỉ sau lỗi");
    expect(h.adapters.get(A)).toBeUndefined();
    const [id] = h.coord.createJobs(textJob("chờ hết thời gian nghỉ", { accountPref: A }));
    await settle(h);
    expect(job(h, id).state).toBe("queued");
    h.clock.t = resetAt;
    await h.coord.tick();
    await settle(h);
    expect(job(h, id).state).toBe("completed");
  });
});
