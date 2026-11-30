import {createHash,createCipheriv,createDecipheriv,randomBytes} from "node:crypto";
export const inboxKey=secret=>createHash("sha256").update("miss2027/visitor-inbox/v1\0").update(secret).digest();
function seal(key,id,value){const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(Buffer.from(id));const data=Buffer.concat([cipher.update(JSON.stringify(value),"utf8"),cipher.final()]);return {iv:iv.toString("hex"),tag:cipher.getAuthTag().toString("hex"),data:data.toString("base64")};}
function unseal(key,id,box){const d=createDecipheriv("aes-256-gcm",key,Buffer.from(box.iv,"hex"));d.setAAD(Buffer.from(id));d.setAuthTag(Buffer.from(box.tag,"hex"));return JSON.parse(Buffer.concat([d.update(Buffer.from(box.data,"base64")),d.final()]).toString("utf8"));}
export const contactKey=(uid,nonce)=>createHash("sha256").update(JSON.stringify([uid,nonce])).digest("hex");
export const validContactKey=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
export const validContactNonce=id=>typeof id==="string"&&/^[a-f0-9]{32}$/.test(id);
export const contactArchive=root=>root?.visitorInbox?.miss2027||{};
export const contactUnread=archive=>Object.values(archive||{}).filter(v=>v&&v.read!==true).length;
export function contactList(archive,key){return Object.entries(archive||{}).filter(([id,v])=>validContactKey(id)&&v?.box).map(([id,v])=>{const {box,...meta}=v;try{return {id,...meta,...unseal(key,id,box)};}catch{return {id,...meta,pseudo:"Message illisible",email:"",text:"Le contenu ne peut pas être déchiffré. Vérifie la clé du serveur."};}}).sort((a,b)=>b.createdAt-a.createdAt);}
export function createContact(existing,{id,name,email,text,now,key}){
 if(!validContactKey(id))return {code:"invalid_fields"};
 const archive=existing||{};
 if(archive[id])return {state:archive,result:{sent:true,alreadySent:true}};
 if(typeof name!=="string"||name.length>60||typeof email!=="string"||email.length>254||email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||typeof text!=="string"||!text.trim()||text.length>1000)return {code:"invalid_fields"};
 if(Object.keys(archive).length>=150)return {code:"inbox_full"};
 const entry={box:seal(key,id,{pseudo:name.trim()||"Visiteur",email:email.trim(),text:text.trim()}),createdAt:now,read:false};
 return {state:{...archive,[id]:entry},result:{sent:true,alreadySent:false}};
}
export function changeContact(existing,{id,action,now}){
 if(!validContactKey(id)||!["read","delete"].includes(action))return {code:"invalid_fields"};
 const archive=existing||{},m=archive[id];
 if(!m)return {code:"message_not_found"};
 if(action==="delete"){const state={...archive};delete state[id];return {state,result:{deleted:true}};}
 return {state:{...archive,[id]:m.read?m:{...m,read:true,readAt:now}},result:{read:true}};
}
