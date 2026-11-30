// Anonymous page openings, with only bounded aggregate history persisted.
export const FIVE=300000,HOUR=3600000,DAY=24*HOUR;
const bucket=(t,step)=>Math.floor(t/step)*step;
function trim(source,now,step,slots){
 const end=bucket(now,step),start=end-(slots-1)*step,out={};
 for(const [key,value] of Object.entries(source||{})){
  const t=Number(key);
  if(Number.isSafeInteger(t)&&t%step===0&&t>=start&&t<=end&&Number.isSafeInteger(value)&&value>0)out[key]=value;
 }
 return out;
}
export function mergeTraffic(old,delta,now,startedAt=now){
 const five=trim(old?.five,now,FIVE,288),hour=trim(old?.hour,now,HOUR,168);
 for(const [k,n] of Object.entries(delta||{})){
  const t=Number(k);
  if(!Number.isSafeInteger(t)||t%FIVE!==0||t>now||!Number.isSafeInteger(n)||n<=0)continue;
  if(t>=bucket(now,FIVE)-287*FIVE)five[t]=(five[t]||0)+n;
  const h=bucket(t,HOUR);
  if(h>=bucket(now,HOUR)-167*HOUR)hour[h]=(hour[h]||0)+n;
 }
 const saved=Number(old?.startedAt);
 return {startedAt:Number.isFinite(saved)&&saved>0&&saved<=now?Math.min(saved,startedAt):startedAt,five,hour};
}
export function createTrafficCounter({clock=Date.now}={}){
 let startedAt=clock();const tabs=new Map(),pending={};
 let lastPrune=0,windowStart=0,requests=0;
 function prune(now){for(const [id,t] of tabs)if(now-t.seen>900000)tabs.delete(id);lastPrune=now;}
 function accept(id,kind){
  const now=clock();
  if(typeof id!=="string"||!/^[a-f0-9]{32}$/.test(id)||!["open","ping"].includes(kind))return 400;
  if(now-windowStart>=60000){windowStart=now;requests=0;}
  if(++requests>3500)return 429;
  if(now-lastPrune>=30000)prune(now);
  let entry=tabs.get(id);
  if(!entry&&tabs.size>=10000)return 429;
  if(kind==="open"&&!entry?.counted){
   const k=bucket(now,FIVE);pending[k]=(pending[k]||0)+1;
  }
  tabs.set(id,{seen:now,counted:kind==="open"||entry?.counted===true});
  // Bound even an extended database outage.
  for(const k of Object.keys(pending))if(Number(k)<bucket(now,HOUR)-167*HOUR)delete pending[k];
  return 200;
 }
 function snapshot(saved){
  const now=clock();prune(now);
  const state=mergeTraffic(saved,pending,now,startedAt);
  return {...state,active:[...tabs.values()].filter(t=>now-t.seen<=150000).length,sampledAt:now};
 }
 function batch(){return {...pending};}
 function acknowledge(sent){for(const [k,n] of Object.entries(sent)){pending[k]=(pending[k]||0)-n;if(pending[k]<=0)delete pending[k];}}
 function resetHistory(at){startedAt=at;for(const k of Object.keys(pending))delete pending[k];}
 return {accept,snapshot,batch,acknowledge,resetHistory,get startedAt(){return startedAt;}};
}
export function createTrafficArchive(ref,{clock=Date.now}={}){
 const counter=createTrafficCounter({clock});let saved=null,loaded=false,loading=null,flushing=null,resetting=null,healthy=true,lastClean=0;
 async function load(){
  if(loaded)return;
  if(!loading)loading=ref.get().then(s=>{saved=s.val();loaded=true;healthy=true;}).catch(()=>{healthy=false;}).finally(()=>{loading=null;});
  await loading;
 }
 async function flush(){
  if(resetting)return resetting;
  if(flushing)return flushing;
  flushing=(async()=>{
   await load();if(!loaded)return;
   const now=clock(),batch=counter.batch();
   if(!Object.keys(batch).length&&saved&&now-lastClean< HOUR)return;
   try{
    const result=await ref.transaction(current=>mergeTraffic(current,batch,now,counter.startedAt),undefined,false);
    if(!result.committed)throw Error("traffic archive not committed");
    saved=result.snapshot.val();counter.acknowledge(batch);healthy=true;lastClean=now;
   }catch{healthy=false;}
  })().finally(()=>{flushing=null;});
  return flushing;
 }
 async function reset(){
  if(resetting)return resetting;
  const previous=flushing;
  resetting=(async()=>{
   if(previous)await previous;
   await load();
   if(!loaded)return false;
   const at=clock();
   try{
    const result=await ref.transaction(()=>({startedAt:at}),undefined,false);
    if(!result.committed||result.snapshot.val()?.startedAt!==at)throw Error("traffic reset not confirmed");
    saved=result.snapshot.val();counter.resetHistory(at);healthy=true;lastClean=at;return true;
   }catch{healthy=false;return false;}
  })().finally(()=>{resetting=null;});
  return resetting;
 }
 async function snapshot(){if(resetting)await resetting;await load();return {...counter.snapshot(saved),archiveHealthy:healthy&&loaded};}
 return {accept:(id,kind)=>resetting?503:counter.accept(id,kind),flush,snapshot,reset};
}
