import { modernMeta } from "./apiHelpers";
import { describe, expect, it, vi } from "vitest";
import { McpHandler } from "../src/main/api/mcp";
import { ApiError } from "../src/shared/api/problem";
import type { ApiService } from "../src/main/api/service";
import type { StaffApi } from "../src/main/api/staff";
import { metadataOnly } from "../src/shared/api/metadataOnly";

const secret = "https://dummy.invalid/UNIQUE_PRIVATE_MARKER?sig=secret";
const asset = { asset_id: "a_123", kind: "image", bytes: 1234, sha256: "a".repeat(64), available: true, mime: "image/png", download_url: secret, filename: secret, name: secret };
const job = { id: "j_123", status: "succeeded", state: "done", version: 3, kind: "image", label: secret, prompt: secret, note: secret, error: { code: "oops", message: secret }, outputs: [asset], result: { text: secret, files: [asset] } };
const task = { ...job, employee: { id: "e_123", handle: "test", name: secret }, title: secret, result: { text: secret, files: [{ ...asset, name: secret }] }, turns: [{ message: secret }] };
const chain = { id: "c_123", status: "completed", version: 2, plan: { times: 2 }, steps_done: 2, max_steps: 3, steps: [{ step: 1, status: "succeeded", output: asset }], latest_output: asset, directive: secret, stop_reason: secret };
const thumbnail = vi.fn(async () => Buffer.from(secret));
const service = { getJob: async () => job, listJobs: () => ({ jobs: [job], next_cursor: "12" }), getChain: async () => chain, thumbnail } as unknown as ApiService;
const staff = { getTask: () => ({ task }), listTasks: () => ({ tasks: [task], next_before: "T-1" }), exportLink: () => ({ employee: task.employee, files: 2, download_url: secret, download_expires_at: secret }) } as unknown as StaffApi;
const handler = new McpHandler({ service, staff, version: "test", take: () => undefined });

it("AC-OAC-03: nested metadata retains checksums and IDs, never contents or filenames", () => {
  const r = metadataOnly({ job, task, chain });
  expect(JSON.stringify(r)).not.toContain("UNIQUE_PRIVATE_MARKER");
  expect(r).toMatchObject({ job: { id: "j_123", version: 3, outputs: [{ asset_id: "a_123", bytes: 1234, sha256: "a".repeat(64) }] }, task: { result: { files: [{ asset_id: "a_123" }] } }, chain: { version: 2 } });
});

for (const version of ["2025-03-26", "2025-11-25", "2026-07-28"]) {
  describe(version, () => {
    for (const [name, args] of [["muse_get_job", { job_id: "j_123" }], ["muse_list_jobs", {}], ["muse_get_extend", { chain_id: "c_123" }], ["task_get", { task: "T-1" }], ["task_list", {}], ["employee_export", { employee: "test" }]] as const) {
      it(`AC-OAC-03: ${name} has no private marker in any representation and never loads a thumbnail`, async () => {
        thumbnail.mockClear();
        const res = await handler.handle({ method: "POST", headers: { "content-type": "application/json", "mcp-protocol-version": version, ...(version === "2026-07-28" ? {"mcp-method":"tools/call", "mcp-name":name} : {}) }, body: Buffer.from(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args, ...(version === "2026-07-28" ? {_meta: modernMeta()} : {}) } })), ctx: { id: "oc_test", name: "test", scope: "staff", metadataOnly: true }, base: "http://localhost", signal: new AbortController().signal });
        const r = (res.json as { result: Record<string, unknown> }).result;
        expect(r.isError).toBe(false);
        expect(JSON.stringify(res.json)).not.toContain("UNIQUE_PRIVATE_MARKER");
        expect((r.content as unknown[]).length).toBe(1);
        expect(thumbnail).not.toHaveBeenCalled();
        expect("structuredContent" in r).toBe(version !== "2025-03-26");
      });
    }
    it("AC-OAC-03: raw API error is withheld", async () => {
      const bad = new McpHandler({ service: { getJob: async () => { throw new ApiError(404, "not_found", secret); } } as unknown as ApiService, version: "test", take: () => undefined });
      const r = await bad.handle({ method: "POST", headers: { "content-type": "application/json", "mcp-protocol-version": version, ...(version === "2026-07-28" ? {"mcp-method":"tools/call", "mcp-name":"muse_get_job"} : {}) }, body: Buffer.from(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "muse_get_job", arguments: { job_id: "j_123" }, ...(version === "2026-07-28" ? {_meta: modernMeta()} : {}) } })), ctx: { id: "oc_test", name: "test", scope: "read", metadataOnly: true }, base: "http://localhost", signal: new AbortController().signal });
      expect(JSON.stringify(r)).not.toContain("UNIQUE_PRIVATE_MARKER");
      expect(JSON.stringify(r)).toContain("not_found");
    });
  });
}

it("AC-OAC-03: protocol errors never echo private resource URI or unknown tool names, including batches", async () => {
  const res = await handler.handle({ method: "POST", headers: { "content-type": "application/json" }, body: Buffer.from(JSON.stringify([
    { jsonrpc: "2.0", id: 1, method: "resources/read", params: { uri: secret } },
    { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: secret } },
  ])), ctx: { id: "oc_test", name: "test", scope: "read", metadataOnly: true }, base: "http://localhost", signal: new AbortController().signal });
  expect(JSON.stringify(res.json)).not.toContain("UNIQUE_PRIVATE_MARKER");
  expect((res.json as unknown[]).length).toBe(2);
});
