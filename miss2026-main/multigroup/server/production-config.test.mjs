import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("production configuration is isolated and diagnostics are not mounted",()=>{const s=read("./server.mjs");assert.match(s,/const PROJECT="miss2027"/);assert.match(s,/FIREBASE_PRODUCTION_SERVICE_ACCOUNT_JSON/);assert.match(s,/PRODUCTION_ADMIN_UID/);assert.doesNotMatch(s,/miss2027-test|createLoad50|createLoad99/);assert.match(s,/ENABLE_PRODUCTION_REGISTRATION==="true"/);});
test("candidate production rules deny root and client vote writes",()=>{const r=JSON.parse(read("../database.rules.production-template.json")).rules;assert.equal(r[".read"],false);assert.equal(r[".write"],false);assert.equal(r.events,undefined);assert.equal(r.rooms.miss2027.votesOpen[".write"],undefined);assert.equal(r.rooms.miss2027.connectionsOpen[".write"],undefined);assert.match(r.rooms.miss2027.demoEnabled[".write"],/Hqyr25SZ8ghNEs2m1GhanL6jC232/);});
