import test from "node:test";
import assert from "node:assert/strict";
import {createTrafficCounter,mergeTraffic,createTrafficArchive,FIVE,HOUR,DAY} from "./siteTraffic.mjs";
const id="a".repeat(32),id2="b".repeat(32);
test("anonymous visits count openings, not repeated pulses; expire active tabs",()=>{
 let now=Date.UTC(2026,10,30,10);
 const c=createTrafficCounter({clock:()=>now});
 assert.equal(c.accept(id,"open"),200);c.accept(id,"open");c.accept(id,"ping");c.accept(id2,"open");
 assert.equal(c.snapshot(null).active,2);assert.equal(Object.values(c.snapshot(null).five).reduce((a,b)=>a+b,0),2);
 now+=151000;assert.equal(c.snapshot(null).active,0);
 c.accept(id,"ping");assert.equal(c.snapshot(null).active,1);assert.equal(Object.values(c.snapshot(null).hour)[0],2);
 assert.equal(c.accept("bad","open"),400);
});
test("retention and aggregate merge",()=>{
 const now=Date.UTC(2026,10,30,10),old=mergeTraffic(null,{[now-2*DAY]:3,[now-FIVE]:2,[now-8*DAY]:50},now,now-2*DAY);
 const next=mergeTraffic(old,{[now-FIVE]:1,[now]:4},now,now);
 assert.equal(next.five[now-FIVE],3);assert.equal(next.five[now-2*DAY],undefined);
 assert.equal(next.hour[now-2*DAY],3);assert.equal(next.hour[now-8*DAY],undefined);
 assert.equal(next.hour[now],4);assert.equal(next.startedAt,now-2*DAY);
});
test("flush preserves aggregate history and does not duplicate already saved visits",async()=>{
 let now=Date.UTC(2026,10,30,10),data=null,fail=false;
 const ref={get:async()=>({val:()=>data}),transaction:async f=>{if(fail)throw Error();data=f(data);return {committed:true,snapshot:{val:()=>data}};}};
 const c=createTrafficArchive(ref,{clock:()=>now});
 c.accept(id,"open");fail=true;await c.flush();assert.equal((await c.snapshot()).archiveHealthy,false);
 fail=false;await c.flush();await c.flush();assert.equal((await c.snapshot()).five[now],1);
 const restarted=createTrafficArchive(ref,{clock:()=>now+FIVE});
 restarted.accept(id2,"open");await restarted.flush();assert.equal((await restarted.snapshot()).hour[now],2);
 assert.equal(Object.keys(data).sort().join(","),"five,hour,startedAt");
});
