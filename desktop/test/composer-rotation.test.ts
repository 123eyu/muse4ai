import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VERIFIED_CAPABILITIES } from "../src/shared/capabilities";
import { NO_MEDIA_ACCOUNT_NOTE } from "../src/shared/employee/accounts";
import type { EmployeeView } from "../src/shared/employee/types";
import type { Account, Snapshot } from "../src/shared/types";
import type { MenuItem } from "../src/renderer/components/Overlay";
import type { ButtonProps } from "../src/renderer/components/ui";
import type { Draft } from "../src/renderer/lib/composer";
import type { JobItem } from "../src/renderer/lib/jobs";
import type { UiState } from "../src/renderer/lib/store";

const view = vi.hoisted(() => ({
  snap: {} as Snapshot, draft: {} as Draft,
  menus: [] as { label: string; items: MenuItem[] }[],
  buttons: [] as { label: ReactNode; click: () => void }[],
}));

vi.mock("../src/renderer/lib/store", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/lib/store")>(),
  useUi: <T>(select: (s: UiState) => T): T => select({ snap: view.snap } as UiState),
}));
vi.mock("../src/renderer/lib/composer", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/lib/composer")>(),
  useDraft: () => view.draft,
  setDraft: vi.fn((patch: Partial<Draft>) => { view.draft = { ...view.draft, ...patch }; }),
}));
vi.mock("../src/renderer/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/lib/api")>(),
  act: vi.fn(async () => true),
  call: vi.fn(),
}));
vi.mock("../src/renderer/components/ui", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/renderer/components/ui")>();
  return { ...original, Button: (props: ButtonProps) => {
    view.buttons.push({ label: props.children, click: () => props.onClick?.({} as never) });
    return createElement(original.Button, props);
  } };
});
// Render the menu's real item text without a browser portal; the warning and send button are the real composer.
vi.mock("../src/renderer/components/Overlay", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/components/Overlay")>(),
  Menu: ({ label, items }: { label: string; items: MenuItem[] }): ReactNode => {
    view.menus.push({ label, items });
    return createElement("div", { "data-menu": label }, items.map((item, i) => createElement("span", { key: i }, item.label, " ", item.detail)));
  },
}));

import { Composer } from "../src/renderer/screens/Composer";
import { JobCard } from "../src/renderer/screens/JobCard";
import { act, call } from "../src/renderer/lib/api";
import { setDraft } from "../src/renderer/lib/composer";

const account = (): Account => ({
  id: "account-a", alias: "Example", avatar: 0, state: "ready", stateNote: null, stateUntil: null,
  mediaWhenStaffed: false, quota: { readAt: Date.now(), usedPercent: 0 }, capabilities: { "video.text": true },
}) as Account;
const employee = (openTasks = 0): EmployeeView => ({ accountId: "account-a", openTasks, runningTasks: 0 }) as EmployeeView;
const render = () => renderToStaticMarkup(createElement(Composer));
const readyButBlocked = "Có tài khoản sẵn sàng nhưng Tự động chưa thể bắt đầu.";

beforeEach(() => {
  vi.clearAllMocks();
  view.menus = [];
  view.buttons = [];
  view.snap = { accounts: [account()], employees: [employee()], capabilities: VERIFIED_CAPABILITIES } as Snapshot;
  view.draft = { kind: "video", mode: "text", prompt: "An example scene", references: [], chatFiles: [], repeat: 1, accountPref: "auto", site: "muse", conversation: null, focusTick: 0 };
});

