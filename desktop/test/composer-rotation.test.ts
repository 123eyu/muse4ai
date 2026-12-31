import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VERIFIED_CAPABILITIES } from "../src/shared/capabilities";
import { NO_LOOSE_CHAT_NOTE, NO_MEDIA_ACCOUNT_NOTE } from "../src/shared/employee/accounts";
import type { EmployeeView } from "../src/shared/employee/types";
import type { Account, Snapshot } from "../src/shared/types";
import type { MenuItem } from "../src/renderer/components/Overlay";
import type { Draft } from "../src/renderer/lib/composer";
import type { UiState } from "../src/renderer/lib/store";

const view = vi.hoisted(() => ({ snap: {} as Snapshot, draft: {} as Draft }));

vi.mock("../src/renderer/lib/store", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/lib/store")>(),
  useUi: <T>(select: (s: UiState) => T): T => select({ snap: view.snap } as UiState),
}));
vi.mock("../src/renderer/lib/composer", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/lib/composer")>(),
  useDraft: () => view.draft,
}));
// Render the menu's real item text without a browser portal; the warning and send button are the real composer.
vi.mock("../src/renderer/components/Overlay", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/renderer/components/Overlay")>(),
  Menu: ({ label, items }: { label: string; items: MenuItem[] }): ReactNode =>
    createElement("div", { "data-menu": label }, items.map((item, i) => createElement("span", { key: i }, item.label, " ", item.detail))),
}));

import { Composer } from "../src/renderer/screens/Composer";

const account = (): Account => ({
  id: "account-a", alias: "Example", avatar: 0, state: "ready", stateNote: null, stateUntil: null,
  mediaWhenStaffed: false, quota: { readAt: Date.now(), usedPercent: 0 }, capabilities: { "video.text": true },
}) as Account;
const employee = (openTasks = 0): EmployeeView => ({ accountId: "account-a", openTasks, runningTasks: 0 }) as EmployeeView;
const render = () => renderToStaticMarkup(createElement(Composer));

beforeEach(() => {
  view.snap = { accounts: [account()], employees: [employee()], capabilities: VERIFIED_CAPABILITIES } as Snapshot;
  view.draft = { kind: "video", mode: "text", prompt: "An example scene", references: [], chatFiles: [], repeat: 1, accountPref: "auto", site: "muse", conversation: null, focusTick: 0 };
});

describe("composer automatic account reservations", () => {
  it("warns before submission despite a ready account with zero weekly usage, explains the menu, and still allows queueing", () => {
    const html = render();
    expect(html).toContain('role="status"');
    expect(html).toContain(NO_MEDIA_ACCOUNT_NOTE);
    expect(html).toContain("Dành riêng cho nhân viên — Tự động bỏ qua");
    expect(html).toContain("Mở Tài khoản");
    const send = html.match(/<button[^>]*aria-label="Gửi \(Enter\)"[^>]*>/)?.[0];
    expect(send).toBeDefined();
    expect(send).not.toMatch(/\sdisabled(?:=|\s|>)/);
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
    expect(html).toContain(NO_LOOSE_CHAT_NOTE);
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
