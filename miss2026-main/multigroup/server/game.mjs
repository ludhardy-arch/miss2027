import {safetyCuts} from "./safetyCuts.mjs";
import {adminChatSummary} from "./chat.mjs";
import {REGISTRATION_OPEN_AT} from "../../src/contestSchedule.mjs";
import {buildFinalResults} from "../finalResults.js";
import {membershipView,membershipViews,membershipIds,isExcluded} from "./registration.mjs";
import {CANDIDATES} from "../../src/data/candidates.js";
const ids=CANDIDATES.map(c=>c.id);
const fail=code=>({code});
const list=v=>Array.isArray(v)?v:Object.values(v||{});
function context(root,uid){
 const room=root?.rooms?.miss2027,event=root?.events?.miss2027||{};
 const group=membershipView(event.registration,uid);
 const groups=membershipViews(event.registration,uid);
 return {room,event,group,groups,entered:groups.some(g=>g.id===event.players?.[uid]?.groupId)};
}
function stateWith(root,event){return {...root,events:{...root.events,miss2027:event}};}
export function enterGame(root,{uid,now}){
 const {room,event,group,entered}=context(root,uid);
 if(isExcluded(event.registration,uid))return fail("player_removed");
 if(!group)return fail("not_registered");
 if(!room?.gameId)return fail("game_unavailable");
 if(room.connectionsOpen!==true&&(!entered||room.finaleStarted!==true))return fail("public_closed");
 if(!entered&&room.finaleStarted===true)return fail("game_finished");
 const next=entered?event:{...event,players:{...event.players,[uid]:{groupId:group.id,enteredAt:now}}};
 return {state:stateWith(root,next),result:{group,gameId:String(room.gameId)}};
}
export function gameView(root,uid,trendCache=null){
 const {room,event,group,groups,entered}=context(root,uid);
 if(isExcluded(event.registration,uid))return fail("player_removed");
 if(!group)return fail("not_registered");
 if(!room?.gameId)return fail("game_unavailable");
 // Distinguish a verified membership without entry from missing/failed membership.
 if(!entered)return fail("lobby_required");
 const tour=Number(room.tour||1), own=event.votes?.[uid]||{};
 const key="tour"+tour;
 const published=room.finaleStarted===true&&event.results?.gameId===String(room.gameId)?event.results:null;
 const finalFor=g=>({local:list(published.local?.[g.id]),personal:published.perPlayer?.[uid]||null,nationalTop:list(published.nationalTop),nationalTotal:published.nationalTotal,version:published.gameId});
 const final=published?finalFor(group):null;
 const finals=published?groups.map(g=>({group:g,...finalFor(g)})):null;
 const ownVote={};
 for(const k of ["tour1","tour2","tour3","favorite"])if(own[k]!==undefined)ownVote[k]=own[k];
 const official={tour1:tour>=2?list(room.adminSelections?.tour1):[],tour2:tour>=3?list(room.adminSelections?.tour2):[],tour3:[]};
 // Only the player's own ballots leave the server. Group trends are aggregate
 // and are unavailable until that player has voted this round.
 const members=event.registration.groups[group.id].members||{};
 let trend={counts:{},validated:0,total:Object.keys(members).length};
 if(safetyCuts(root).trends)trend=null;
 else if(list(own[key]).length){
   const cacheKey=group.id+":"+tour;
   if(trendCache?.has(cacheKey))trend=trendCache.get(cacheKey);
   else{
     const counts={};let validated=0;
     for(const memberUid of Object.keys(members)){
       const vote=list(event.votes?.[memberUid]?.[key]);
       if(!vote.length)continue;
       validated++;
       vote.forEach((id,index)=>{if(ids.includes(id))counts[id]=(counts[id]||0)+(tour===3?5-index:1);});
     }
     trend={counts,validated,total:Object.keys(members).length};
     trendCache?.set(cacheKey,trend);
   }
 }
 return {result:{group,groups,finals,gameId:String(room.gameId),tour,connectionsOpen:room.connectionsOpen===true,votesOpen:room.votesOpen===true&&room.finaleStarted!==true,finaleStarted:room.finaleStarted===true,adminSelections:official,ownVote,final,safetyCuts:safetyCuts(root),trend}};
}
export function castVote(root,{uid,gameId,tour,selection,favorite,now}){
 const {room,event,group,entered}=context(root,uid);
 if(isExcluded(event.registration,uid))return fail("player_removed");
 if(!group||!entered)return fail("not_registered");
 if(!room?.gameId||String(room.gameId)!==gameId)return fail("game_changed");
 if(![1,2,3].includes(tour))return fail("round_changed");
 const key="tour"+tour,old=event.votes?.[uid]||{};
 if(old[key]){
   const same=JSON.stringify(list(old[key]))===JSON.stringify(selection)&&(tour!==1||old.favorite===favorite);
   return same?{state:root,result:{accepted:true,alreadyRecorded:true}}:fail("already_voted");
 }
 if(Number(room.tour||1)!==tour)return fail("round_changed");
 if(room.votesOpen!==true||room.finaleStarted===true||room.connectionsOpen===false)return fail("votes_closed");
 const allowed=tour===1?ids:list(room.adminSelections?.["tour"+(tour-1)]);
 const needed=tour===1?12:5;
 if(!Array.isArray(selection)||selection.length!==needed||new Set(selection).size!==needed||selection.some(id=>!Number.isInteger(id)||!ids.includes(id)||!allowed.includes(id)))return fail("invalid_vote");
 if(tour===1&&(!Number.isInteger(favorite)||!selection.includes(favorite)))return fail("invalid_favorite");

 const vote={...old,[key]:selection,...(tour===1?{favorite}:{}),updatedAt:now};
 const next={...event,votes:{...event.votes,[uid]:vote}};
 return {state:stateWith(root,next),result:{accepted:true}};
}

