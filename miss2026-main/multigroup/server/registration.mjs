// Test-only private and public registration state. Server-owned; never exposed as a whole.
export const normalizeName = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/\s+/g," ");
export function distance(a,b) {
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++) next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));
    row=next;
  }
  return row[b.length];
}
// French place-name abbreviations: "St" and "Ste" match Saint and Sainte.
const searchWords=value=>normalizeName(value).replace(/[-’']/g," ").replace(/\bst\b/g,"saint").replace(/\bste\b/g,"sainte").replace(/\s+/g," ").trim();
export function searchGroups(state, query) {
  const raw=normalizeName(query),q=searchWords(query);
  if(!q)return [];
  return Object.entries(state?.groups||{}).filter(([,g])=>{
    if(g.type==="public")return false;
    const n=searchWords(g.name);
    return normalizeName(g.name).includes(raw)||n.includes(q)||q.split(" ").every(w=>n.split(" ").some(c=>c.includes(w)||(w.length>=4&&distance(w,c)<=(w.length>=7?2:1))));
  }).map(([id,g])=>({id,name:g.name})).sort((a,b)=>a.name.localeCompare(b.name,"fr")).slice(0,30);
}
const fail=code=>({code});
export const PRIVATE_CAPACITY=30;
export const MAX_GROUPS=3;
// Count distinct registered UIDs, not memberships or concurrent sessions.
export const MAX_PLAYERS=1000;
const atCapacity=(state,uid)=>!membershipIds(state,uid).length&&Object.keys(state?.membership||{}).length>=MAX_PLAYERS;
// Legacy single-group records stay strings. Multiple memberships are ordered arrays.
export function membershipIds(state,uid){
 const raw=state?.membership?.[uid];
 return [...new Set(typeof raw==="string"?[raw]:Array.isArray(raw)?raw:raw&&typeof raw==="object"?Object.values(raw):[])].filter(id=>typeof id==="string"&&Object.hasOwn(state?.groups||{},id)&&Object.hasOwn(state.groups[id].members||{},uid));
}
export function membershipViews(state,uid){return membershipIds(state,uid).map(id=>membershipView(state,uid,id));}
export function membershipIndex(state,uid,ids){
 const next={...state?.membership};
 if(!ids.length)delete next[uid];else next[uid]=ids.length===1?ids[0]:ids;
 return next;
}
function additionalCheck(s,uid,additional){
 const ids=membershipIds(s,uid);
 if(ids.length&&!additional)return fail("already_member");
 if(ids.length>=MAX_GROUPS)return fail("group_limit");
 if(s.membership?.[uid]&&!ids.length)return fail("conflict");
 return null;
}
// One display name throughout the contest; compare case, accents and repeated spaces.
export const normalizePseudo=value=>typeof value==="string"?normalizeName(value.normalize("NFKC")):"";
export const isExcluded=(state,uid)=>!!uid&&Object.hasOwn(state?.excluded||{},uid);
export function pseudoAvailable(state,pseudo,uid){
  const key=normalizePseudo(pseudo);
  if(!key||typeof pseudo!=="string"||pseudo.length>24||isExcluded(state,uid)||Object.values(state?.excluded||{}).some(e=>e.pseudo===key))return false;
  for(const group of Object.values(state?.groups||{})){
    for(const [memberUid,member] of Object.entries(group.members||{})){
      if(memberUid!==uid&&normalizePseudo(member?.pseudo)===key)return false;
    }
  }
  return true;
}
function checkPseudo(state,pseudo,uid){
  if(!normalizePseudo(pseudo)||typeof pseudo!=="string"||pseudo.length>24)return fail("invalid_fields");
  if(!pseudoAvailable(state,pseudo,uid))return fail("pseudo_taken");
  return null;
}
export function groupNameAvailable(state,name){
  const key=normalizePseudo(name);
  if(!key||typeof name!=="string"||name.length>80)return false;
  // Reserve system-generated public room names, including future rooms.
  if(/^salle publique [0-9]+$/.test(key))return false;
  return !Object.values(state?.groups||{}).some(group=>normalizePseudo(group?.name)===key);
}
export function createGroup(state,{uid,id,name,pseudo,secret,now,inviteCard,additional=false}) {
  const s=state||{};
  if(isExcluded(s,uid))return fail("player_removed");
  const conflict=additionalCheck(s,uid,additional);if(conflict)return conflict;
  if(atCapacity(s,uid))return fail("contest_full");
  pseudo=membershipView(s,uid)?.pseudo||pseudo;
  if(s.groups?.[id])return fail("conflict");
  if(!normalizePseudo(name)||typeof name!=="string"||name.length>80)return fail("invalid_fields");
  if(!groupNameAvailable(s,name))return fail("group_name_taken");
  const invalid=checkPseudo(s,pseudo,uid);if(invalid)return invalid;
  const group={type:"private",name,ownerUid:uid,capacity:PRIVATE_CAPACITY,registrationsOpen:true,secret,...(inviteCard?{inviteCard}:{}),createdAt:now,members:{[uid]:{pseudo,joinedAt:now}}};
  return {state:{...s,groups:{...s.groups,[id]:group},membership:membershipIndex(s,uid,[...membershipIds(s,uid),id])},result:{id,name}};
}
export function joinGroup(state,{uid,id,pseudo,verifiedSecret,now,additional=false}) {
  const s=state||{};
  if(isExcluded(s,uid))return fail("player_removed");
  const g=s.groups?.[id];
  const existing=membershipView(s,uid,id);
  if(existing)return {state:s,result:{id,name:g.name,group:existing,alreadyRegistered:true}};
  const conflict=additionalCheck(s,uid,additional);if(conflict)return conflict;
  if(atCapacity(s,uid))return fail("contest_full");
  pseudo=membershipView(s,uid)?.pseudo||pseudo;
  if(!g||g.type==="public")return fail("unavailable");
  if(g.secret!==verifiedSecret)return fail("invalid_password");
  if(Object.keys(g.members||{}).length>=PRIVATE_CAPACITY)return fail("group_full");
  const invalid=checkPseudo(s,pseudo,uid);if(invalid)return invalid;
  const blocked=g.removedMembers?.[uid];
  if(blocked){
    if(!g.ownerUid)return fail("unavailable");
    if(blocked.requestedAt)return {state:s,result:{id,name:g.name,requestPending:true}};
    const group={...g,removedMembers:{...g.removedMembers,[uid]:{...blocked,pseudo,requestedAt:now||1}}};
    return {state:{...s,groups:{...s.groups,[id]:group}},result:{id,name:g.name,requestPending:true}};
  }
  const group={...g,...(!g.ownerUid&&!Object.keys(g.members||{}).length?{ownerUid:uid}:{}),members:{...g.members,[uid]:{pseudo,joinedAt:now}}};
  return {state:{...s,groups:{...s.groups,[id]:group},membership:membershipIndex(s,uid,[...membershipIds(s,uid),id])},result:{id,name:g.name}};
}

export const PUBLIC_CAPACITY=30;
export function membershipView(state,uid,requestedId){
  const ids=membershipIds(state,uid);
  const id=requestedId===undefined||requestedId===null?ids[0]:ids.includes(requestedId)?requestedId:null;
  const group=id&&state.groups?.[id];
  const member=group?.members?.[uid];
  if(!group||!member)return null;
  return {id,name:group.name,pseudo:member.pseudo,type:group.type==="public"?"public":"private",isOwner:group.ownerUid===uid,memberCount:Object.keys(group.members).length};
}
export function registerPublic(root,{uid,pseudo,now}){
  // Root transaction checks the real national opening flag atomically with
  // the shared membership index and the 30-player capacity.
  if(root?.rooms?.miss2027?.connectionsOpen!==true)return fail("public_closed");
  const event=root.events?.miss2027||{};
  const s=event.registration||{};
  if(isExcluded(s,uid))return fail("player_removed");
  const existing=membershipView(s,uid);
  if(existing)return {state:root,result:{group:existing,alreadyRegistered:true}};
  if(s.membership?.[uid])return fail("conflict");
  if(atCapacity(s,uid))return fail("contest_full");
  const invalid=checkPseudo(s,pseudo,uid);if(invalid)return invalid;
  const groups=s.groups||{};
  const publicRooms=Object.entries(groups).filter(([,g])=>g.type==="public").sort((a,b)=>a[1].number-b[1].number);
  const available=publicRooms.find(([,g])=>g.registrationsOpen!==false&&!g.removedMembers?.[uid]&&Object.keys(g.members||{}).length<PUBLIC_CAPACITY);
  let id,group;
  if(available){[id,group]=available;}
  else{
    const number=Math.max(0,...publicRooms.map(([,g])=>Number(g.number)||0))+1;
    id="public-"+number;
    if(groups[id])return fail("conflict");
    group={type:"public",number,name:"Salle publique "+number,capacity:PUBLIC_CAPACITY,registrationsOpen:true,createdAt:now,members:{}};
  }
  const next={...s,groups:{...groups,[id]:{...group,members:{...group.members,[uid]:{pseudo,joinedAt:now}}}},membership:{...s.membership,[uid]:id}};
  return {state:{...root,events:{...root.events,miss2027:{...event,registration:next}}},result:{group:membershipView(next,uid),alreadyRegistered:false}};
}
