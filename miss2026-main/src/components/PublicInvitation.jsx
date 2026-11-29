import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import BackNav from "./BackNav";
import "./InvitationPreview.css";
import "./PublicInvitation.css";
import {PUBLIC_INVITATION_URL,publicFacebookShareUrl} from "./publicInvitation.mjs";
export default function PublicInvitation(){
 const [open,setOpen]=useState(false),[status,setStatus]=useState("");
 const panel=useRef(null),trigger=useRef(null),field=useRef(null),sharing=useRef(false);
 useEffect(()=>{
   if(!open)return;
   const previous=document.body.style.overflow;document.body.style.overflow="hidden";panel.current?.focus();
   return()=>{document.body.style.overflow=previous;trigger.current?.focus();};
 },[open]);
 async function copy(){
   try{await navigator.clipboard.writeText(PUBLIC_INVITATION_URL);setStatus("Lien copié !");}
   catch{field.current?.focus();field.current?.select();setStatus("Sélectionne et copie le lien.");}
 }
 async function share(){
   if(sharing.current)return;
   if(!navigator.share){await copy();return;}
   sharing.current=true;setStatus("");
   try{await navigator.share({url:PUBLIC_INVITATION_URL});}
   catch(e){if(e.name!=="AbortError")setStatus("Partage indisponible. Tu peux copier le lien.");}
   finally{sharing.current=false;}
 }
 const close=()=>setOpen(false);
 return <div className="public-invitation-wrap">
   <button type="button" ref={trigger} className="public-invitation-trigger" onClick={()=>{setStatus("");setOpen(true);}}>↗ Partager le jeu</button>
   {open&&createPortal(<div className="miss-invite-overlay"><section className="miss-invite-panel miss-invite-menu public-invitation-panel" role="dialog" aria-modal="true" aria-label="Invitation générale au jeu" tabIndex={-1} ref={panel} onKeyDown={e=>{if(e.key==="Escape")close();}}>
     <BackNav label="Retour" onBack={close} embedded/>
     <div className="miss-invite-card">
       <div className="miss-invite-crown"><img src="/images/couronne-prestige.svg" alt=""/></div>
       <div className="miss-invite-kicker">INVITATION À JOUER</div>
       <h2>MISS FRANCE 2027</h2>
       <p className="public-invitation-tagline">Qui aura le meilleur pronostic ?</p>
       <div className="miss-invite-date">Samedi 12 décembre à 21 h</div>
       <div className="miss-invite-opening">Ouverture du jeu à 20 h 40</div>
       <div className="miss-invite-goldline"><i/></div>
       <p>Joue seul, entre amis ou en famille !</p>
       <p className="miss-invite-hint">Invitation générale · aucun groupe imposé, aucun mot de passe.</p>
     </div>
     <button type="button" className="public-invitation-share" onClick={()=>void share()}>Partager mon invitation</button>
     <a className="public-invitation-facebook" href={publicFacebookShareUrl()} target="_blank" rel="noopener noreferrer">Partager sur Facebook</a>
     <button type="button" className="miss-invite-secondary" onClick={()=>void copy()}>Copier le lien du jeu</button>
     <input ref={field} className="miss-invite-secret public-invitation-link" aria-label="Lien public du jeu" readOnly value={PUBLIC_INVITATION_URL} onFocus={e=>e.target.select()}/>
     {status&&<p role="status" className="miss-invite-status">{status}</p>}
   </section></div>,document.body)}
 </div>;
}
