import React,{useState,useRef,useEffect} from "react";
import {createPortal} from "react-dom";
const input={display:"block",width:"100%",boxSizing:"border-box",marginTop:5,padding:10,background:"#10213d",color:"#fff",border:"1px solid #718cbe",borderRadius:9,font:"inherit",fontSize:16};
export default function VisitorContact({request,ready}){
 const [open,setOpen]=useState(false),[name,setName]=useState(""),[email,setEmail]=useState(""),[text,setText]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 const nonce=useRef(null),locked=useRef(false),dialogRef=useRef(null),triggerRef=useRef(null);
 useEffect(()=>{const dialog=dialogRef.current;if(!dialog)return;if(open&&!dialog.open)dialog.showModal();else if(!open&&dialog.open)dialog.close();},[open]);
 async function send(e){
  e.preventDefault();if(locked.current||!ready||!text.trim())return;
  locked.current=true;setBusy(true);setStatus("");
  try{
   if(!nonce.current)nonce.current=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
   const data=await request("/visitor/contact",{nonce:nonce.current,name:name.trim(),email:email.trim(),text:text.trim()});
   if(data.sent!==true)throw Error("Envoi non confirmé.");
   setStatus("✓ Ton message a bien été envoyé. Merci !");setName("");setEmail("");setText("");nonce.current=null;
  }catch(e){setStatus(e.code==="inbox_full"?"La boîte de messages est pleine. Réessaie plus tard.":e.code==="too_many_requests"?"Trop de tentatives. Réessaie dans quelques minutes.":"Envoi non confirmé. Tu peux réessayer sans perdre ton message.");}
  finally{locked.current=false;setBusy(false);}
 }
 return createPortal(<>
  <button ref={triggerRef} type="button" aria-label="Contacter l’assistance" title="Contacter l’assistance" aria-haspopup="dialog" aria-expanded={open} aria-controls="visitor-contact-dialog" onClick={()=>setOpen(true)} style={{position:"fixed",bottom:"max(20px, env(safe-area-inset-bottom))",left:"max(20px, env(safe-area-inset-left))",width:55,height:55,minHeight:55,padding:0,margin:0,display:"flex",alignItems:"center",justifyContent:"center",boxSizing:"border-box",border:"2px solid #f4cf77",borderRadius:"50%",background:"linear-gradient(145deg,#173b78,#2459a1)",color:"#fff",zIndex:2147483647,boxShadow:"0 4px 14px #0006"}}>
   <svg aria-hidden="true" width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="2" y="12" width="5" height="7" rx="2"/><rect x="17" y="12" width="5" height="7" rx="2"/><path d="M19 19c0 3-3 3-6 3"/><path d="M11 22h2"/></svg>
  </button>
  <dialog ref={dialogRef} id="visitor-contact-dialog" aria-labelledby="visitor-contact-title" onClose={()=>{setOpen(false);triggerRef.current?.focus({preventScroll:true});}} style={{position:"fixed",inset:"auto auto max(84px, calc(env(safe-area-inset-bottom) + 64px)) max(12px, env(safe-area-inset-left))",margin:0,width:"min(360px, calc(100vw - 24px))",maxWidth:"calc(100vw - 24px)",maxHeight:"min(650px, calc(100dvh - 104px))",boxSizing:"border-box",overflowY:"auto",padding:15,border:"1px solid #e5c27e",borderRadius:16,background:"#172a4a",color:"#e5efff",boxShadow:"0 10px 40px #0009"}}>
   <style>{"#visitor-contact-dialog::backdrop{background:rgba(5,12,30,.48)}"}</style>
   <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:12}}><h2 id="visitor-contact-title" style={{margin:0,fontSize:18,color:"#ffe1a0"}}>Contacter l’assistance</h2><button type="button" aria-label="Fermer l’assistance" onClick={()=>setOpen(false)} style={{width:36,height:36,minHeight:36,flexShrink:0,padding:0,margin:0,border:"1px solid #7d96bf",borderRadius:9,background:"#243e68",color:"#fff",boxShadow:"none"}}>✕</button></div>
  <form id="visitor-contact" onSubmit={send} style={{display:"grid",gap:12,textAlign:"left",color:"#e5efff"}}>
   <strong style={{color:"#ffe1a0"}}>Un avis, une question, une suggestion ?</strong>
   <small>Écris directement au créateur du jeu, même sans inscription. Ton message n’est pas public.</small>
   <label>Prénom ou pseudo (facultatif)<input style={input} value={name} onChange={e=>setName(e.target.value)} maxLength={60} disabled={busy}/></label>
   <label>Adresse e-mail (facultative, pour une réponse)<input style={input} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} disabled={busy}/></label>
   <label>Ton message<textarea style={{...input,minHeight:110,resize:"vertical"}} required maxLength={1000} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/><small>{text.length}/1 000</small></label>
   <small style={{color:"#bed1ed"}}>Le message et les coordonnées éventuellement fournies sont transmis à l’administrateur du jeu pour traiter ta demande. N’y indique aucune donnée sensible.</small>
   <button type="submit" disabled={busy||!ready||!text.trim()} style={{background:"#176b48",border:"1px solid #81e3ad",color:"white",padding:12,borderRadius:10,fontWeight:800}}>{busy?"Envoi…":!ready?"Connexion…":"Envoyer mon message"}</button>
   {status&&<p role="status" style={{margin:0,color:status.startsWith("✓")?"#9df3bd":"#ffcfad"}}>{status}</p>}
  </form>
  </dialog>
 </>,document.body);
}
