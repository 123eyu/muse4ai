import { OAuthService } from "../src/main/api/oauth/service";
import { OAuthStore } from "../src/main/api/oauth/store";
import { loadOrCreateKeyPair } from "../src/main/api/oauth/keys";
import { openDatabase } from "../src/main/db";
import path from "node:path";
import { sqlite } from "./helpers";
import { afterEach, expect, it } from "vitest";
import { grantedScopes, OAUTH_RESULTS_METADATA, opaque, pkceChallenge, scopeText } from "../src/shared/api/oauth";
import { makeHarness, seedAccounts, settle, type Harness } from "./helpers";
import { makeApi, mcpPost, type ApiRig } from "./apiHelpers";

let h: Harness;
let rig: ApiRig;
afterEach(async () => { await rig?.close(); if (h) { await h.coord.stop(); h.close(); } });

it("AC-OAC-01: grant is the chosen subset only; metadata is not a permission", () => {
  expect(grantedScopes(["read", "generate", "staff"], {})).toEqual(["read"]);
  expect(grantedScopes(["read", "generate", "staff"], { level: "generate" })).toEqual(["read", "generate"]);
  expect(grantedScopes(["read"], { level: "generate", staff: true })).toEqual(["read"]);
  expect(grantedScopes(["read", "generate", "staff"], { staff: true })).toEqual(["read", "generate", "staff"]);
  expect(scopeText(grantedScopes(["read"], { metadataOnly: true }))).toBe("read");
  expect(grantedScopes(["read"], { metadataOnly: true })).toContain(OAUTH_RESULTS_METADATA);
});

it("AC-OAC-01/02/03: real HTTP exchange, read-only refusal, ownership and refresh preserve choice", async () => {
  h = makeHarness(); await seedAccounts(h, ["Test"]); rig = await makeApi(h);
  const cb = "https://connector.test/cb";
  const reg = await rig.req("POST", "/oauth/register", { json: { client_name: "Choice test", redirect_uris: [cb] } });
  const v = opaque(32);
  const q = new URLSearchParams({ client_id: reg.json.client_id, redirect_uri: cb, scope: "read generate staff", code_challenge: pkceChallenge(v, "S256")!, code_challenge_method: "S256" });
  const page = await rig.req("GET", `/oauth/authorize?${q}`, { headers: { "accept-language": "en" } });
  expect(page.status).toBe(200);
  expect(page.body.toString()).toContain('name="grant_level" value="read" required>');
  expect(page.body.toString()).toContain('name="grant_metadata" value="1">');
  const p = rig.api.oauth.pending()[0];
  const form = (route: string, data: Record<string, string>) => rig.req("POST", route, { body: new URLSearchParams(data).toString(), headers: { "content-type": "application/x-www-form-urlencoded", origin: rig.base } });
  const approved = await form("/oauth/authorize", { authorization_id: p.id, pairing: p.pairing, decision: "approve", grant_level: "read", grant_metadata: "1" });
  const link = /id="continue" href="([^"]+)"/.exec(approved.body.toString())!;
  const code = new URL(link[1].replace(/&amp;/g, "&")).searchParams.get("code")!;
  const tok = await form("/oauth/token", { grant_type: "authorization_code", code, code_verifier: v, client_id: reg.json.client_id, redirect_uri: cb });
  expect(tok.status).toBe(200); expect(tok.json.scope).toBe("read");
  expect(rig.api.oauth.context(tok.json.access_token, rig.base)).toMatchObject({ scope: "read", metadataOnly: true });
  const denied = await mcpPost(rig, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "muse_generate", arguments: { kind: "image", prompt: "no work" } } }, { token: tok.json.access_token });
  expect(denied.json.result.isError).toBe(true);
  expect(denied.json.result.content[0].text).toBe("insufficient_scope.");
  expect(h.repo.queryJobs({}).total).toBe(0);
  // An existing principal creates a real job via REST; the new read-only principal cannot see it.
  const job = await rig.req("POST", "/v1/jobs", { token: rig.gen, json: { kind: "image", prompt: "owned by other" } });
  expect(job.status).toBe(202);
  const other = await rig.req("GET", `/v1/jobs/${job.json.jobs[0].id}`, { token: tok.json.access_token });
  expect(other.status).toBe(404);
  const refresh = await form("/oauth/token", { grant_type: "refresh_token", refresh_token: tok.json.refresh_token, scope: "read generate staff" });
  expect(refresh.json.scope).toBe("read");
  expect(rig.api.oauth.context(refresh.json.access_token, rig.base)).toMatchObject({ scope: "read", metadataOnly: true });
  expect(rig.api.oauth.clients()[0].metadataOnly).toBe(true);
  // A newly opened store and service see the same approval; no in-memory client preference is required.
  const reopened = openDatabase(sqlite, path.join(h.dir, "data", "muse.sqlite"), path.join(h.dir, "backups"));
  const fresh = new OAuthService({ store: new OAuthStore(reopened.db), keys: loadOrCreateKeyPair({get:k=>h.vault.get(k) ?? null, set:(k,v)=>{h.vault.set(k,v);}}), now:()=>h.clock.t, log:()=>undefined });
  expect(fresh.context(refresh.json.access_token, rig.base)).toMatchObject({scope:"read", metadataOnly:true});
  reopened.db.close();
  // Same owning app explicitly approves creating, still status-only: result polling omits URLs, REST retrieves bytes.
  await rig.req("GET", `/oauth/authorize?${q}`);
  const p2 = rig.api.oauth.pending()[0];
  const a2 = await form("/oauth/authorize", { authorization_id: p2.id, pairing: p2.pairing, decision: "approve", grant_level: "generate", grant_metadata: "1" });
  const l2 = /id="continue" href="([^"]+)"/.exec(a2.body.toString())!;
  const c2 = new URL(l2[1].replace(/&amp;/g, "&")).searchParams.get("code")!;
  const t2 = await form("/oauth/token", { grant_type: "authorization_code", code: c2, code_verifier: v, client_id: reg.json.client_id, redirect_uri: cb });
  expect(t2.json.scope).toBe("read generate");
  const own = await rig.req("POST", "/v1/jobs", { token: t2.json.access_token, json: { kind: "image", prompt: "own output" } });
  expect(own.status).toBe(202);
  await settle(h);
  const done = await rig.req("GET", `/v1/jobs/${own.json.jobs[0].id}`, { token: t2.json.access_token });
  expect(done.json.status).toBe("succeeded");
  const asset = done.json.outputs[0].asset_id;
  const bytes = await rig.req("GET", `/v1/assets/${asset}/content`, { token: t2.json.access_token });
  expect(bytes.status).toBe(200); expect(bytes.body.length).toBeGreaterThan(0);
  expect((await rig.req("GET", `/v1/assets/${asset}/content`, { token: rig.read })).status).toBe(404);
  const polled = await mcpPost(rig, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "muse_get_job", arguments: { job_id: own.json.jobs[0].id } } }, { token: t2.json.access_token });
  expect(polled.json.result.isError).toBe(false);
  expect(JSON.stringify(polled.json)).not.toContain(done.json.outputs[0].download_url);
  expect(JSON.stringify(polled.json)).not.toContain("own output");
  expect(polled.json.result.content).toHaveLength(1);
  const no = await mcpPost(rig, { jsonrpc: "2.0", id: 2, method: "ping" }, { token: null });
  expect(no.headers["www-authenticate"]).toContain('scope="read"');
}, 20_000);
