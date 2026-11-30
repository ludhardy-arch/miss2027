import {createHash,createCipheriv,createDecipheriv,randomBytes} from "node:crypto";
export const inboxKey=secret=>createHash("sha256").update("miss2027/visitor-inbox/v1\0").update(secret).digest();
function seal(key,id,value){const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(Buffer.from(id));const data=Buffer.concat([cipher.update(JSON.stringify(value),"utf8"),cipher.final()]);return {iv:iv.toString("hex"),tag:cipher.getAuthTag().toString("hex"),data:data.toString("base64")};}
function unseal(key,id,box){const d=createDecipheriv("aes-256-gcm",key,Buffer.from(box.iv,"hex"));d.setAAD(Buffer.from(id));d.setAuthTag(Buffer.from(box.tag,"hex"));return JSON.parse(Buffer.concat([d.update(Buffer.from(box.data,"base64")),d.final()]).toString("utf8"));}
export const contactKey=(uid,nonce)=>createHash("sha256").update(JSON.stringify([uid,nonce])).digest("hex");
export const validContactKey=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
export const validContactNonce=id=>typeof id==="string"&&/^[a-f0-9]{32}$/.test(id);
export const contactArchive=root=>root?.visitorInbox?.miss2027||{};
export const contactUnread=archive=>Object.values(archive||{}).reduce((n,v)=>n+(v?.kind==="thread"?threadUnread(v,"admin"):v&&v.read!==true?1:0),0);
export function contactList(archive,key){return Object.entries(archive||{}).filter(([id,v])=>validContactKey(id)&&(v?.box||v?.kind==="thread")).map(([id,v])=>{if(v.kind==="thread")return adminThread(id,v,key);const {box,...meta}=v;try{return {id,...meta,...unseal(key,id,box)};}catch{return {id,...meta,pseudo:"Message illisible",email:"",text:"Le contenu ne peut pas être déchiffré. Vérifie la clé du serveur."};}}).sort((a,b)=>b.createdAt-a.createdAt);}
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
 return {state:{...archive,[id]:m.kind==="thread"?{...m,adminSeen:threadRows(m).length,read:true,readAt:now}:m.read?m:{...m,read:true,readAt:now}},result:{read:true}};
}

 // A random browser-held capability, not a fingerprint or player account.
export const validSupportSecret=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
export const supportId=s=>createHash("sha256").update("miss2027/support/v2\0").update(s).digest("hex");
const threadRows=t=>Array.isArray(t?.messages)?t.messages:Object.values(t?.messages||{});
function threadUnread(t,reader){const seen=Number(t?.[reader+"Seen"]||0);return threadRows(t).filter((m,i)=>i+1>seen&&m.side!==reader).length;}
function decodeRows(id,t,key){return threadRows(t).map((m,i)=>{let text;try{text=unseal(key,id+":"+m.side+":"+m.nonce,m.box).text;}catch{text="Message illisible.";}return {seq:i+1,side:m.side,text,createdAt:m.createdAt};});}
export function visitorThread(id,t,key){
 if(t?.kind!=="thread")return {messages:[],unread:0,name:""};
 let name="";try{name=unseal(key,id+":name",t.nameBox).name;}catch{}
 return {messages:decodeRows(id,t,key),unread:threadUnread(t,"visitor"),name};
}
function adminThread(id,t,key){
 const view=visitorThread(id,t,key),messages=view.messages;
 return {id,kind:"thread",pseudo:view.name||"Visiteur",text:messages.at(-1)?.text||"",createdAt:t.updatedAt,read:threadUnread(t,"admin")===0,unread:threadUnread(t,"admin"),messages};
}
export function appendSupport(existing,{id,side,nonce,name="",text,now,key}){
 if(!validContactKey(id)||!validContactNonce(nonce)||!["admin","visitor"].includes(side))return {code:"invalid_fields"};
 const archive=existing||{},old=archive[id];
 if(old&&old.kind!=="thread"||!old&&side==="admin")return {code:"message_not_found"};
 const rows=threadRows(old);
 if(rows.some(m=>m.side===side&&m.nonce===nonce))return {state:archive,result:{sent:true,alreadySent:true}};
 if(typeof text!=="string"||!text.trim()||text.length>1000||typeof name!=="string"||name.length>60)return {code:"invalid_fields"};
 if(!old&&Object.keys(archive).length>=150)return {code:"inbox_full"};
 if(rows.length>=40||Object.values(archive).reduce((n,t)=>n+(t?.kind==="thread"?threadRows(t).length:1),0)>=600)return {code:"inbox_full"};
 const t=old||{kind:"thread",nameBox:seal(key,id+":name",{name:name.trim()}),visitorSeen:0,adminSeen:0,createdAt:now};
 const messages=[...rows,{side,nonce,box:seal(key,id+":"+side+":"+nonce,{text:text.trim()}),createdAt:now}];
 const next={...t,messages,updatedAt:now,read:side==="visitor"?false:t.read===true};
 return {state:{...archive,[id]:next},result:{sent:true,alreadySent:false}};
}
export function readSupport(t,through){
 if(!t||t.kind!=="thread")return {code:"message_not_found"};
 const rows=threadRows(t);
 if(!Number.isSafeInteger(through)||through<1||through>rows.length||rows[through-1]?.side!=="admin")return {code:"invalid_fields"};
 return {state:{...t,visitorSeen:Math.max(Number(t.visitorSeen||0),through)},result:{read:true}};
}
