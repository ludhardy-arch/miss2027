import test from "node:test";import assert from "node:assert/strict";import {createAuthGate} from "./authGate.mjs";
test("same token concurrent lookups coalesce, expire and admin always rechecks",async()=>{
 let now=0,calls=0;
 const g=createAuthGate(async()=>({uid:String(++calls),exp:1000,firebase:{sign_in_provider:"anonymous"}}),{clock:()=>now});
 const a=await Promise.all(Array.from({length:100},()=>g.check("token")));
 assert.equal(calls,1);assert.ok(a.every(u=>u.uid==="1"));
 await g.check("token");assert.equal(calls,1);now=5001;await g.check("token");assert.equal(calls,2);
 await g.check("token",{admin:true});await g.check("token",{admin:true});assert.equal(calls,4);
});
test("bounded auth concurrency and reserved admin lane",async()=>{
 let release;const hold=new Promise(r=>release=r);
 const g=createAuthGate(async()=>{await hold;return {uid:"u",exp:1};},{maxActive:1});
 const one=g.check("a");await assert.rejects(g.check("b"),{status:503});
 const admin=g.check("c",{admin:true});release();await Promise.all([one,admin]);assert.equal(g.stats().active,0);
});
