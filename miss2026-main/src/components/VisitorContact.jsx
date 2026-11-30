import React,{useState,useRef} from "react";
const input={width:"100%",boxSizing:"border-box",padding:11,background:"#10213d",color:"#fff",border:"1px solid #718cbe",borderRadius:9,font:"inherit"};
export default function VisitorContact({request,ready}){
 const [open,setOpen]=useState(false),[name,setName]=useState(""),[email,setEmail]=useState(""),[text,setText]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 const nonce=useRef(null),locked=useRef(false);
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
 return <section style={{maxWidth:540,margin:"20px auto 0",padding:"0 12px",textAlign:"center"}}>
  <button type="button" aria-expanded={open} aria-controls="visitor-contact" onClick={()=>setOpen(v=>!v)} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:10,width:"fit-content",maxWidth:"100%",boxSizing:"border-box",minHeight:42,padding:"9px 22px",border:"1.5px solid #f4cf77",borderRadius:999,background:"linear-gradient(110deg,#173b78,#2459a1)",color:"#fff",fontWeight:700,fontSize:14,lineHeight:1.25,boxShadow:"none",textTransform:"none",letterSpacing:"normal"}}>
   <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="2" y="12" width="5" height="7" rx="2"/><rect x="17" y="12" width="5" height="7" rx="2"/><path d="M19 19c0 3-3 3-6 3"/><path d="M11 22h2"/></svg>
   <span>Contacter l’assistance</span>
  </button>
  {open&&<form id="visitor-contact" onSubmit={send} style={{display:"grid",gap:12,textAlign:"left",background:"#172a4a",border:"1px solid #6785b3",borderRadius:13,padding:15,marginTop:8,color:"#e5efff"}}>
   <strong style={{color:"#ffe1a0"}}>Un avis, une question, une suggestion ?</strong>
   <small>Écris directement au créateur du jeu, même sans inscription. Ton message n’est pas public.</small>
   <label>Prénom ou pseudo (facultatif)<input style={input} value={name} onChange={e=>setName(e.target.value)} maxLength={60} disabled={busy}/></label>
   <label>Adresse e-mail (facultative, pour une réponse)<input style={input} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} disabled={busy}/></label>
   <label>Ton message<textarea style={{...input,minHeight:110,resize:"vertical"}} required maxLength={1000} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/><small>{text.length}/1 000</small></label>
   <small style={{color:"#bed1ed"}}>Le message et les coordonnées éventuellement fournies sont transmis à l’administrateur du jeu pour traiter ta demande. N’y indique aucune donnée sensible.</small>
   <button type="submit" disabled={busy||!ready||!text.trim()} style={{background:"#176b48",border:"1px solid #81e3ad",color:"white",padding:12,borderRadius:10,fontWeight:800}}>{busy?"Envoi…":!ready?"Connexion…":"Envoyer mon message"}</button>
   {status&&<p role="status" style={{margin:0,color:status.startsWith("✓")?"#9df3bd":"#ffcfad"}}>{status}</p>}
  </form>}
 </section>;
}
