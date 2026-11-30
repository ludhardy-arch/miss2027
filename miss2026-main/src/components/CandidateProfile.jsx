import React,{useLayoutEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {CANDIDATE_PROFILES} from "../data/candidateProfiles.mjs";
import "./CandidateProfile.css";

export function CandidateInfoButton({candidate,onOpen}){
 return <button type="button" className="candidate-info-corner"
  aria-label={"Découvrir Miss "+candidate.label} aria-haspopup="dialog"
  title={"Fiche de Miss "+candidate.label}
  onClick={event=>{event.stopPropagation();onOpen(candidate);}}>
  <span aria-hidden="true">i</span>
 </button>;
}

export default function CandidateProfile({candidate,onClose}){
 const dialogRef=useRef(null);
 const closeRef=useRef(null);
 useLayoutEffect(()=>{
  const dialog=dialogRef.current;
  const focused=document.activeElement;
  const body=document.body,html=document.documentElement;
  const prevBody=body.style.overflow,prevHtml=html.style.overflow;
  body.style.overflow="hidden";html.style.overflow="hidden";
  dialog.showModal();
  closeRef.current?.focus({preventScroll:true});
  return()=>{
   if(dialog.open)dialog.close();
   body.style.overflow=prevBody;html.style.overflow=prevHtml;
   if(focused?.isConnected)focused.focus({preventScroll:true});
  };
 },[]);
 const p=CANDIDATE_PROFILES[candidate.id];
 const sections=p?[
  ["Son parcours",p.career],["Son ambition",p.ambition],
  ["Ses passions",p.passion],["Ses engagements",p.cause],["À savoir",p.detail]
 ].filter(([,value])=>value):[];
 return createPortal(
  <dialog ref={dialogRef} className="candidate-profile-dialog" aria-labelledby="candidate-profile-title"
   onClick={event=>event.stopPropagation()}
   onCancel={event=>{event.preventDefault();onClose();}}>
   <header className="candidate-profile-header">
    <div aria-hidden="true">♛ MISS FRANCE 2027</div>
    <h2 id="candidate-profile-title">MISS {candidate.id===31?"SAINT-MARTIN ET SAINT-BARTHÉLEMY":candidate.label.toUpperCase()}</h2>
    <button ref={closeRef} type="button" className="candidate-profile-close" aria-label="Fermer la fiche et revenir au jeu" onClick={onClose}>×</button>
   </header>
   <div className="candidate-profile-scroll">
    <img className="candidate-profile-portrait" src={candidate.image} alt={"Portrait de Miss "+candidate.label}/>
    {p&&<article className="candidate-profile-details">
     <h3>{p.name}</h3>
     <dl>{[[p.age+" ans","Âge indiqué"],[p.height,"Taille"],[p.city,"Ville"]].map(([value,label])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
     {sections.map(([title,value])=><section key={title}><h4>{title}</h4><p>{value}</p></section>)}
     <footer>Informations issues des portraits régionaux publiés en 2026. Fiche à confirmer avant diffusion officielle.{p.note&&<><br/>{p.note}</>}</footer>
    </article>}
   </div>
  </dialog>,document.body);
}
