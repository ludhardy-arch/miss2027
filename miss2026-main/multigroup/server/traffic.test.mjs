import test from "node:test";
import assert from "node:assert/strict";
import {createTrafficLimiter,createWriteScheduler,trafficLane,TRAFFIC_LIMITS} from "./loadControl.mjs";
test("chat quota exhaustion leaves vote and admin quotas intact",()=>{
 let now=1;const t=createTrafficLimiter({clock:()=>now,limits:{...TRAFFIC_LIMITS,chat:100}});
 for(let i=0;i<100;i++)assert.equal(t.allow("chat","u"+i),true);
 assert.equal(t.allow("chat","extra"),false);
 for(let i=0;i<1500;i++){assert.equal(t.allow("vote","u"+i),true);assert.equal(t.allow("state","u"+i),true);}
 assert.equal(t.allow("admin","regie"),true);
 assert.equal(trafficLane("/admin/votes","POST",false),"registration");
 assert.equal(trafficLane("/admin/votes","POST",true),"admin");
 for(let i=1;i<12;i++)assert.equal(t.allow("vote","u0"),true);
 assert.equal(t.allow("vote","u0"),false);
 now+=60000;assert.equal(t.allow("chat","extra"),true);
});
test("queued admin then vote precede ordinary writes and chat",async()=>{
 const q=createWriteScheduler(),calls=[];let release;
 const first=q.run("chat",()=>new Promise(r=>{release=r;}));
 await Promise.resolve();
 const chat=q.run("chat",()=>calls.push("chat"));
 const normal=q.run("normal",()=>calls.push("normal"));
 const vote=q.run("vote",()=>calls.push("vote"));
 const admin=q.run("admin",()=>calls.push("admin"));
 release();await Promise.all([first,chat,normal,vote,admin]);
 assert.deepEqual(calls,["admin","vote","normal","chat"]);
});
test("expired queued work never executes",async()=>{
 const q=createWriteScheduler({waitMs:10});let release,executed=false;
 const first=q.run("normal",()=>new Promise(r=>{release=r;}));
 await Promise.resolve();
 const result=await q.run("chat",()=>{executed=true;});
 assert.equal(result.status,503);release();await first;assert.equal(executed,false);
});
