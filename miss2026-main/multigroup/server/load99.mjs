// Owner-authorized, one-shot, 99 synthetic players. Dedicated TEST project only.
// The HTTP path is inert except during this run; a random process-local secret
// is never transmitted to browsers, stored in Firebase or written to logs.
import {randomBytes,timingSafeEqual} from "node:crypto";
import {performance} from "node:perf_hooks";
import {createReadCache,createVoteQueue,createWriteScheduler,createTrafficLimiter} from "./loadControl.mjs";
import {conditionalWrite} from "./conditional.mjs";
import {registerPublic,membershipView} from "./registration.mjs";
import {enterGame,castVote,gameView,setVoteOpening,advanceRound,publishFinal} from "./game.mjs";
import {chatAction,chatView} from "./chat.mjs";
import {CANDIDATES} from "../../src/data/candidates.js";

const ROOT="_loadDiagnostics/miss2027-99-20261129-v1";
const N=99,MAX_BYTES=8*1024*1024,MAX_DB_OPS=220,MAX_HTTP=1200,MAX_MS=180000;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const bytes=v=>Buffer.byteLength(JSON.stringify(v??null));
const percentile=(arr,p)=>arr.length?Math.round([...arr].sort((a,b)=>a-b)[Math.ceil(arr.length*p)-1]):null;
const err=(status,error)=>({status,body:{error}});
const ok=body=>({status:200,body});
const ids=CANDIDATES.map(c=>c.id),first=ids.slice(0,12),five=first.slice(0,5);
const uid=i=>"load99-player-"+i;
const gameId="load99-20261129";
export function createLoad99({access,baseURL,enabled,ready}){
 let active=null;
 function reply(res,status,body){res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(body));}
 function authorized(req,secret){
  const h=req.headers["x-load99-key"];
  return typeof h==="string"&&h.length===secret.length&&timingSafeEqual(Buffer.from(h),Buffer.from(secret));
 }
 async function handle(req,res){
  const run=active;
  if(!run||!authorized(req,run.secret)||req.method!=="POST")return reply(res,404,{error:"not_found"});
  if(run.stopped||Date.now()>run.deadline||run.http>=MAX_HTTP)return reply(res,503,{error:"load_cap"});
  run.http++;
  let b;
  try{
   const chunks=[];let size=0;
   for await(const c of req){size+=c.length;if(size>512)return reply(res,413,{error:"load_payload"});chunks.push(c);}
   b=JSON.parse(Buffer.concat(chunks).toString());
   if(!b||typeof b!=="object"||Array.isArray(b))return reply(res,400,{error:"load_payload"});
   if(b.action==="probe")return reply(res,200,{ready:true});
   if(!Number.isInteger(b.i)||b.i<0||b.i>=N)return reply(res,400,{error:"load_identity"});
   const result=await run.operation(b.action,b.i,b.tour);
   return reply(res,result.status,result.body);
  }catch(e){return reply(res,503,{error:e?.message==="load_cap"?"load_cap":"load_operation_failed"});}
 }
 async function runOnce(){
  if(!enabled)return;
  // Wait for the existing Firebase readiness checks, without restarting or
  // creating real Auth users. The persistent claim prevents deploy/restart repeats.
  for(let i=0;i<40&&!ready();i++)await delay(1000);
  if(!ready()){console.log("LOAD99_SKIPPED firebase_not_ready");return;}
  let marker,scoped;
  try{
   marker=await access(ROOT+"/claim");
   const claim=await marker.read();
   if(claim.state!==null){console.log("LOAD99_ALREADY_ATTEMPTED "+JSON.stringify({status:claim.state?.status||"unknown"}));return;}
   const got=await marker.write({status:"running",at:Date.now()},claim.etag);
   if(!got.ok)return;
   scoped=await access(ROOT+"/data");
  }catch{console.log("LOAD99_SKIPPED claim_failed");return;}
  const started=Date.now(),stats={dbReads:0,dbWrites:0,downloadedBytes:0,uploadedBytes:0,conflicts:0,http:0};
  const stages=[],results={registered:0,entered:0,votes:0,ranked:0,messages:0},durations=[];
  const run={secret:randomBytes(32).toString("hex"),deadline:started+MAX_MS,http:0,stopped:false,operation:null};
  active=run;
  const cap=()=>{
   if(run.stopped||Date.now()>run.deadline||stats.dbReads+stats.dbWrites>=MAX_DB_OPS||stats.downloadedBytes+stats.uploadedBytes>=MAX_BYTES-131072){run.stopped=true;throw Error("load_cap");}
  };
  const read=async()=>{cap();stats.dbReads++;const out=await scoped.read();stats.downloadedBytes+=bytes(out.state);return out;};
  const write=async(state,etag)=>{cap();const size=bytes(state);if(size>131072||stats.downloadedBytes+stats.uploadedBytes+2*size>MAX_BYTES){run.stopped=true;throw Error("load_cap");}
   stats.dbWrites++;stats.uploadedBytes+=size;const out=await scoped.write(state,etag);if(out.ok)stats.downloadedBytes+=bytes(out.state);else stats.conflicts++;return out;};
  const cache=createReadCache(async()=>(await read()).state),scheduler=createWriteScheduler(),traffic=createTrafficLimiter();
  const change=(operation,priority="normal")=>scheduler.run(priority,async()=>{cache.invalidate();try{return await conditionalWrite({read,write,operation,attempts:3});}finally{cache.invalidate();}});
  const entries=createVoteQueue(op=>change(op)),votes=createVoteQueue(op=>change(op,"vote")),chat=createVoteQueue(op=>change(op,"chat"),{maxBatch:32,maxPending:100});
  run.operation=async(action,i,tour)=>{
   const u=uid(i),now=Date.now(),lane=action==="vote"?"vote":action.startsWith("chat")?"chat":action==="state"?"state":"registration";
   if(!traffic.allow(lane,u))return err(429,"too_many_requests");
   if(action==="register")return entries.enqueue(root=>registerPublic(root,{uid:u,pseudo:"Load99-"+i,now}));
   if(action==="enter")return entries.enqueue(root=>enterGame(root,{uid:u,now}));
   if(action==="vote"){
    if(![1,2,3].includes(tour))return err(400,"invalid_tour");
    const selection=tour===1?first:five;
    return votes.enqueue(root=>castVote(root,{uid:u,gameId,tour,selection,favorite:first[0],now}));
   }
   if(action==="state"){const v=gameView(await cache.get(),u);return v.code?err(403,v.code):ok(v.result);}
   if(action==="chatRead"){
    const root=await cache.get(),group=membershipView(root?.events?.miss2027?.registration,u);
    if(!group)return err(403,"no_group");
    const v=chatView(root,{uid:u,groupId:group.id});return v.code?err(403,v.code):ok(v.result);
   }
   if(action==="chatSend"&&i<10)return chat.enqueue(root=>{const group=membershipView(root?.events?.miss2027?.registration,u);return group?chatAction(root,{uid:u,groupId:group.id,text:"Message fictif "+i,id:"load99-msg-"+i,now}):{code:"no_group"};});
   return err(400,"invalid_action");
  };
  async function call(action,i=0,tour){
   const t=performance.now();
   try{
    const response=await fetch(baseURL+"/_load99",{method:"POST",headers:{"Content-Type":"application/json","X-Load99-Key":run.secret},body:JSON.stringify({action,i,tour}),signal:AbortSignal.timeout(25000),redirect:"error"});
    const result=await response.json();
    return {status:response.status,body:result,ms:performance.now()-t};
   }catch{return {status:0,body:{error:"network_or_timeout"},ms:performance.now()-t};}
  }
  async function wave(name,action,count=N,tour){
   const t=performance.now();
   const rows=await Promise.all(Array.from({length:count},(_,i)=>call(action,i,tour)));
   const times=rows.map(x=>x.ms);durations.push(...times);
   const errors={};for(const row of rows)if(row.status!==200){const key=row.status+":"+row.body?.error;errors[key]=(errors[key]||0)+1;}
   const stage={name,requests:count,ok:rows.filter(x=>x.status===200).length,p50ms:percentile(times,.5),p95ms:percentile(times,.95),maxMs:percentile(times,1),elapsedMs:Math.round(performance.now()-t),errors};
   stages.push(stage);console.log("LOAD99_STAGE "+JSON.stringify(stage));
   if(stage.ok!==count)throw Error("stage_failed:"+name);
   return rows;
  }
  async function control(operation){const out=await change(operation,"admin");if(out.status!==200)throw Error("control_failed");return out;}
  let failure=null,cleaned=false;
  console.log("LOAD99_START "+JSON.stringify({players:N,maxBytes:MAX_BYTES,maxHttp:MAX_HTTP,scope:"isolated_test_rtdb_public_https_synthetic_identity"}));
  try{
   // Route through the real public Render HTTPS endpoint; give ingress time to
   // switch to the new deployment. Retry probe only, never retry test mutations.
   let probe=false;
   for(let k=0;k<12&&!probe;k++){const r=await call("probe");probe=r.status===200&&r.body.ready===true;if(!probe)await delay(1500);}
   if(!probe)throw Error("public_ingress_unavailable");
   await control(()=>({state:{rooms:{miss2027:{gameId,tour:1,connectionsOpen:true,votesOpen:false,finaleStarted:false}},events:{miss2027:{}}},result:{initialized:true}}));
   await wave("inscriptions","register");results.registered=N;
   await wave("entrees","enter");results.entered=N;
   await wave("chat_envoi","chatSend",10);results.messages=10;
   await wave("chat_lecture","chatRead");
   for(let tour=1;tour<=3;tour++){
    await control(root=>setVoteOpening(root,{gameId,open:true}));
    await wave("etat_tour_"+tour,"state");
    const rows=await wave("votes_tour_"+tour,"vote",N,tour);
    if(!rows.every(r=>r.body.accepted===true))throw Error("unconfirmed_vote");
    results.votes+=N;
    await control(root=>setVoteOpening(root,{gameId,open:false}));
    await control(root=>advanceRound(root,{gameId,tour,selection:tour===1?first:five}));
   }
   const published=await control(root=>publishFinal(root,{gameId}));if(published.body.total!==N)throw Error("wrong_final_count");
   const rows=await wave("classements","state");
   if(!rows.every(r=>r.body.final?.personal?.nationalTotal===N&&r.body.final?.personal?.nationalRank===1))throw Error("wrong_rank");
   const snapshot=(await read()).state;
   const event=snapshot?.events?.miss2027;
   if(Object.keys(event?.votes||{}).length!==N||Object.values(event.votes).some(v=>![1,2,3].every(t=>Array.isArray(v["tour"+t]))))throw Error("vote_count_mismatch");
   results.ranked=N;
  }catch(e){failure=String(e?.message||"test_failed").slice(0,80);}
  finally{
   run.stopped=true;active=null;
   // Wait for any already accepted scoped writes, then remove only the test subtree.
   for(let k=0;k<50;k++){if(!scheduler.stats().running&&!entries.stats().running&&!entries.stats().pending&&!votes.stats().running&&!votes.stats().pending&&!chat.stats().running&&!chat.stats().pending)break;await delay(100);}
   try{const before=await scoped.read();if(before.state===null)cleaned=true;else if(!scheduler.stats().running&&!entries.stats().running&&!votes.stats().running&&!chat.stats().running){const removed=await scoped.write(null,before.etag);cleaned=removed.ok&&(await scoped.read()).state===null;}}catch{}
   const summary={status:failure?"failed":cleaned?"passed":"cleanup_unverified",failure,cleaned,elapsedMs:Date.now()-started,results,stats:{...stats,http:run.http},stages,p95ms:percentile(durations,.95),memoryBytes:process.memoryUsage().rss,scope:"real HTTPS and RTDB REST, isolated data, synthetic identities; no Firebase Auth or 99 browser sockets"};
   try{const current=await marker.read();await marker.write({status:summary.status,at:started,summary},current.etag);}catch{}
   console.log("LOAD99_RESULT "+JSON.stringify(summary));
  }
 }
 return {handle,runOnce};
}
