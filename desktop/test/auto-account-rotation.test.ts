import { describe, expect, it } from "vitest";
import { autoAccountRotation, NO_LOOSE_CHAT_NOTE, NO_MEDIA_ACCOUNT_NOTE, rotationWaitNote } from "../src/shared/employee/accounts";

const account = { id: "account-a", mediaWhenStaffed: false };

describe("the composer's view of automatic account rotation", () => {
  it("explains why a ready employee account with media disabled is skipped", () => {
    const rotation = autoAccountRotation("video", [account], [{ accountId: account.id, openTasks: 0 }]);
    expect(rotation).toEqual([{ id: account.id, autoWork: "none", note: "Dành riêng cho nhân viên — Tự động bỏ qua" }]);
    expect(rotationWaitNote("video", rotation)).toBe(NO_MEDIA_ACCOUNT_NOTE);
  });

  it("lets an idle employee account with media enabled join image/video rotation, but not automatic chat", () => {
    const a = { ...account, mediaWhenStaffed: true };
    const employees = [{ accountId: a.id, openTasks: 0 }];
    for (const kind of ["image", "video"] as const) {
      const rotation = autoAccountRotation(kind, [a], employees);
      expect(rotation).toEqual([{ id: a.id, autoWork: "media", note: null }]);
      expect(rotationWaitNote(kind, rotation)).toBeNull();
    }
    const chat = autoAccountRotation("chat", [a], employees);
    expect(chat[0].note).toBe("Tài khoản của nhân viên — Hỏi đáp tự động bỏ qua");
    expect(rotationWaitNote("chat", chat)).toBe(NO_LOOSE_CHAT_NOTE);
  });

  it("uses every open task, including ones not currently running, to explain a temporary reservation", () => {
    const rotation = autoAccountRotation("video", [{ ...account, mediaWhenStaffed: true }], [{ accountId: account.id, openTasks: 1 }]);
    expect(rotation[0]).toMatchObject({ autoWork: "none", note: "Nhân viên còn việc chưa xong — Tự động tạm bỏ qua" });
  });

  it("always includes loose accounts, ignores detached employees, and gives no reservation warning with an empty roster", () => {
    const rotation = autoAccountRotation("video", [account], [{ accountId: null, openTasks: 1 }]);
    expect(rotation).toEqual([{ id: account.id, autoWork: "all", note: null }]);
    expect(rotationWaitNote("video", rotation)).toBeNull();
    expect(rotationWaitNote("video", autoAccountRotation("video", [], []))).toBeNull();
  });

  it("does not claim every account is reserved when a loose account remains", () => {
    const rotation = autoAccountRotation("video", [account, { id: "loose", mediaWhenStaffed: false }], [{ accountId: account.id, openTasks: 0 }]);
    expect(rotationWaitNote("video", rotation)).toBeNull();
    expect(rotation[0].note).not.toBeNull();
    expect(rotation[1].note).toBeNull();
  });
});
