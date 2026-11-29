// Test-only shared read cache and bounded vote coalescer. Writes always use fresh CAS reads.
export function createReadCache(read,{ttl=1500,clock=Date.now}={}){
 let generation=0,current=null,pending=null;
 const counts={hits:0,misses:0,coalesced:0};
 return {
  invalidate(){generation++;current=null;pending=null;},
  async get({allowFetch=true}={}){
   const t=clock();
   if(current&&t<current.until){counts.hits++;return current.state;}
   if(pending){counts.coalesced++;return pending.promise;}
   if(!allowFetch)throw Object.assign(Error("chat_budget_pause"),{status:503});
   counts.misses++;
   const g=generation,job={};
   job.promise=Promise.resolve().then(read).then(state=>{
    if(g===generation){current={state,until:clock()+ttl};}
    return state;
   }).finally(()=>{if(pending===job)pending=null;});
   pending=job;return job.promise;
  },
  stats(){return {...counts};}
 };
}
export function createVoteQueue(change,{windowMs=100,maxBatch=64,maxPending=1200,busyCode="vote_queue_busy"}={}){
 let queue=[],timer=null,running=false;
 const counts={batches:0,submitted:0,accepted:0,rejected:0,peak:0};
 const schedule=()=>{
  if(running||timer||!queue.length)return;
  timer=setTimeout(()=>{timer=null;void flush();},queue.length>=maxBatch?0:windowMs);
 };
 async function flush(){
  if(running||!queue.length)return;
  running=true;
  const jobs=queue.splice(0,maxBatch);counts.batches++;
  try{
   const out=await change(root=>{
    let state=root;
    const items=jobs.map(job=>{
     const r=job.operation(state);
     if(r.code)return {status:409,body:{error:r.code}};
     if(r.state===undefined)throw Error("vote_state_missing");
     state=r.state;return {status:200,body:r.result};
    });
    return {state,result:{items}};
   });
   if(out.status===200){
    if(out.body.items.length!==jobs.length)throw Error("vote_batch_mismatch");
    jobs.forEach((job,i)=>{const r=out.body.items[i];counts[r.status===200?"accepted":"rejected"]++;job.resolve(r);});
   }else{counts.rejected+=jobs.length;jobs.forEach(job=>job.resolve({status:out.status,body:out.body}));}
  }catch(e){counts.rejected+=jobs.length;jobs.forEach(job=>job.reject(e));}
  finally{running=false;schedule();}
 }
 return {
  enqueue(operation){
   if(queue.length>=maxPending)return Promise.resolve({status:503,body:{error:busyCode}});
   counts.submitted++;
   return new Promise((resolve,reject)=>{queue.push({operation,resolve,reject});counts.peak=Math.max(counts.peak,queue.length);schedule();});
  },
  stats(){return {...counts,pending:queue.length,running};}
 };
}

// Separate minute quotas reserve capacity for authenticated control and ballots.
export const TRAFFIC_LIMITS=Object.freeze({admin:2000,vote:6000,state:6000,chat:10000,registration:6000});
const PER_USER={admin:300,vote:12,state:30,chat:45,registration:30};
export function trafficLane(path,method,admin){
 if(admin)return "admin";
 if(path==="/game/vote"&&method==="POST")return "vote";
 if(path==="/chat")return "chat";
 if(path==="/game/state"||path==="/groups/me")return "state";
 return "registration";
}
export function createTrafficLimiter({clock=Date.now,limits=TRAFFIC_LIMITS}={}){
 let until=0,counts={},denied={},users=new Map();
 return {
  allow(lane,uid){
   const now=clock();
   if(now>=until){until=now+60000;counts={};denied={};users.clear();}
   const key=lane+":"+uid,used=users.get(key)||0;
   if(used>=PER_USER[lane]||(counts[lane]||0)>=limits[lane]||(!users.has(key)&&users.size>=40000&&lane!=="admin")){
    denied[lane]=(denied[lane]||0)+1;return false;
   }
   users.set(key,used+1);counts[lane]=(counts[lane]||0)+1;return true;
  },
  stats(){return {limits:{...limits},accepted:{...counts},denied:{...denied}};}
 };
}
// A running transaction is never interrupted; CAS still protects external writers.
export function createWriteScheduler({clock=Date.now,waitMs=35000}={}){
 const order=["admin","vote","normal","chat"],limits={admin:32,vote:32,normal:1000,chat:24};
 const queues=Object.fromEntries(order.map(k=>[k,[]]));
 let running=null;const dropped={admin:0,vote:0,normal:0,chat:0};
 const busy=()=>({status:503,body:{error:"server_busy"}});
 function drain(){
  if(running)return;
  for(const p of order){
   while(queues[p].length){
    const job=queues[p].shift();clearTimeout(job.timer);
    if(clock()-job.at>=waitMs){dropped[p]++;job.resolve(busy());continue;}
    running=p;
    Promise.resolve().then(job.work).then(job.resolve,job.reject).finally(()=>{running=null;drain();});
    return;
   }
  }
 }
 return {
  run(priority,work){
   const q=queues[priority];if(!q)throw Error("invalid_priority");
   if(q.length>=limits[priority]){dropped[priority]++;return Promise.resolve(busy());}
   return new Promise((resolve,reject)=>{
    const job={work,resolve,reject,at:clock()};
    job.timer=setTimeout(()=>{const i=q.indexOf(job);if(i>=0){q.splice(i,1);dropped[priority]++;resolve(busy());}},waitMs);
    q.push(job);drain();
   });
  },
  stats(){return {running,pending:Object.fromEntries(order.map(k=>[k,queues[k].length])),dropped:{...dropped}};}
 };
}
