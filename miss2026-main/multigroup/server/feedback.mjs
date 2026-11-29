import {createHash} from "node:crypto";
import {membershipViews,isExcluded} from "./registration.mjs";
export const feedbackKey=(gameId,uid)=>createHash("sha256").update(JSON.stringify([gameId,uid])).digest("hex");
export const validFeedbackKey=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
export const feedbackArchive=root=>root?.feedbackArchive?.miss2027||{};
export function feedbackPlayer(root,uid,gameId){
 const room=root?.rooms?.miss2027,event=root?.events?.miss2027;
 if(typeof gameId!=="string"||!room?.gameId||String(room.gameId)!==gameId)return {code:"game_changed"};
 if(room.finaleStarted!==true||event?.results?.gameId!==gameId)return {code:"feedback_not_open"};
 if(isExcluded(event.registration,uid))return {code:"player_removed"};
 const group=membershipViews(event.registration,uid).find(g=>g.id===event.players?.[uid]?.groupId);
 if(!group)return {code:"not_registered"};
 return {pseudo:group.pseudo};
}
export function feedbackEntry(existing,{gameId,pseudo,text,now}){
 if(existing)return {state:existing,result:{sent:true,alreadySent:true}};
 if(typeof text!=="string"||text.length>2000||!text.trim())return {code:"invalid_feedback"};
 return {state:{gameId,pseudo,text:text.trim(),createdAt:now,read:false},result:{sent:true,alreadySent:false}};
}
export function readFeedback(existing,now){
 if(!existing)return {code:"feedback_not_found"};
 return {state:existing.read?existing:{...existing,read:true,readAt:now},result:{read:true}};
}
export function feedbackUnread(archive){return Object.values(archive||{}).filter(v=>v&&v.read!==true).length;}
export function feedbackList(archive){return Object.entries(archive||{}).filter(([id,v])=>validFeedbackKey(id)&&v&&typeof v.text==="string").map(([id,v])=>({id,...v})).sort((a,b)=>Number(b.createdAt)-Number(a.createdAt));}