describe("composer automatic account reservations", () => {
  it("warns before submission despite a ready account with zero weekly usage, explains the menu, and still allows queueing", () => {
    const html = render();
    expect(html).toContain('role="status"');
    expect(html).toContain(readyButBlocked);
    expect(html).toContain("Lượt sẽ chờ cho tới khi có tài khoản được phép nhận việc tự động.");
    expect(html).toContain("Dành riêng cho nhân viên — Tự động bỏ qua");
    expect(html).toContain("Mở Tài khoản");
    const send = html.match(/<button[^>]*aria-label="Gửi \(Enter\)"[^>]*>/)?.[0];
    expect(send).toBeDefined();
    expect(send).not.toMatch(/\sdisabled(?:=|\s|>)/);
  });

  it("keeps explaining the blocked ready account when an unrelated loose account is paused", () => {
    view.snap.accounts.push({ ...account(), id: "paused-loose", state: "paused" });
    const html = render();
    expect(html).toContain('role="status"');
    expect(html).toContain(readyButBlocked);
  });

  it("lets the user select the named ready account directly without submitting or changing employee settings", () => {
    render();
    expect(setDraft).not.toHaveBeenCalled();
    const select = view.buttons.find((b) => b.label === "Chọn Example");
    expect(select).toBeDefined();
    select!.click();
    expect(setDraft).toHaveBeenCalledExactlyOnceWith({ accountPref: "account-a" });
    expect(act).not.toHaveBeenCalled();
    expect(call).not.toHaveBeenCalled();
    expect(render()).not.toContain('role="status"');
    expect(view.snap.accounts[0].mediaWhenStaffed).toBe(false);
  });

  it("does not claim an account is ready when all accounts are paused", () => {
    view.snap.accounts[0].state = "paused";
    const html = render();
    expect(html).toContain("Chưa có tài khoản sẵn sàng — lượt sẽ chờ trong hàng");
    expect(html).not.toContain(readyButBlocked);
  });

  it("clears the warning when media rotation is enabled and the employee has no open tasks", () => {
    view.snap.accounts[0].mediaWhenStaffed = true;
    expect(render()).not.toContain('role="status"');
  });

  it.each(["queued", "waiting_account"] as const)("keeps the warning for an employee task in %s even with no running tasks", (state) => {
    view.snap.accounts[0].mediaWhenStaffed = true;
    view.snap.employees![0] = { ...employee(1), currentTask: { code: "V-0001", title: "Example", state } };
    const html = render();
    expect(html).toContain('role="status"');
    expect(html).toContain("Nhân viên còn việc chưa xong — Tự động tạm bỏ qua");
  });

  it("does not show an automatic reservation warning when the account is selected explicitly", () => {
    view.draft.accountPref = "account-a";
    expect(render()).not.toContain('role="status"');
  });

  it("does not show an automatic reservation warning for a conversation bound to its owner", () => {
    view.draft.kind = "chat";
    view.draft.conversation = { id: "conversation-a", accountId: "account-a", alias: "Example" };
    expect(render()).not.toContain('role="status"');
  });

  it("warns that automatic Chat excludes employee accounts even with media enabled", () => {
    view.snap.accounts[0].mediaWhenStaffed = true;
    view.draft.kind = "chat";
    const html = render();
    expect(html).toContain('role="status"');
    expect(html).toContain("Tài khoản của nhân viên — Hỏi đáp tự động bỏ qua");
    expect(html).not.toContain("Chọn đích danh tài khoản hoặc kiểm tra tuỳ chọn tạo ảnh/video");
  });

  it("updates from the snapshot when an account becomes loose, while retaining the individual reason for reserved accounts", () => {
    expect(render()).toContain('role="status"');
    view.snap.accounts = [...view.snap.accounts, { ...account(), id: "loose", alias: "Another example" }];
    const mixed = render();
    expect(mixed).not.toContain('role="status"');
    expect(mixed).toContain("Dành riêng cho nhân viên — Tự động bỏ qua");
    view.snap.employees = [];
    expect(render()).not.toContain("Dành riêng cho nhân viên — Tự động bỏ qua");
  });
});

const queuedJob = (patch: Partial<JobItem> = {}): JobItem => ({
  id: "job-a", prompt: "An example scene", kind: "video", mode: "text", site: "muse", operation: "generate",
  state: "queued", accountPref: "auto", boundAccountId: null, errorMessage: NO_MEDIA_ACCOUNT_NOTE, errorClass: null,
  assets: [], referenceIds: [], clientRequestId: null, apiKeyId: null, createdAt: Date.UTC(2026, 11, 1), startedAt: null,
  ...patch,
}) as JobItem;
const renderJob = (patch: Partial<JobItem> = {}) => renderToStaticMarkup(createElement(JobCard, { job: queuedJob(patch), account: null }));

describe("a queued Auto job with reserved ready accounts", () => {
  it("shows the cause and recovery controls on the Studio card without requiring task details", () => {
    const html = renderJob();
    expect(html).toContain('role="status"');
    expect(html).toContain(readyButBlocked);
    expect(html).toContain(NO_MEDIA_ACCOUNT_NOTE);
    expect(html).toContain("Mở Tài khoản");
    expect(view.menus.find((m) => m.label === "Đổi tài khoản")).toBeDefined();
  });

  it("switches the existing queued job to the user's chosen account without creating another job", () => {
    renderJob();
    expect(act).not.toHaveBeenCalled();
    const switcher = view.menus.find((m) => m.label === "Đổi tài khoản");
    const choice = switcher?.items.find((item) => item.label === "Example");
    expect(choice).toBeDefined();
    choice!.onSelect!();
    expect(act).toHaveBeenCalledExactlyOnceWith("job.changeAccount", { jobId: "job-a", accountPref: "account-a" });
    expect(call).not.toHaveBeenCalled();
  });

  it.each([
    { accountPref: "account-a" },
    { boundAccountId: "account-a" },
    { state: "generating" as const },
    { errorMessage: null },
  ])("does not offer this automatic-assignment recovery for %o", (patch) => {
    const html = renderJob(patch);
    expect(html).not.toContain('role="status"');
    expect(view.menus.some((m) => m.label === "Đổi tài khoản")).toBe(false);
  });
});
