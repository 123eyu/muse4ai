// Build 6.2 AC-OAC-03 — what an MCP result is reduced to for a connected app the user set to "status only".
// Pure. The rule is an allow-list, so a field added to a job, a task or an employee later is withheld until it is
// named here: only named metadata fields and containers pass; a string also needs a bounded format and
// only when it looks like an identifier, a state word, a date or a media type — never a link, a file name, a prompt,
// an answer or an error text.

/** Names whose string value is an identifier, a state, a date or a checksum. */
const STRING_KEYS = new Set([
  "id",
  "job_id",
  "chain_id",
  "asset_id",
  "source_asset_id",
  "status",
  "state",
  "kind",
  "mode",
  "operation",
  "site",
  "mime",
  "sha256",
  "code",
  "scope",
  "service",
  "version",
  "created_at",
  "updated_at",
  "completed_at",
  "started_at",
  "ended_at",
  "next_cursor",
  "next_before",
]);

/** Numeric/boolean metadata and result envelopes: future fields are withheld by default. */
const VALUE_KEYS = new Set(["bytes", "width", "height", "duration_ms", "available", "version", "step", "steps_done", "max_steps", "times", "target_seconds", "replayed", "timed_out", "needs_human", "turn_count", "auto_reply_count", "autonomous", "files", "size", "changed", "changed_files", "open_tasks", "running_tasks", "has_account", "unfinished_jobs", "total", "ready", "busy", "waiting", "needs_user", "paused", "status", "retry_after"]);
const CONTAINERS = new Set(["job", "jobs", "task", "tasks", "chain", "chains", "steps", "outputs", "output", "latest_output", "result", "files", "file", "employee", "employees", "error", "key", "accounts", "items", "snapshots", "swap", "swaps"]);

const WORD = /^[A-Za-z0-9_.:+-]{1,128}$/;
const MEDIA_TYPE = /^[a-z0-9.+-]{1,60}\/[a-z0-9.+-]{1,60}$/;
const FIELD = /^[a-z][a-z0-9_]{0,47}$/;

function safeString(key: string, v: string): boolean {
  if (!STRING_KEYS.has(key)) return false;
  return key === "mime" ? MEDIA_TYPE.test(v) : WORD.test(v);
}

function reduce(key: string, v: unknown, depth: number): unknown {
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") return safeString(key, v) ? v : undefined;
  if (depth > 12 || typeof v !== "object") return undefined;
  if (Array.isArray(v)) {
    const items = v.map((x) => reduce(key, x, depth + 1)).filter((x) => x !== undefined);
    // a list of bare strings (warnings, actions, file names) is content, not status
    return items.filter((x) => typeof x !== "string");
  }
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (!FIELD.test(k) || (!STRING_KEYS.has(k) && !VALUE_KEYS.has(k) && !CONTAINERS.has(k))) continue;
    const r = reduce(k, val, depth + 1);
    if (r !== undefined) out[k] = r;
  }
  return out;
}

/** The status-only view of a tool's data. */
export function metadataOnly(data: Record<string, unknown>): Record<string, unknown> {
  return reduce("", data, 0) as Record<string, unknown>;
}

/** Said at the top of every status-only result, so the model knows why the rest is absent and where it is. */
export const METADATA_ONLY_NOTE =
  "Status-only connection: the user chose to keep contents, file names and download links out of MCP results. Files stay available to the owner through the app and the authenticated REST endpoint GET /v1/assets/{asset_id}/content.";