export function adminGameView(root){
 const event=root?.events?.miss2027||{},room=root?.rooms?.miss2027||{};
 const players={};
 for(const uid of Object.keys(event.registration?.membership||{})){
   const group=membershipView(event.registration,uid);
   if(!group)continue;
   const own=event.votes?.[uid]||{};
   const record={uid,chatBlocked:event.chatModeration?.[uid]===true,pseudo:group.pseudo,groupName:group.name,groupId:group.id,groupIds:membershipIds(event.registration,uid),entered:membershipIds(event.registration,uid).includes(event.players?.[uid]?.groupId)};
   for(const key of ["tour1","tour2","tour3","favorite"])if(own[key]!==undefined)record[key]=own[key];
   players[uid]=record;
 }
 const groups=Object.entries(event.registration?.groups||{}).map(([id,g])=>({id,name:g.name,type:g.type==="public"?"public":"private",memberCount:Object.keys(g.members||{}).length,ownerPseudo:g.members?.[g.ownerUid]?.pseudo||null})).sort((a,b)=>a.name.localeCompare(b.name,"fr"));
 return {players,groups,safetyCuts:safetyCuts(root),chatSummary:safetyCuts(root).chat?{}:adminChatSummary(root),tour:Number(room.tour||1),gameId:String(room.gameId||""),votesOpen:room.votesOpen===true,groupCount:groups.length};
}
export function advanceRound(root,{gameId,tour,selection}){
 const room=root?.rooms?.miss2027;
 if(!room?.gameId||String(room.gameId)!==gameId)return fail("game_changed");
 if(![1,2,3].includes(tour)||Number(room.tour||1)!==tour)return fail("round_changed");
 if(room.votesOpen===true||room.finaleStarted===true)return fail("close_votes_first");
 const allowed=tour===1?ids:list(room.adminSelections?.["tour"+(tour-1)]),needed=tour===1?12:5;
 if(!Array.isArray(selection)||selection.length!==needed||new Set(selection).size!==needed||selection.some(id=>!Number.isInteger(id)||!allowed.includes(id)||!ids.includes(id)))return fail("invalid_vote");
 return {state:{...root,rooms:{...root.rooms,miss2027:{...room,adminSelections:{...room.adminSelections,["tour"+tour]:selection},tour:Math.min(tour+1,3)}}},result:{tour:Math.min(tour+1,3),accepted:true}};
}

