import {createHash} from "node:crypto";
// Only reuse recently verified player tokens, never administrator requests.
// Bound both expensive Firebase lookups and memory; invalid tokens are not cached.
export function createAuthGate(verify,{clock=Date.now,ttl=5000,maxActive=96,maxEntries=5000}={}){
 const cached=new Map(),pending=new Map();
 let active=0,adminActive=0;
 async function check(token,{admin=false}={}){
  if(typeof token!=="string"||token.length>12000)throw Object.assign(Error("invalid_token"),{status:401});
  const key=createHash("sha256").update(token).digest("hex"),now=clock();
  if(!admin){
   const old=cached.get(key);
   if(old&&old.until>now)return old.user;
   cached.delete(key);
   if(pending.has(key))return pending.get(key);
  }
  if(admin?adminActive>=8:active>=maxActive)throw Object.assign(Error("auth_busy"),{status:503});
  if(admin)adminActive++;else active++;
  const job=Promise.resolve().then(()=>verify(token,true)).then(user=>{
   if(!admin&&user.firebase?.sign_in_provider!=="google.com"&&Number.isFinite(user.exp)){
    if(cached.size>=maxEntries)cached.delete(cached.keys().next().value);
    cached.set(key,{user,until:Math.min(clock()+ttl,user.exp*1000)});
   }
   return user;
  }).finally(()=>{if(admin)adminActive--;else{active--;pending.delete(key);}});
  if(!admin)pending.set(key,job);
  return job;
 }
 return {check,stats:()=>({active,adminActive,cached:cached.size,pending:pending.size})};
}
