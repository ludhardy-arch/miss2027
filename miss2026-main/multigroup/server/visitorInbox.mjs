import {createHash} from "node:crypto";
export const contactKey=(uid,nonce)=>createHash("sha256").update(JSON.stringify([uid,nonce])).digest("hex");
export const validContactKey=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
export const validContactNonce=id=>typeof id==="string"&&/^[a-f0-9]{32}$/.test(id);
export const contactArchive=root=>root?.visitorInbox?.miss2027||{};
export const contactUnread=archive=>Object.values(archive||{}).filter(v=>v&&v.read!==true).length;
export function contactList(archive){return Object.entries(archive||{}).filter(([id,v])=>validContactKey(id)&&v&&typeof v.text==="string").map(([id,v])=>({id,...v})).sort((a,b)=>b.createdAt-a.createdAt);}
export function createContact(existing,{id,name,email,text,now}){
 if(!validContactKey(id))return {code:"invalid_fields"};
 const archive=existing||{};
 if(archive[id])return {state:archive,result:{sent:true,alreadySent:true}};
 if(typeof name!=="string"||name.length>60||typeof email!=="string"||email.length>254||email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||typeof text!=="string"||!text.trim()||text.length>1000)return {code:"invalid_fields"};
 if(Object.keys(archive).length>=150)return {code:"inbox_full"};
 const entry={pseudo:name.trim()||"Visiteur",email:email.trim(),text:text.trim(),createdAt:now,read:false};
 return {state:{...archive,[id]:entry},result:{sent:true,alreadySent:false}};
}
export function changeContact(existing,{id,action,now}){
 if(!validContactKey(id)||!["read","delete"].includes(action))return {code:"invalid_fields"};
 const archive=existing||{},m=archive[id];
 if(!m)return {code:"message_not_found"};
 if(action==="delete"){const state={...archive};delete state[id];return {state,result:{deleted:true}};}
 return {state:{...archive,[id]:m.read?m:{...m,read:true,readAt:now}},result:{read:true}};
}
