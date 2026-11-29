import React,{useEffect,useRef,useState} from "react";
import "./PlayerFeedback.css";
export default function PlayerFeedback({gameId,request}){
 const [message,setMessage]=useState(""),[sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const sending=useRef(false);
 useEffect(()=>{let active=true;request("/feedback?gameId="+encodeURIComponent(gameId)).then(r=>{if(active&&r.sent)setSent(true);}).catch(()=>{});return()=>{active=false;};},[gameId,request]);
 async function send(e){
  e.preventDefault();if(sending.current||sent||!message.trim())return;
  sending.current=true;setBusy(true);setError("");
  try{const result=await request("/feedback",{gameId,text:message});if(result.sent!==true)throw Error("Envoi non confirmé.");setSent(true);setMessage("");}
  catch(e){setError(e.message||"Impossible d’envoyer ton avis. Réessaie.");}
  finally{sending.current=false;setBusy(false);}
 }
 return <section className="player-feedback" aria-label="Votre avis compte">
  <h3>Votre avis compte !</h3>
  {sent?<p role="status" className="feedback-thanks">✓ Merci pour ton retour ! Ton avis a bien été transmis à l’administrateur.</p>:<form onSubmit={send}>
   <p>Vous avez aimé le jeu ? Une suggestion, une critique ou une idée pour la prochaine édition ?</p>
   <textarea aria-label="Votre avis sur le jeu" placeholder="Écrivez votre message ici…" rows={5} maxLength={2000} value={message} onChange={e=>setMessage(e.target.value)} disabled={busy} required/>
   <small className="feedback-count">{message.length} / 2 000</small>
   <button type="submit" disabled={busy||!message.trim()}>{busy?"Envoi en cours…":"Envoyer mon avis"}</button>
   {error&&<p role="alert" className="feedback-error">{error}</p>}
   <small>Votre message sera uniquement visible par l’administrateur du jeu.</small>
  </form>}
 </section>;
}
