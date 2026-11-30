import React,{useCallback,useEffect,useRef,useState} from "react";
export default function AdminFeedback({request,unread,visitor=false}){
 const [open,setOpen]=useState(false),[messages,setMessages]=useState([]),[error,setError]=useState(""),[loading,setLoading]=useState(false),[busy,setBusy]=useState(null),[limit,setLimit]=useState(30),[localUnread,setLocalUnread]=useState(null);
 const [drafts,setDrafts]=useState({});const replyNonces=useRef({}),replyLock=useRef(false);
 const api=useRef(request);api.current=request;
 const generation=useRef(0);
 const refresh=useCallback(async()=>{
  const seq=++generation.current;setLoading(true);setError("");
  try{const data=await api.current(visitor?"/admin/visitor-inbox":"/admin/feedback");if(!Array.isArray(data.messages))throw Error("Réponse invalide.");if(seq===generation.current){setMessages(data.messages);setLocalUnread(data.unread);}}
  catch(e){if(seq===generation.current)setError(e.message);}
  finally{if(seq===generation.current)setLoading(false);}
 },[visitor]);
 useEffect(()=>{setLocalUnread(null);},[unread,visitor]);
 useEffect(()=>{if(open)void refresh();},[open,unread,refresh]);
 useEffect(()=>{if(!visitor||!open)return;const timer=setInterval(()=>{if(document.visibilityState==="visible"&&!replyLock.current&&!busy)void refresh();},15000);return()=>clearInterval(timer);},[visitor,open,busy,refresh]);
 async function mark(id){
  if(busy)return;setBusy(id);setError("");
  try{const result=await api.current(visitor?"/admin/visitor-inbox":"/admin/feedback",visitor?{id,action:"read"}:{id});if(result.read!==true)throw Error("Lecture non confirmée.");await refresh();}
  catch(e){setError(e.message);}
  finally{setBusy(null);}
 }
 async function reply(id){
  const text=(drafts[id]||"").trim();if(busy||replyLock.current||!text)return;
  replyLock.current=true;setBusy(id);setError("");
  try{
   if(!replyNonces.current[id])replyNonces.current[id]=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
   const result=await api.current("/admin/visitor-inbox",{id,action:"reply",nonce:replyNonces.current[id],text});
   if(result.sent!==true)throw Error("Envoi non confirmé.");
   delete replyNonces.current[id];setDrafts(d=>({...d,[id]:""}));await refresh();
  }catch(e){setError("Réponse non confirmée. "+e.message);}
  finally{replyLock.current=false;setBusy(null);}
 }
 async function remove(id){
  if(busy||!window.confirm("Supprimer définitivement ce message ?"))return;
  setBusy(id);setError("");
  try{const result=await api.current("/admin/visitor-inbox",{id,action:"delete"});if(result.deleted!==true)throw Error("Suppression non confirmée.");await refresh();}
  catch(e){setError(e.message);}finally{setBusy(null);}
 }
 const count=localUnread??unread;
 const date=value=>new Date(value).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"});
 const Wrapper=visitor?React.Fragment:"section";
 return <Wrapper {...(visitor?{}:{className:"regie-panel",style:{margin:"12px 0",padding:14,border:"1px solid #9e77e8",borderRadius:14}})}>
  {visitor?<button type="button" className="regie-kpi regie-inbox-tile" aria-expanded={open} aria-controls="regie-visitor-inbox" data-regie-alert={count>0?"true":undefined} onClick={()=>setOpen(v=>!v)}>
   <span className="regie-kpi-icon" aria-hidden="true">✉</span>
   <strong className="regie-service-count" style={{color:count>0?"#9df3bd":undefined}}>{count===undefined?"…":count+" non lu"+(count>1?"s":"")}</strong>
   <span>BOÎTE DE MESSAGES {open?"⌃":"⌄"}</span>
  </button>:<button type="button" aria-expanded={open} data-regie-alert={count>0?"true":undefined} onClick={()=>setOpen(v=>!v)} style={{width:"100%",background:"#50218e",border:"1px solid #d3a0ff",borderRadius:10,color:"#fff",fontWeight:800,padding:12}}>✉ {visitor?"BOÎTE DE MESSAGES":"RETOURS DES JOUEURS"} {count===undefined?"":count>0?" · "+count+" non lu"+(count>1?"s":""):" · Aucun non lu"} {open?"⌃":"⌄"}</button>}
  {open&&<div id={visitor?"regie-visitor-inbox":undefined} className={visitor?"regie-expand regie-kpi-detail regie-inbox-detail":undefined} style={{display:"grid",gap:10,marginTop:visitor?0:12}}>
   <p className="regie-muted">{visitor?"Conversations privées avec les visiteurs. Réponds ici : ils retrouveront tes messages sur leur navigateur.":"Messages privés conservés après les remises à zéro."}</p>
   <button type="button" disabled={loading||!!busy} onClick={()=>void refresh()}>{loading?"Actualisation…":"Actualiser"}</button>
   {error&&<p role="alert" style={{color:"#ffb5b5"}}>{error}</p>}
   {!loading&&!error&&!messages.length&&<p>{visitor?"Aucun message pour le moment.":"Aucun retour pour le moment."}</p>}
   {messages.slice(0,limit).map(m=><article key={m.id} style={{padding:12,border:"1px solid "+(m.read?"#52688f":"#d8b3ff"),background:m.read?"#13213e":"#30204f",borderRadius:10,textAlign:"left",overflowWrap:"anywhere"}}>
    <div style={{display:"flex",flexWrap:"wrap",justifyContent:"space-between",gap:8}}><strong>{m.pseudo}{!m.read&&" · Nouveau"}</strong><small>{date(m.createdAt)}</small></div>
    {visitor&&m.email&&<p style={{fontSize:13}}>E-mail : <a href={"mailto:"+encodeURIComponent(m.email)} style={{color:"#a7d6ff"}}>{m.email}</a></p>}
    {visitor&&m.kind==="thread"?<>
     <div style={{display:"grid",gap:8,maxHeight:320,overflowY:"auto",margin:"12px 0",padding:4}}>{m.messages.map(x=><div key={x.seq} style={{padding:10,borderRadius:10,background:x.side==="admin"?"#174b3c":"#294571",marginLeft:x.side==="admin"?20:0,marginRight:x.side==="visitor"?20:0}}><strong style={{fontSize:12,color:x.side==="admin"?"#9df3bd":"#dce8ff"}}>{x.side==="admin"?"Moi · Assistance":m.pseudo}</strong><p style={{whiteSpace:"pre-wrap",margin:"5px 0",lineHeight:1.45}}>{x.text}</p><small style={{color:"#c1d0e7"}}>{date(x.createdAt)}</small></div>)}</div>
     <form onSubmit={e=>{e.preventDefault();void reply(m.id);}} style={{display:"grid",gap:8,margin:"10px 0"}}>
      <label style={{fontSize:13}}>Répondre au visiteur<textarea value={drafts[m.id]||""} onChange={e=>setDrafts(d=>({...d,[m.id]:e.target.value}))} disabled={!!busy} maxLength={1000} placeholder="Écris ta réponse…" style={{display:"block",width:"100%",boxSizing:"border-box",minHeight:80,marginTop:5,fontSize:16,padding:10,borderRadius:9}}/></label>
      <button type="submit" disabled={!!busy||!(drafts[m.id]||"").trim()} style={{background:"#176b48",border:"1px solid #81e3ad",color:"#fff",fontSize:14,padding:10}}>Envoyer la réponse</button>
     </form>
    </>:<><p style={{whiteSpace:"pre-wrap",margin:"12px 0",lineHeight:1.5}}>{m.text}</p>{visitor&&<small style={{display:"block",marginBottom:10,color:"#c4d5ef"}}>Ancien message : réponse intégrée indisponible.</small>}</>}
    {!m.read?<button type="button" disabled={!!busy||loading} onClick={()=>void mark(m.id)}>{busy===m.id?"Enregistrement…":"Marquer comme lu"}</button>:<small style={{color:"#a4e2bd"}}>✓ Lu</small>}
    {visitor&&<button type="button" disabled={!!busy||loading} onClick={()=>void remove(m.id)} style={{marginLeft:8,background:"#71334b",color:"#fff"}}>Supprimer</button>}
   </article>)}
   {limit<messages.length&&<button type="button" onClick={()=>setLimit(n=>n+30)}>Voir plus de messages ({messages.length-limit})</button>}
  </div>}
 </Wrapper>;
}
