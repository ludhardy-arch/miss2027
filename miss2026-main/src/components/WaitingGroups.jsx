import React, {useState} from "react";

const LIMIT=3;
function Gear(){return <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 2h3.4l.5 2.5a7.9 7.9 0 0 1 1.8.8l2.2-1.4 2.4 2.4-1.4 2.2a7.9 7.9 0 0 1 .8 1.8l2.5.5v3.4l-2.5.5a7.9 7.9 0 0 1-.8 1.8l1.4 2.2-2.4 2.4-2.2-1.4a7.9 7.9 0 0 1-1.8.8l-.5 2.5h-3.4l-.5-2.5a7.9 7.9 0 0 1-1.8-.8l-2.2 1.4-2.4-2.4 1.4-2.2a7.9 7.9 0 0 1-.8-1.8l-2.5-.5v-3.4l2.5-.5a7.9 7.9 0 0 1 .8-1.8L3.4 6.3l2.4-2.4L8 5.3a7.9 7.9 0 0 1 1.8-.8L10.3 2Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="3.5" fill="#20477c" stroke="none"/></svg>}
function People(){return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 4a3 3 0 0 1 0 6m4 10v-2a6 6 0 0 0-4-5.7"/></svg>}
function Share(){return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>}
function Remove(){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-8h5"/></svg>}
export default function WaitingGroups({groups=[],buttonStyle,onJoin,onCreate,onInvite,onOwnerAction,onRename,access,pending=false,locked=false}){
 const count=groups.length;
 const [settings,setSettings]=useState(false);
 const canRename=!locked&&!!onRename;
 const hasSettings=canRename;
 const colors=["#cfb37f","#b5a2df","#91b7e7","#d0c0a3"];
 return <section className="waiting-group-card compact-group-panel">
  <style>{`
   .group-entry-lobby .compact-group-panel{position:relative;gap:15px!important;padding:17px 15px 20px!important}
   .compact-group-panel .compact-welcome-row{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;gap:12px;min-height:44px}
   .compact-group-panel .compact-welcome-row:not(:has(.compact-gear)){grid-template-columns:minmax(0,1fr)}
   .group-entry-lobby .compact-group-panel .compact-welcome{font-family:Georgia,serif;font-size:clamp(17px,4.7vw,24px)!important;letter-spacing:.035em;line-height:1.25;margin:0!important;padding:0!important;color:#ffe5ad;text-align:left!important;overflow-wrap:anywhere;text-wrap:balance}
   .compact-group-panel .compact-gear-wrap{position:relative;justify-self:end}
   .compact-group-panel .compact-group{position:relative;display:grid;gap:10px;min-width:0;box-sizing:border-box;border:1px solid #649ad5;border-radius:15px;padding:12px;background:linear-gradient(145deg,#172e5c88,#101c4788)}
   .compact-group-panel .compact-group+.compact-group{margin-top:0}
   .compact-group-panel .compact-group-header{display:block;text-align:center;padding:1px 0 8px;border-bottom:1px solid #649ad54d}
   .compact-group-panel .compact-group-name{margin:0!important;font:700 clamp(19px,5.5vw,25px)/1.3 Georgia,serif!important;letter-spacing:.08em;text-transform:uppercase;overflow-wrap:anywhere;color:#fff4dc!important}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-gear{position:static!important;justify-self:end;width:40px!important;min-width:40px!important;min-height:40px!important;height:40px!important;display:grid;place-items:center;padding:0!important;margin:0!important;border-radius:11px!important;border:1px solid #729bd1!important;background:#20477c!important;color:#fff4dc!important;box-shadow:none!important}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-gear svg{width:24px;height:24px;flex-shrink:0}
   .compact-group-panel .compact-menu{display:grid;gap:7px;background:#171d48;border:1px solid #9c79d0;border-radius:11px;padding:8px;text-align:left}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-menu-item{display:flex;align-items:center;gap:8px;justify-content:flex-start;background:#243967!important;color:#fff!important;border:1px solid #587fb7!important;box-shadow:none!important;border-radius:9px!important;min-height:44px!important;width:100%;margin:0!important;padding:9px 10px!important;font-size:14px!important;font-weight:650!important;text-align:left}
   .compact-group-panel details{min-width:0}
   .compact-group-panel summary{list-style:none;cursor:pointer}
   .compact-group-panel summary::-webkit-details-marker{display:none}
   .compact-group-panel summary:focus-visible,.compact-group-panel button:focus-visible{outline:2px solid #ffe3a2;outline-offset:3px}
   .compact-group-panel .compact-roster{border:0;border-radius:10px;background:rgba(38,70,126,.16);text-align:left;overflow:hidden}
   .compact-group-panel .compact-roster summary{padding:12px;display:grid;gap:9px}
   .compact-group-panel .compact-roster-title{display:flex;align-items:center;justify-content:space-between;font-size:16px;font-weight:700;color:#fff;gap:6px}
   .compact-group-panel .compact-chevron{font-size:21px;line-height:1;color:#d4e4ff;transition:transform .15s}
   .compact-group-panel details[open]>summary .compact-chevron{transform:rotate(90deg)}
   .compact-group-panel .compact-avatars{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
   .compact-group-panel .compact-avatar{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font-size:14px;font-weight:750;color:#14234c;border:1px solid #f4d6a5}
   .compact-group-panel .compact-avatar-more{background:#263b6d;color:#e8efff;border-color:#7996c7;font-size:12px}
   .compact-group-panel .compact-members{display:grid;gap:0;border-top:1px solid #5276ae66;padding:6px 12px}
   .compact-group-panel .compact-members .waiting-group-member{padding:8px 0;line-height:1.35;font-size:15px}
   .compact-group-panel .waiting-group-access{margin:0!important;min-width:0;width:100%;box-sizing:border-box}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel .waiting-group-access button{width:100%!important;max-width:100%!important;box-sizing:border-box!important;margin:0!important}
   .compact-group-panel .compact-count{display:flex;align-items:center;gap:10px;justify-content:center;color:#d5dff2;font-size:13px;margin:0}
   .compact-group-panel .compact-count:before,.compact-group-panel .compact-count:after{content:"";height:1px;flex:1;background:#91a5d34d}
   .compact-group-panel .compact-more>summary{display:flex;align-items:center;justify-content:center;gap:9px;color:#fff;font-size:15px;font-weight:650;line-height:1.35;padding:12px 10px;min-height:46px;box-sizing:border-box;border:1px solid #aa81d5;border-radius:12px;background:linear-gradient(115deg,#3b2865,#493175);text-decoration:none;box-shadow:none}
   .compact-group-panel .compact-more>summary>svg{flex-shrink:0;color:#e5ccff}
   .compact-group-panel .compact-more>summary .compact-chevron{margin-left:auto}
   .compact-group-panel .compact-more>summary>span:not(.compact-chevron){flex:1;text-align:center}
   .compact-group-panel .compact-extra-actions{display:grid;gap:8px;margin-top:8px}
   .compact-group-panel .compact-extra-actions button{min-height:45px!important}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-invite{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:40px!important;padding:7px 10px!important;margin:0!important;background:linear-gradient(110deg,#b94b24 0%,#c52c68 48%,#8136bd 100%)!important;border:1px solid #ff9acf!important;border-radius:10px!important;color:white!important;font-size:14px!important;font-weight:650!important;box-shadow:0 0 8px rgba(255,115,181,.55)!important}
   .compact-group-panel .compact-invite svg,.compact-group-panel .compact-remove svg{flex-shrink:0}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-remove{display:grid;place-items:center;flex:0 0 36px;width:36px!important;min-width:36px!important;height:36px;min-height:36px!important;padding:0!important;margin:0!important;border-radius:8px!important;background:linear-gradient(135deg,#9f1831,#cb3046)!important;border:1px solid #ff7285!important;color:#fff4f5!important;box-shadow:none!important}
   .compact-group-panel .compact-requests{border:1px solid #b88ad6;border-radius:10px;background:#30234e;padding:9px;text-align:left;font-size:13px;color:#ffe1a0}
   .compact-group-panel .compact-requests summary{display:flex;justify-content:space-between;gap:6px;font-weight:650}
   .compact-group-panel .compact-request{display:grid;gap:7px;padding-top:10px;color:#e5eafa;overflow-wrap:anywhere}
   .compact-group-panel .compact-request-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-accept,.tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-refuse{padding:9px 5px!important;min-height:40px!important;border-radius:8px!important;color:white!important;font-size:13px!important;box-shadow:none!important;border:1px solid #7d9d90!important;background:#235e4a!important}
   .tv-login-shell.tv-show-v3 .group-entry-panel .compact-group-panel button.compact-refuse{background:#632c43!important;border-color:#ae6279!important}
   .compact-group-panel .compact-note{font-size:13px;color:#e1c98f;margin:6px 0 0;line-height:1.4}
  `}</style>
  {count>0&&<div className="compact-welcome-row">
   <h2 className="compact-welcome">Bienvenue {groups[0].pseudo} !</h2>
   {hasSettings&&<div className="compact-gear-wrap"><button type="button" className="compact-gear" aria-label="Options de mon compte" aria-expanded={settings} aria-controls="compact-account-options" onClick={()=>setSettings(open=>!open)} disabled={pending}><Gear/></button></div>}
  </div>}
  {settings&&hasSettings&&<div className="compact-menu" id="compact-account-options">
   {canRename&&<button type="button" className="compact-menu-item" disabled={pending} onClick={()=>{setSettings(false);onRename();}}>✎ Modifier mon pseudo</button>}
  </div>}
  {groups.map(group=>{
   const members=group.members||[];
   const total=group.memberCount??members.length;
   const requests=group.rejoinRequests?.length||0;
   const canManage=group.isOwner&&!!onOwnerAction;
   const groupLocked=locked||group.locked===true;
   const canInvite=group.isOwner&&!!onInvite;
   return <article className="compact-group" key={group.id}>
    <div className="compact-group-header"><h3 className="compact-group-name">{group.name}</h3></div>
    {canInvite&&<button type="button" className="compact-invite" disabled={pending||groupLocked||total>=30} onClick={()=>onInvite(group.id)}><Share/><span>Inviter mes amis</span></button>}
    {canManage&&requests>0&&<details className="compact-requests"><summary>🔔 {requests} demande{requests>1?"s":""} de réintégration <span aria-hidden="true">⌄</span></summary>{group.rejoinRequests.map(request=><div key={request.uid} className="compact-request"><span>{request.pseudo} souhaite revenir dans le groupe.</span><div className="compact-request-actions"><button type="button" className="compact-accept" disabled={pending||groupLocked} onClick={()=>onOwnerAction(group.id,"accept_rejoin",request.uid)}>Accepter</button><button type="button" className="compact-refuse" disabled={pending||groupLocked} onClick={()=>onOwnerAction(group.id,"refuse_rejoin",request.uid)}>Refuser</button></div></div>)}</details>}
    <details className="compact-roster">
     <summary>
      <span className="compact-roster-title"><span>Participants ({total}/30)</span><span className="compact-chevron" aria-hidden="true">›</span></span>
      {members.length>0&&<span className="compact-avatars" aria-hidden="true">{members.slice(0,7).map((member,i)=><span key={member.id||member.pseudo} className="compact-avatar" style={{background:member.isOwner?"#b5a2df":colors[i%colors.length]}}>{Array.from(String(member.pseudo||"?").trim())[0]?.toUpperCase()||"?"}</span>)}{total>7&&<span className="compact-avatar compact-avatar-more">+{total-7}</span>}</span>}
     </summary>
     <div className="compact-members">{members.map(member=><div key={member.id||member.pseudo} className="waiting-group-member"><span aria-hidden="true" style={{flexShrink:0,color:member.isOwner?"#ffe1a0":"#d7e8ff"}}>{member.isOwner?"♛":"●"}</span><span style={{minWidth:0,flex:1,overflowWrap:"anywhere"}}>{member.pseudo}{member.isOwner?" · Créateur":""}</span>{canManage&&!member.isOwner&&member.id&&<button type="button" className="compact-remove" title={"Retirer "+member.pseudo} aria-label={"Retirer "+member.pseudo+" du groupe "+group.name} disabled={pending||groupLocked} onClick={()=>{if(window.confirm("Retirer "+member.pseudo+" du groupe "+group.name+" ?"))void onOwnerAction(group.id,"remove",member.id);}}><Remove/></button>}</div>)}</div>
    </details>
   </article>;
  })}
  {access&&<div className="waiting-group-access">{access}</div>}
  {count>0&&<p className="compact-count">{count} groupe{count>1?"s":""} sur {LIMIT}</p>}
  {count>0&&count<LIMIT&&<details className="compact-more">
   <summary><People/><span>Autres options de groupe</span><span className="compact-chevron" aria-hidden="true">›</span></summary>
   <div className="compact-extra-actions">
    <button type="button" className="group-entry-blue waiting-group-action waiting-group-add waiting-group-join" style={buttonStyle} onClick={onJoin} disabled={pending||locked||!onJoin}>{count===1?"Intégrer un deuxième groupe":"Intégrer un troisième groupe"}</button>
    <button type="button" className="group-entry-blue waiting-group-action waiting-group-add waiting-group-create" style={buttonStyle} onClick={onCreate} disabled={pending||locked||!onCreate}>Créer un groupe supplémentaire</button>
    {locked&&<p role="status" className="compact-note">🔒 Inscriptions aux groupes fermées : le concours a commencé ou les votes ont déjà été ouverts.</p>}
    {!locked&&(!onJoin||!onCreate)&&<p role="status" className="compact-note">Groupes supplémentaires : en préparation sur le site test.</p>}
   </div>
  </details>}
 </section>;
}
