import React,{useState,useRef,useEffect} from "react";
import {createPortal} from "react-dom";
const input={display:"block",width:"100%",boxSizing:"border-box",marginTop:5,padding:10,background:"#10213d",color:"#fff",border:"1px solid #718cbe",borderRadius:9,font:"inherit",fontSize:16};
export default function VisitorContact({request,ready}){
 const [open,setOpen]=useState(false),[name,setName]=useState(""),[text,setText]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState(""),[thread,setThread]=useState({messages:[],unread:0,name:""});
 const nonce=useRef(null),locked=useRef(false),dialogRef=useRef(null),triggerRef=useRef(null),requestRef=useRef(request),epoch=useRef(0),lastRead=useRef(0);
 requestRef.current=request;
 const storageKey="miss2027-support-secret-v2";
 const secret=()=>{try{const s=localStorage.getItem(storageKey);return /^[a-f0-9]{64}$/.test(s||"")?s:null;}catch{return null;}};
 const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,"0")).join("");
 const [hasSecret,setHasSecret]=useState(()=>!!secret());
 useEffect(()=>{const dialog=dialogRef.current;if(!dialog)return;if(open&&!dialog.open)dialog.showModal();else if(!open&&dialog.open)dialog.close();},[open]);
 useEffect(()=>{
  let active=true,inFlight=false,timer;
  const refresh=async()=>{
   const s=secret();if(!active||inFlight||!ready||!s||document.visibilityState==="hidden"||locked.current)return;
   inFlight=true;const e=epoch.current;
   try{
    const v=await requestRef.current("/visitor/conversation",{secret:s,action:"view"});
    if(!active||e!==epoch.current||!Array.isArray(v.messages))return;
    setThread(v);
    if(open&&v.unread>0){
     const through=v.messages.filter(m=>m.side==="admin").at(-1)?.seq;
     if(through&&through>lastRead.current){const ack=await requestRef.current("/visitor/conversation",{secret:s,action:"read",through});if(ack.read&&active&&e===epoch.current){lastRead.current=through;setThread(x=>({...x,unread:0}));}}
    }
   }catch{}finally{inFlight=false;}
  };
  const sync=()=>{const exists=!!secret();setHasSecret(exists);if(!exists){setThread({messages:[],unread:0,name:""});lastRead.current=0;}else void refresh();};
  if(hasSecret&&ready){void refresh();timer=setInterval(refresh,open?12000:60000);}
  window.addEventListener("storage",sync);window.addEventListener("online",refresh);document.addEventListener("visibilitychange",refresh);
  return()=>{active=false;clearInterval(timer);window.removeEventListener("storage",sync);window.removeEventListener("online",refresh);document.removeEventListener("visibilitychange",refresh);};
 },[open,ready,hasSecret]);
 async function send(e){
  e.preventDefault();if(locked.current||!ready||!text.trim())return;
  locked.current=true;epoch.current++;setBusy(true);setStatus("");
  try{
   let s=secret();
   if(!s){s=randomHex(32);localStorage.setItem(storageKey,s);if(secret()!==s)throw Error("storage");}
   if(!nonce.current)nonce.current=randomHex(16);
   const data=await request("/visitor/conversation",{secret:s,action:"send",nonce:nonce.current,name:name.trim(),text:text.trim()});
   if(data.sent!==true)throw Error("Envoi non confirmé.");
   setStatus("✓ Message envoyé.");setText("");nonce.current=null;
   const v=await request("/visitor/conversation",{secret:s,action:"view"}).catch(()=>null);
   if(v&&Array.isArray(v.messages))setThread(v);
  }catch(e){setStatus(e.code==="inbox_full"?"L’assistance a atteint sa capacité. Réessaie plus tard.":e.code==="too_many_requests"?"Trop de tentatives. Réessaie dans quelques minutes.":"Envoi non confirmé. Tu peux réessayer sans perdre ton message. Autorise le stockage local du navigateur si nécessaire.");}
  finally{locked.current=false;setBusy(false);setHasSecret(!!secret());}
 }
 const formatDate=t=>new Date(t).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
 return createPortal(<>
  <button ref={triggerRef} type="button" aria-label={"Contacter l’assistance"+(thread.unread?" · "+thread.unread+" réponse(s) non lue(s)":"")} title="Contacter l’assistance" aria-haspopup="dialog" aria-expanded={open} aria-controls="visitor-contact-dialog" onClick={()=>setOpen(true)} style={{position:"fixed",bottom:"max(20px, env(safe-area-inset-bottom))",left:"max(20px, env(safe-area-inset-left))",width:55,height:55,minHeight:55,padding:0,margin:0,display:"flex",alignItems:"center",justifyContent:"center",boxSizing:"border-box",border:"2px solid #f4cf77",borderRadius:"50%",background:"linear-gradient(145deg,#173b78,#2459a1)",color:"#fff",zIndex:2147483647,boxShadow:"0 4px 14px #0006"}}>
   <svg aria-hidden="true" width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="2" y="12" width="5" height="7" rx="2"/><rect x="17" y="12" width="5" height="7" rx="2"/><path d="M19 19c0 3-3 3-6 3"/><path d="M11 22h2"/></svg>
   {thread.unread>0&&<span style={{position:"absolute",top:-5,right:-5,minWidth:22,height:22,padding:"0 4px",boxSizing:"border-box",display:"grid",placeItems:"center",background:"#d81840",border:"1px solid #fff",borderRadius:99,color:"#fff",fontSize:12,fontWeight:800}}>{thread.unread}</span>}
  </button>
  <dialog ref={dialogRef} id="visitor-contact-dialog" aria-labelledby="visitor-contact-title" onClose={()=>{setOpen(false);triggerRef.current?.focus({preventScroll:true});}} style={{position:"fixed",inset:"auto auto max(84px, calc(env(safe-area-inset-bottom) + 64px)) max(12px, env(safe-area-inset-left))",margin:0,width:"min(360px, calc(100vw - 24px))",maxWidth:"calc(100vw - 24px)",maxHeight:"min(650px, calc(100dvh - 104px))",boxSizing:"border-box",overflowY:"auto",padding:15,border:"1px solid #e5c27e",borderRadius:16,background:"#172a4a",color:"#e5efff",boxShadow:"0 10px 40px #0009"}}>
   <style>{"#visitor-contact-dialog::backdrop{background:rgba(5,12,30,.48)}"}</style>
   <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:12}}><h2 id="visitor-contact-title" style={{margin:0,fontSize:18,color:"#ffe1a0"}}>Contacter l’assistance</h2><button type="button" aria-label="Fermer l’assistance" onClick={()=>setOpen(false)} style={{width:36,height:36,minHeight:36,flexShrink:0,padding:0,margin:0,border:"1px solid #7d96bf",borderRadius:9,background:"#243e68",color:"#fff",boxShadow:"none"}}>✕</button></div>
  <form id="visitor-contact" onSubmit={send} style={{display:"grid",gap:12,textAlign:"left",color:"#e5efff"}}>
   <small style={{lineHeight:1.45}}>Échange privé avec l’assistance du jeu. Retrouve tes réponses en revenant sur ce même navigateur, sans effacer ses données.</small>
   {thread.messages.length>0&&<div aria-label="Conversation avec l’assistance" style={{display:"grid",gap:8,maxHeight:"min(260px,35dvh)",overflowY:"auto",padding:5}}>
    {thread.messages.map(m=><div key={m.seq} style={{padding:10,borderRadius:10,background:m.side==="admin"?"#174b3c":"#294571",marginLeft:m.side==="visitor"?24:0,marginRight:m.side==="admin"?24:0,overflowWrap:"anywhere"}}><strong style={{fontSize:12,color:m.side==="admin"?"#9df3bd":"#dce8ff"}}>{m.side==="admin"?"Assistance":"Toi"}</strong><p style={{whiteSpace:"pre-wrap",margin:"5px 0",fontSize:14}}>{m.text}</p><small style={{color:"#bdcee9",fontSize:11}}>{formatDate(m.createdAt)}</small></div>)}
   </div>}
   {!thread.messages.length&&<label>Prénom ou pseudo (facultatif)<input style={input} value={name} onChange={e=>setName(e.target.value)} maxLength={60} disabled={busy}/></label>}
   <label>Ton message<textarea style={{...input,minHeight:85,resize:"vertical"}} required maxLength={1000} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/><small>{text.length}/1 000</small></label>
   <small style={{color:"#bed1ed"}}>Ne communique aucune donnée sensible. La conversation est réservée à ce navigateur et à l’administrateur.</small>
   <button type="submit" disabled={busy||!ready||!text.trim()} style={{background:"#176b48",border:"1px solid #81e3ad",color:"white",padding:12,borderRadius:10,fontWeight:800}}>{busy?"Envoi…":!ready?"Connexion…":"Envoyer mon message"}</button>
   {status&&<p role="status" style={{margin:0,color:status.startsWith("✓")?"#9df3bd":"#ffcfad"}}>{status}</p>}
  </form>
  </dialog>
 </>,document.body);
}
