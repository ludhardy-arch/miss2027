// src/pages/Player.jsx

import React, { useContext, useState, useEffect, useLayoutEffect, useRef } from "react";
import {createPortal} from "react-dom";
import "./VoteBanner.css";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";

import Leaderboard from "../components/Leaderboard";
import ChatBubble from "../components/ChatBubble";
import RulesToggle from "../components/RulesToggle";
import SelectionBubble from "../components/SelectionBubble";
import { CANDIDATES } from "../data/candidates";
import {playerSessionKey} from "../testPlayerSession.mjs";
import BackNav from "../components/BackNav";
import CandidateProfile,{CandidateInfoButton} from "../components/CandidateProfile";
import {draftKeys,readSaved,writeSaved,sanitizeDraft} from "../sessionRecovery.mjs";
const draftStorage=()=>{const stores=[];try{stores.push(window.localStorage);}catch{}try{stores.push(window.sessionStorage);}catch{}return stores;};

export default function Player({ user, setUser, demo = false, demoDraftStores = [], onVoteComplete, onDemoExit, onReturnToGroups, demoHeader = null }) {
  const {
    tour,
    votesOpen,
    adminSelections,
    updatePlayerVote,
    updateFirstRoundWithFavorite,
    players,
    gameId,
    groupTrend,
  } = useContext(AppContext);

  const navigate = useNavigate();
  const goWaiting=()=>demo?onVoteComplete?.():navigate("/waiting");
  const getDraftStorage=()=>demo?demoDraftStores:draftStorage();

  // ⭐⭐⭐ DÉCONNEXION TOTALE ⭐⭐⭐
  const handleLogout = async () => {
    if(demo){onDemoExit?.();return;}
    if (!window.confirm("Voulez-vous vraiment vous déconnecter ?")) return;

    // Keep anonymous Firebase identity so this browser can reclaim the pseudo.
    try{sessionStorage.setItem(playerSessionKey("miss_manual_exit"),user.uid);sessionStorage.removeItem(playerSessionKey("miss_user"));}catch{}
    setUser(null);
    navigate("/login", { replace: true });
  };

  // ----------------------------------------------------------------------------------------
  // LOGIQUE DU PLAYER
  // ----------------------------------------------------------------------------------------

  const [selection, setSelection] = useState([]);
  const [profileCandidate,setProfileCandidate]=useState(null);
  const [favorite, setFavorite] = useState(null);
  const [ranking, setRanking] = useState({});
  const [showVoteBanner, setShowVoteBanner] = useState(true);
  const bannerRef=useRef(null);
  const [bannerHeight,setBannerHeight]=useState(0);
  const bannerVisible=!votesOpen||showVoteBanner;
  const [showVoteRules,setShowVoteRules]=useState(false);
  const [votePending, setVotePending] = useState(false);
  const [voteFeedback, setVoteFeedback] = useState("");
  const [loadedDraftKey, setLoadedDraftKey] = useState(null);

  // Réarmer à chaque fermeture/réouverture et à chaque nouveau tour.
  useLayoutEffect(() => {setShowVoteBanner(true);}, [votesOpen,tour,gameId]);
  useEffect(() => {setShowVoteRules(false);setProfileCandidate(null);}, [tour,gameId]);
  useLayoutEffect(()=>{
    const el=bannerRef.current;
    if(!el){setBannerHeight(0);return;}
    const measure=()=>setBannerHeight(Math.ceil(el.getBoundingClientRect().height));
    measure();
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
    observer?.observe(el);window.addEventListener("resize",measure);
    return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
  },[bannerVisible,votesOpen,tour]);


  const playerData = players[user.pseudo] || {};
  const currentKey = `tour${tour}`;
  const hasVotedThisTour =
    Array.isArray(playerData[currentKey]) &&
    playerData[currentKey].length > 0;

  // ⭐ Tour 1 = 12 miss
  const maxSelect = tour === 1 ? 12 : tour === 2 ? 5 : 5;

  // IDS candidates selon tour
  const candidateIds =
    tour === 1
      ? CANDIDATES.map((c) => c.id)
      : tour === 2
      ? adminSelections.tour1 || []
      : adminSelections.tour2 || [];

  const candidates = candidateIds
    .map((id) => CANDIDATES.find((c) => c.id === id))
    .filter(Boolean);

  // Si déjà voté, aller en attente
  useEffect(() => {
    if (hasVotedThisTour&&!demo) navigate("/waiting");
  }, [hasVotedThisTour, navigate,demo]);

  // Brouillons propres à cette partie, au joueur et au tour.
  const {draft:draftKey,favorite:favoriteKey}=draftKeys(gameId,tour,user.uid);

  // Charger le brouillon avant d'autoriser sa sauvegarde :
  // évite d'écraser des choix existants par l'état React initial vide.
  useEffect(() => {
    if (hasVotedThisTour || !gameId || gameId === "loading") return;
    setLoadedDraftKey(null);
    const storage=getDraftStorage();
    const saved=sanitizeDraft(readSaved(storage,draftKey,tour===3?{}:[]),tour,candidateIds);
    if(tour===3)setRanking(saved);
    else{
      setSelection(saved);
      if(tour===1){const picked=readSaved(storage,favoriteKey,null);setFavorite(saved.includes(picked)?picked:null);}
    }
    setLoadedDraftKey(draftKey);
  }, [draftKey, favoriteKey, tour, hasVotedThisTour, gameId, user.pseudo]);

  // Enregistrer les sélections non validées et le classement provisoire
  // avec EXACTEMENT les mêmes clés que celles utilisées au chargement.
  useEffect(() => {
    if (hasVotedThisTour || loadedDraftKey !== draftKey) return;
    writeSaved(getDraftStorage(),draftKey,tour===3?ranking:selection);
  }, [draftKey, loadedDraftKey, hasVotedThisTour, tour, selection, ranking]);

  useEffect(() => {
    if (tour !== 1 || hasVotedThisTour || loadedDraftKey !== draftKey) return;
    writeSaved(getDraftStorage(),favoriteKey,favorite);
  }, [tour, hasVotedThisTour, loadedDraftKey, draftKey, favoriteKey, favorite]);

  // Sélection pour tour 1 & 2
  const handleClickMiss = (id) => {
    if (!votesOpen || hasVotedThisTour || tour === 3 || loadedDraftKey!==draftKey) return;
    const next=selection.includes(id)?selection.filter(x=>x!==id):selection.length<maxSelect?[...selection,id]:selection;
    writeSaved(getDraftStorage(),draftKey,next);
    setSelection(next);
    if(tour===1&&favorite!==null&&!next.includes(favorite)){writeSaved(getDraftStorage(),favoriteKey,null);setFavorite(null);}
  };

  const handleFavorite = (event, id) => {
    event.stopPropagation();
    if (tour !== 1 || !votesOpen || hasVotedThisTour || votePending || !selection.includes(id)) return;
    if(loadedDraftKey!==draftKey)return;
    const next=favorite===id?null:id;writeSaved(getDraftStorage(),favoriteKey,next);setFavorite(next);
    setVoteFeedback("");
  };

  const getRankLabel = (rank) =>
    ["Miss France", "1ère dauphine", "2ème dauphine", "3ème dauphine", "4ème dauphine"][rank - 1];

  // Validation du vote
  const handleValidate = async () => {
    if (votePending || loadedDraftKey!==draftKey) return;
    if (!votesOpen) { setVoteFeedback("Les votes ne sont pas ouverts."); return; }

    if (tour === 1 || tour === 2) {
      if (selection.length !== maxSelect) {
        setVoteFeedback(`Tu dois sélectionner ${maxSelect} Miss (actuellement ${selection.length}).`);
        return;
      }

      if (tour === 1 && !selection.includes(favorite)) {
        setVoteFeedback("❤️ Choisis ton coup de cœur parmi tes 12 Miss avant de valider.");
        return;
      }

      // Le clic sur « Valider mon vote » constitue la confirmation.
      // Éviter window.confirm, parfois bloqué dans les navigateurs intégrés sur mobile.
      setVotePending(true);
      setVoteFeedback("Enregistrement de ton vote en cours…");
      try {
        if (tour === 1) await updateFirstRoundWithFavorite(user.pseudo, selection, favorite);
        else await updatePlayerVote(user.pseudo, tour, selection);
        setVoteFeedback("Vote enregistré !");
        goWaiting();
      } catch (error) {
        console.error("Échec enregistrement du vote :", error);
        setVoteFeedback(`Vote non enregistré (${error?.code || "erreur inconnue"}) : ${error?.message || "Réessaie ou contacte l’administrateur."}`);
      } finally {
        setVotePending(false);
      }
      return;
    }

    // ⭐ FINALE
    const ranks = Object.values(ranking);
    if (ranks.length !== candidates.length)
      return alert("Tu dois classer toutes les finalistes.");

    const needed = Array.from(
      { length: candidates.length },
      (_, i) => i + 1
    );

    if (!needed.every((r) => ranks.includes(r)))
      return alert("Chaque place doit être utilisée une seule fois.");

    if (!window.confirm("Envoyer ton classement final ?")) return;

    const ordered = [];
    for (let r = 1; r <= candidates.length; r++) {
      const entry = Object.entries(ranking).find(([, x]) => x === r);
      if (entry) ordered.push(Number(entry[0]));
    }

    setVotePending(true);
    try {
      await updatePlayerVote(user.pseudo, 3, ordered);
      goWaiting();
    } catch (error) {
      console.error("Échec enregistrement du vote :", error);
        alert(`Vote non enregistré (${error?.code || "erreur inconnue"}). ${error?.message || "Réessaie ou contacte l’administrateur."}`);
    }finally{setVotePending(false);}
  };

  // Couleurs des choix du joueur, indépendamment des résultats officiels.
  // Vert : choix en cours, à tous les tours.
  const getBorderColor = (id) => {
    const t1P = playerData.tour1 || [];
    const t2P = playerData.tour2 || [];

    if (!hasVotedThisTour) {
      if (tour === 3 && ranking[id]) return "green";
      if (tour !== 3 && selection.includes(id)) return "green";
    }

    if (tour === 2) {
      return t1P.includes(id) ? "blue" : "grey";
    }

    if (tour === 3) {
      if (t1P.includes(id) && t2P.includes(id)) return "blue";
      if (t2P.includes(id)) return "yellow";
    }

    return "grey";
  };

  const getBorderClass = (id) =>
    ({
      blue: "border-blue",
      green: "border-green",
      yellow: "border-yellow",
      grey: "border-grey",
    }[getBorderColor(id)]);

  const usedRanks = Object.values(ranking);

  const subtitle =
    tour === 1
      ? "Tour 1 — sélectionne 12 miss"
      : tour === 2
      ? "Tour 2 — sélectionne 5 miss"
      : "Tour 3 — classe les finalistes";

  // =====================================================================================
  // RENDER
  // =====================================================================================

  return (
    <div className="tv-page tv-vote-page tv-show-v3">
      {profileCandidate&&<CandidateProfile key={profileCandidate.id} candidate={profileCandidate} onClose={()=>setProfileCandidate(null)}/>}
      {bannerVisible&&createPortal(<div key={votesOpen?"open":"closed"} ref={bannerRef} className={"miss-vote-banner-wrap "+(votesOpen?"is-open":"is-closed")}>
        {votesOpen?<div className="miss-vote-banner miss-vote-banner-open" role="status" aria-live="polite">
          <div className="miss-vote-banner-row">
            <span className="miss-vote-banner-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6"/></svg></span>
            <div className="miss-vote-banner-copy"><span className="miss-vote-banner-live">● EN DIRECT</span><strong>Les votes sont ouverts !</strong></div>
          </div>
          <p>{demo?"Dans la démo, prends le temps de faire tes choix.":"Le temps limite est le même qu'à la télé."}</p>
          <button type="button" onClick={()=>setShowVoteBanner(false)}>J’ai compris</button>
        </div>:<div className="miss-vote-banner miss-vote-banner-closed" role="status" aria-live="polite">
          <div className="miss-vote-banner-row">
            <span className="miss-vote-banner-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/></svg></span>
            <div className="miss-vote-banner-copy"><strong>VOTES FERMÉS</strong><span>Patientez encore un instant…</span></div>
          </div>
        </div>}
      </div>,document.body)}
      {bannerVisible&&<div aria-hidden="true" style={{height:"env(safe-area-inset-top, 0px)"}}/>}
      {bannerVisible&&<div aria-hidden="true" style={{height:bannerHeight+8}}/>}
      {!demo&&onReturnToGroups&&<BackNav label="Retour à mes groupes" onBack={onReturnToGroups} disabled={votePending} embedded/>}
      {demoHeader}
      <header className="tv-show-header"><span className="tv-kicker">✦ MISS FRANCE 2027 · LE GRAND SHOW ✦</span><h1>À VOUS DE JOUER</h1><p><strong>{user.pseudo}</strong></p><div className="tv-tour-tag">{subtitle}</div></header>

      {/* ⭐ Légende */}
      <div
        style={{
          margin: "20px auto",
          padding: 15,
          borderRadius: 10,
          background: "rgba(0,0,0,0.45)",
          maxWidth: 600,
          boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        }}
      >
        {tour === 1 && (
          <div style={{marginBottom:16}}>
            <RulesToggle compact open={showVoteRules} controls="player-vote-rules" onToggle={()=>setShowVoteRules(open=>!open)}>Tour 1 · Comment voter ?</RulesToggle>
          {showVoteRules&&<section id="player-vote-rules" aria-label="Comment voter au premier tour" style={{
            border: "1px solid #d57eb9",
            borderRadius: 16,
            padding: "15px 12px",
            marginTop: 10,
            marginBottom: 0,
            background: "linear-gradient(145deg, rgba(69,25,75,.85), rgba(30,15,49,.93))",
            boxShadow: "0 3px 18px rgba(171,56,131,.2)"
          }}>
            {[
              {number:"1", symbol:"♛", title:"Sélectionne 12 Miss.", description:""},
              {number:"2", symbol:"♡", title:"Choisis 1 coup de cœur parmi tes 12.", description:""},
              {number:"3", symbol:"✓", title:"Valide ton vote.", description:""}
            ].map(item => (
              <div key={item.number} style={{
                display:"flex",alignItems:"center",gap:10,textAlign:"left",
                background:"rgba(255,255,255,.07)",border:"1px solid rgba(250,207,235,.18)",
                borderRadius:12,padding:"10px 11px",marginBottom:8
              }}>
                <span style={{flexShrink:0,background:"#f4c981",color:"#241438",borderRadius:"50%",width:28,height:28,display:"grid",placeItems:"center",fontWeight:900}}>{item.number}</span>
                <span aria-hidden="true" style={{flexShrink:0,fontSize:23,color:"#ffda9e",width:27,textAlign:"center"}}>{item.symbol}</span>
                <span style={{minWidth:0,lineHeight:1.4}}>
                  <strong style={{display:"block",fontSize:14,color:"#fff6fc"}}>{item.title}</strong>
                  {item.description && <span style={{display:"block",fontSize:13,color:"#e8dbea",marginTop:3}}>{item.description}</span>}
                </span>
              </div>
            ))}
            <div style={{
              background:"rgba(192,34,100,.25)",border:"1px solid #fa86b9",
              borderRadius:12,padding:"11px",marginTop:12,color:"#ffe4a9",
              fontSize:14,lineHeight:1.45,textAlign:"center",fontWeight:700
            }}>❤️ +20 points bonus si ton coup de cœur devient Miss France 2027.</div>
            {favorite && selection.includes(favorite) && <div aria-live="polite" style={{marginTop:10,fontSize:13,color:"#ffd3e5",textAlign:"center",fontWeight:700}}>
              ❤️ Ton coup de cœur : {CANDIDATES.find(c => c.id === favorite)?.label || "Miss choisie"}
            </div>}
          </section>}
          </div>
        )}


        <LegendItem colorClass="border-green" text={tour === 1 ? "Sélection des 12 Miss" : tour === 2 ? "Sélection des 5 Miss" : "Classement des 5 finalistes"} />
        {tour === 2 && <LegendItem colorClass="border-blue" text="Vous aviez déjà sélectionné cette Miss au premier tour." />}
        {tour === 3 && <>
          <LegendItem colorClass="border-blue" text="Vous avez sélectionné cette Miss aux deux premiers tours." />
          <LegendItem colorClass="border-yellow" text="Vous avez sélectionné cette Miss uniquement au deuxième tour." />
        </>}
        <LegendItem colorClass="border-grey" text="Jamais sélectionnée" />
      </div>

      <div className="tv-section-heading" style={{justifyContent:"flex-end"}}><strong>{tour === 1 ? `${selection.length} / 12` : tour === 2 ? `${selection.length} / 5` : "CLASSEMENT FINAL"}</strong></div>
      {/* ⭐ Tours 1 & 2 */}
      {tour !== 3 && (
        <div className="grid">
          {candidates.map((miss) => (
            <div
              key={miss.id}
              className={`miss-card tv-contestant ${getBorderClass(miss.id)}`}
              onClick={() => handleClickMiss(miss.id)}
              style={{
                cursor:
                  !votesOpen || hasVotedThisTour ? "default" : "pointer",
                textAlign: "center",
                borderWidth: 5,
              }}
            >
              <div className="candidate-photo-wrap">
                <img src={miss.image} alt={miss.label}/>
                <CandidateInfoButton candidate={miss} onOpen={setProfileCandidate}/>
              </div>
              {tour === 1 && <button
                type="button"
                aria-label={favorite === miss.id ? `Retirer ${miss.label} des coups de cœur` : `Choisir ${miss.label} comme coup de cœur`}
                aria-pressed={favorite === miss.id}
                title={selection.includes(miss.id) ? "Mon coup de cœur" : "Sélectionne d’abord cette Miss"}
                disabled={!votesOpen || hasVotedThisTour || votePending || !selection.includes(miss.id)}
                onClick={(event) => handleFavorite(event, miss.id)}
                style={{
                  position: "absolute", top: 9, right: 9, zIndex: 5,
                  width: 38, height: 38, minHeight: 0,
                  display: "grid", placeItems: "center", padding: 0,
                  borderRadius: "50%",
                  background: favorite === miss.id ? "#c71b62" : "rgba(8,14,38,.76)",
                  color: favorite === miss.id ? "#fff" : "#ffc5d8",
                  border: favorite === miss.id ? "2px solid #ffe0ee" : "1px solid rgba(255,210,227,.8)",
                  fontSize: 25, lineHeight: 1,
                  boxShadow: favorite === miss.id ? "0 0 20px rgba(255,78,145,.8)" : "0 2px 9px rgba(0,0,0,.45)",
                  opacity: selection.includes(miss.id) ? 1 : .45,
                  cursor: selection.includes(miss.id) ? "pointer" : "default"
                }}
              >{favorite === miss.id ? "♥" : "♡"}</button>}
              {tour === 2 && Number(playerData.favorite) === miss.id && <span title="Ton coup de cœur du premier tour" aria-label="Coup de cœur du premier tour" style={{position:"absolute",top:9,right:9,zIndex:5,fontSize:24,color:"#ff6a9e",textShadow:"0 0 10px rgba(255,84,154,.8)",background:"rgba(9,14,40,.85)",width:35,height:35,borderRadius:"50%",display:"grid",placeItems:"center"}}>♥</span>}
              <div className="tv-contestant-label"><span>{miss.label}</span><span aria-hidden="true">✦</span></div>
            </div>
          ))}
        </div>
      )}

      {/* ⭐ Tour 3 */}
      {tour === 3 && (
        <div className="grid">
          {candidates.map((miss) => (
            <div
              key={miss.id}
              className={`miss-card ${getBorderClass(miss.id)}`}
              style={{
                textAlign: "center",
                borderWidth: 5,
              }}
            >
              <div className="candidate-photo-wrap">
                <img src={miss.image} alt={miss.label}/>
                <CandidateInfoButton candidate={miss} onOpen={setProfileCandidate}/>
              </div>
              {Number(playerData.favorite) === miss.id && <span title="Ton coup de cœur du premier tour" aria-label="Coup de cœur du premier tour" style={{position:"absolute",top:9,right:9,zIndex:5,fontSize:24,color:"#ff6a9e",textShadow:"0 0 10px rgba(255,84,154,.8)",background:"rgba(9,14,40,.85)",width:35,height:35,borderRadius:"50%",display:"grid",placeItems:"center"}}>♥</span>}
              <div className="tv-contestant-label" style={{ marginBottom: 8 }}>{miss.label}</div>

              <select
                value={ranking[miss.id] || ""}
                onChange={(e) => {
                  const newRank = Number(e.target.value);
                  if(loadedDraftKey!==draftKey)return;
                  const updated={...ranking};
                  for(const mid of Object.keys(updated))if(updated[mid]===newRank||Number(mid)===miss.id)delete updated[mid];
                  if(newRank>=1&&newRank<=5)updated[miss.id]=newRank;
                  writeSaved(getDraftStorage(),draftKey,updated);setRanking(updated);
                }}
                disabled={!votesOpen || hasVotedThisTour}
                style={{
                  width: "100%",
                  padding: 6,
                  borderRadius: 6,
                  fontSize: 14,
                }}
              >
                <option value="">— Choisir un rang —</option>
                {[1, 2, 3, 4, 5].map((r) => (
                  <option
                    key={r}
                    value={r}
                    disabled={
                      usedRanks.includes(r) && ranking[miss.id] !== r
                    }
                  >
                    {getRankLabel(r)}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {/* ⭐ Bouton validation */}
      <div className="tv-submit" style={{ textAlign: "center", marginTop: 20 }}>
        <button
          onClick={handleValidate}
          disabled={!votesOpen || hasVotedThisTour || votePending}
        >
          {votePending ? "Enregistrement…" : tour === 3 ? "Valider mon classement" : "Valider mon vote"}
        </button>
        {voteFeedback && <p role="status" aria-live="polite" style={{ color: "#ffe4a0", padding: "8px", fontWeight: 700 }}>{voteFeedback}</p>}
      </div>

      {!user.groupId&&<Leaderboard />}
      {!user.groupId&&<ChatBubble user={user} />}

      {/* ⭐⭐ Bulle bleue sélection ⭐⭐ */}
      <SelectionBubble user={user} tour={tour} selection={selection} />

      {/* ⭐ Déconnexion (totale) */}
      <div style={{ textAlign: "center", marginTop: 40 }}>
        <button
          onClick={handleLogout}
          style={{
            background: "crimson",
            color: "white",
            padding: "10px 25px",
            borderRadius: 10,
            border: "none",
            fontSize: 18,
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          {demo?"Quitter la démo":"⛔ Déconnexion"}
        </button>
      </div>
    </div>
  );
}

// Légende
function LegendItem({ colorClass, text }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span
        className={`miss-card ${colorClass}`}
        style={{
          width: 40,
          height: 20,
          padding: 0,
          boxShadow: "none",
          borderWidth: 4,
        }}
      ></span>
      <span>{text}</span>
    </div>
  );
}
