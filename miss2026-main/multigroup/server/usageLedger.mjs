// Monotonic, per-process checkpoints; a retry replaces its checkpoint rather
// than double-counting it. The caller must load prior checkpoints before serving.
export function createUsageLedger({load,save,current,clock=Date.now,chatBytes=0,trendsBytes=0}){
 let base={rest:0,sdk:0},ready=false,healthy=false,pending=null,savedAt=null,lastSaved={rest:0,sdk:0};
 const clean=x=>Number.isFinite(x)&&x>=0?Math.floor(x):0;
 const sample=()=>{const v=current();return {rest:clean(v.rest),sdk:clean(v.sdk)};};
 async function initialize(){
  const rows=await load();
  base=Object.values(rows||{}).reduce((a,b)=>({rest:a.rest+clean(b?.rest),sdk:a.sdk+clean(b?.sdk)}),{rest:0,sdk:0});
  ready=true;healthy=true;
 }
 function checkpoint(){
  if(!ready)return Promise.reject(Error("usage_ledger_not_ready"));
  if(pending)return pending;
  const next=sample();
  if(healthy&&next.rest===lastSaved.rest&&next.sdk===lastSaved.sdk)return Promise.resolve();
  pending=Promise.resolve().then(()=>save(next)).then(()=>{lastSaved=next;savedAt=clock();healthy=true;}).catch(e=>{healthy=false;throw e;}).finally(()=>pending=null);
  return pending;
 }
 function status(){
  const v=sample(),rest=base.rest+v.rest,sdk=base.sdk+v.sdk,total=rest+sdk;
  return {ready,healthy,rest,sdk,total,savedAt,chatBytes,trendsBytes,chatExceeded:chatBytes>0&&total>=chatBytes,trendsExceeded:trendsBytes>0&&total>=trendsBytes};
 }
 return {initialize,checkpoint,status};
}
