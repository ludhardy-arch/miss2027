import React from "react";
import "./InvitationPreview.css";
export default function InvitationCard({name,password,onJoin,disabled=false}){
 return <article className="miss-invite-card">
    <div className="miss-invite-crown"><img src="/images/couronne-prestige.svg" alt=""/></div>
    <div className="miss-invite-kicker">INVITATION À LA SOIRÉE</div>
    <h2>MISS FRANCE 2027</h2>
    <div className="miss-invite-date">Samedi 12 décembre à 21 h</div>
    <div className="miss-invite-opening">Ouverture de la salle à 20 h 40</div>
    <div className="miss-invite-goldline" aria-hidden="true"><i/></div>
    <button type="button" className="miss-invite-green miss-invite-join-group" disabled={disabled} onClick={onJoin}>
      <span>JE REJOINS LE GROUPE</span><strong>{name}</strong>
    </button>
    {password&&<p className="miss-invite-password-simple">Mot de passe du groupe : <strong>{password}</strong></p>}
   </article>;
}