export function publishFinal(root,{gameId}){
 const room=root?.rooms?.miss2027,event=root?.events?.miss2027||{};
 if(!room?.gameId||String(room.gameId)!==gameId)return fail("game_changed");
 if(room.finaleStarted===true)return event.results?.gameId===gameId?{state:root,result:{accepted:true,alreadyPublished:true}}:fail("already_started");
 if(Number(room.tour)!==3||room.votesOpen!==false)return fail("close_votes_first");
 const players={},groups={},membershipsByGroup={},eligibleUids=[];
 for(const [id,g] of Object.entries(event.registration?.groups||{})){
   groups[id]={type:g.type==="public"?"public":"private"};
   membershipsByGroup[id]={};
   for(const uid of Object.keys(g.members||{})){
     const group=membershipView(event.registration,uid,id);
     if(!group||!membershipIds(event.registration,uid).includes(event.players?.[uid]?.groupId))continue;
     players[uid]={pseudo:group.pseudo};membershipsByGroup[id][uid]=true;
     const vote=event.votes?.[uid]||{};
     if(["tour1","tour2","tour3"].some(k=>list(vote[k]).length>0))eligibleUids.push(uid);
   }
 }
 let calculated;
 try{calculated=buildFinalResults({players,groups,membershipsByGroup,eligibleUids,votesByUid:event.votes||{},adminSelections:room.adminSelections||{},maxGroups:3});}
 catch{return fail("invalid_final_results");}
 // No national raw ballots or national full ranking are returned to players.
 const results={gameId,local:calculated.local,perPlayer:calculated.perPlayer,nationalTop:calculated.national.filter(p=>p.rank<=3).map(({pseudo,points,rank})=>({pseudo,points,rank})),nationalTotal:calculated.national.length};
 const next=stateWith(root,{...event,results});
 return {state:{...next,rooms:{...root.rooms,miss2027:{...room,votesOpen:false,connectionsOpen:false,finaleStarted:true}}},result:{accepted:true,total:results.nationalTotal}};
}

export function setVoteOpening(root,{gameId,open}){
 const room=root?.rooms?.miss2027;
 if(!room?.gameId||String(room.gameId)!==gameId)return fail("game_changed");
 if(typeof open!=="boolean")return fail("invalid_action");
 if(room.finaleStarted===true)return fail("game_finished");
 return {state:{...root,rooms:{...root.rooms,miss2027:{...room,votesOpen:open,registrationLocked:room.registrationLocked===true||open}}},result:{votesOpen:open}};
}

// Opening/closing connections must never replace registrations, players, ballots or chats.
export function setConnectionOpening(root,{gameId,open,now=0}){
 const room=root?.rooms?.miss2027;
 if(!room?.gameId||String(room.gameId)!==gameId)return fail("game_changed");
 if(typeof open!=="boolean")return fail("invalid_action");
 if(open&&room.finaleStarted===true)return fail("game_finished");
 return {state:{...root,rooms:{...root.rooms,miss2027:{...room,connectionsOpen:open,...(now>=REGISTRATION_OPEN_AT?{scheduledOpeningHandled:true}:{}),...(open?{demoEnabled:false}:{})}}},result:{connectionsOpen:open}};
}
// A control switch is not a reset. The entire event must survive unchanged.
export function protectedControlChange(root,operation){
 const next=operation(root);
 if(next.code)return next;
 if(!next.state||next.state.events!==root?.events||next.state.rooms?.miss2027?.gameId!==root?.rooms?.miss2027?.gameId)return fail("control_data_changed");
 return next;
}

export function scheduledOpening(root,now){
 const room=root?.rooms?.miss2027;
 if(now<REGISTRATION_OPEN_AT)return fail("schedule_not_due");
 if(!room?.gameId)return fail("schedule_not_initialized");
 if(room.scheduledOpeningHandled===true)return fail("schedule_already_handled");
 const blocked=room.finaleStarted===true||room.registrationLocked===true||room.votesOpen===true||Number(room.tour||1)!==1||Object.keys(root?.events?.miss2027?.votes||{}).length>0;
 return {state:{...root,rooms:{...root.rooms,miss2027:{...room,...(!blocked?{connectionsOpen:true,demoEnabled:false}:{}),scheduledOpeningHandled:true}}},result:{opened:!blocked&&room.connectionsOpen!==true,handled:true}};
}
