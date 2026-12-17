import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { expect, it } from "vitest";
import { openDatabase, readSchemaVersion } from "../src/main/db";
import { Repo } from "../src/main/repo"; import { EmployeeStore } from "../src/main/employee/store"; import { sqlite } from "./helpers";
it("H53-04/05 upgrades v8 with backup, opt-in off, keeps prior tasks, labels and six-turn budget after reopen", () => {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"muse-v9-")); const file=path.join(dir,"store.sqlite"), backups=path.join(dir,"backups");
 const v8=openDatabase(sqlite,file,backups,{targetVersion:8});
 v8.db.prepare("INSERT INTO jobs(id,kind,mode,prompt,state,created_at,updated_at,rev) VALUES('j','chat','text','test','completed',1,1,1)").run();
 v8.db.close(); const v9=openDatabase(sqlite,file,backups); expect(v9.migratedFrom).toBe(8); expect(v9.backupPath).toBeTruthy();
 const old=new sqlite.DatabaseSync(v9.backupPath!,{readOnly:true}); expect(readSchemaVersion(old)).toBe(8); old.close();
 let repo=new Repo(v9.db); let store=new EmployeeStore(repo); const task=store.insertTask({employeeId:"e",employeeName:"Writer",employeeHandle:"writer",prompt:"animate",title:"animate"},1);
 expect(task).toMatchObject({autonomous:false,autoReplyCount:0});
 store.updateTask(task.seq,{autonomous:true,autoReplyCount:6},2); store.insertTurn(task.seq,"Continue",2,"autonomous");
 repo.updateJob("j",{choices:[{options:["Gentle spin"]}]},2); v9.db.close();
 const again=openDatabase(sqlite,file,backups); repo=new Repo(again.db);store=new EmployeeStore(repo);
 expect(repo.getJob("j")!.choices).toEqual([{options:["Gentle spin"]}]); expect(store.getTask(task.seq)).toMatchObject({autonomous:true,autoReplyCount:6}); expect(store.lastTurn(task.seq)!.origin).toBe("autonomous");
 again.db.close(); fs.rmSync(dir,{recursive:true,force:true});
});
