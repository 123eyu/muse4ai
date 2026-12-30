import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import { opaque, pkceChallenge } from "../src/shared/api/oauth";
import { freePort } from "../src/main/api/tunnel";
import { makeApi, type ApiRig } from "./apiHelpers";
import { makeHarness, type Harness } from "./helpers";
let h: Harness;
let rig: ApiRig;
let server: http.Server;
afterEach(async () => { await rig?.close(); server?.close(); if(h) { await h.coord.stop(); h.close(); } });
for (const choice of ["read", "generate"]) {
  it.skipIf(process.env.MUSE_REAL_CHROMIUM !== "1")(`AC-OAC-04: Chromium chooses ${choice} and status-only, exchanges code, preserves chosen scope`, async () => {
    h = makeHarness(); rig = await makeApi(h);
    const port = await freePort();
    server = http.createServer((_req, res) => { res.writeHead(200, {"content-type":"text/plain"}); res.end("connected"); });
    await new Promise<void>(r => server.listen(port, "127.0.0.1", r));
    const cb = `http://127.0.0.1:${port}/cb`;
    const reg = await rig.req("POST", "/oauth/register", {json:{client_name:"Chromium choice",redirect_uris:[cb]}});
    const v = opaque(32);
    const q = new URLSearchParams({client_id: reg.json.client_id, redirect_uri:cb, scope:"read generate staff", code_challenge:pkceChallenge(v,"S256")!, code_challenge_method:"S256"});
    const dir = `/tmp/browser/oauth-choice-${choice}`; fs.mkdirSync(dir,{recursive:true});
    fs.copyFileSync(path.join(__dirname,"../e2e/oauth_choice_chromium.py"),`${dir}/check.py`);
    const out = await new Promise<{ final:string }>((resolve,reject) => {
      const py = spawn("python3",[`${dir}/check.py`,`${rig.base}/oauth/authorize?${q}`,choice]);
      let text="", err="";
      py.stdout.on("data", (d:Buffer)=> { text+=d.toString(); if(text.includes("READY\n") && !py.stdin.writableEnded) py.stdin.end(`${rig.api.oauth.pending()[0].pairing}\n`); });
      py.stderr.on("data",(d:Buffer)=>err+=d.toString());
      py.on("close", code=> { const line=text.split("\n").find(l=>l.startsWith("{")); if(code!==0 || !line) reject(new Error(err+text)); else resolve(JSON.parse(line)); });
    });
    const code = new URL(out.final).searchParams.get("code")!;
    const token = await rig.req("POST","/oauth/token",{body:new URLSearchParams({grant_type:"authorization_code",code,code_verifier:v,client_id:reg.json.client_id,redirect_uri:cb}).toString(),headers:{"content-type":"application/x-www-form-urlencoded"}});
    expect(token.status).toBe(200);
    expect(token.json.scope).toBe(choice === "read" ? "read" : "read generate");
    expect(rig.api.oauth.context(token.json.access_token, rig.base)).toMatchObject({scope:choice,metadataOnly:true});
  }, 45_000);
}
