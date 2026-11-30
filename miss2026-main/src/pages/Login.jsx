import VisitorContact from "../components/VisitorContact";
import TrafficNotice from "../components/TrafficNotice";
import React, { useContext, useState, useEffect, useRef } from "react";
import { AppContext } from "../context/AppContext";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { auth, simulatedPlayerApp } from "../firebase";
import {TEST_ORIGIN,testPlayerUrl,adminSessionUrl,playerSessionKey} from "../testPlayerSession.mjs";
import MultiGroupChat from "../components/MultiGroupChat";
import RulesToggle from "../components/RulesToggle";
import GroupDiagram from "../components/GroupDiagram";
import InvitationPreview from "../components/InvitationPreview";
import InvitationCard from "../components/InvitationCard";
import WaitingGroups from "../components/WaitingGroups";
import BackNav from "../components/BackNav";
import PublicInvitation from "../components/PublicInvitation";
import { signInWithCustomToken, signInAnonymously, onAuthStateChanged, setPersistence, browserLocalPersistence, browserSessionPersistence } from "firebase/auth";
 
// 12 décembre 2026, 20 h 40 à Paris (heure d'hiver : UTC+1).
import {REGISTRATION_OPEN_AT} from "../contestSchedule.mjs";
function getRemainingTime() {
  const total = Math.max(0, Math.ceil((REGISTRATION_OPEN_AT - Date.now()) / 1000));
  return {
    total,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}


const GROUP_API="https://miss2027-test-api.onrender.com";
const groupErrors={contest_full:"Le concours a atteint sa capacité maximale de 1 000 participants. Merci pour votre enthousiasme ! Si tu es déjà inscrit, reconnecte-toi à ton compte.",player_removed:"La régie a retiré ton inscription du concours.",recovery_invalid:"Pseudo ou mot de passe du groupe incorrect.",creation_not_verified:"La création du groupe n’a pas pu être confirmée. Réessaie de retrouver ton groupe.",group_name_taken:"Nom du groupe déjà pris. Choisis-en un autre.",group_full:"Ce groupe est complet (30 participants maximum).",pseudo_taken:"Pseudo déjà pris. Choisis-en un autre.",membership_locked:"Le concours a commencé : les groupes sont figés.",invalid_member:"Ce participant ne peut pas être retiré.",not_registered:"Ton inscription est introuvable. Retourne à l’accueil.",game_unavailable:"Le concours n’est pas encore initialisé.",game_finished:"Le concours est terminé.",public_closed:"Les connexions sont fermées par la régie. Patiente dans ton groupe.",admin_cannot_register:"Utilise une autre session pour jouer : ce compte est réservé à la régie.",registration_reset:"Les inscriptions viennent d’être réinitialisées. Recommence.",owner_required:"Seul le créateur reconnu sur son navigateur peut gérer ce groupe.",already_member:"Tu appartiens déjà à un groupe.",group_limit:"Tu as déjà atteint la limite de trois groupes.",group_or_password_invalid:"Groupe indisponible ou mot de passe incorrect.",invalid_password:"Mot de passe incorrect.",invitation_changed:"Ce lien a été remplacé ou désactivé. Prépare un nouveau lien.",invitation_unavailable:"Invitation temporairement indisponible. Contacte la régie.",unavailable:"Les inscriptions à ce groupe sont fermées.",too_many_requests:"Trop de tentatives. Réessaie dans une minute.",chat_busy:"Chat temporairement ralenti pour préserver les votes.",chat_budget_pause:"Chat temporairement ralenti pour préserver les votes.",server_busy:"Serveur occupé. Réessaie dans un instant.",test_registration_disabled:"Le serveur d’inscription est en cours de préparation.",invalid_token:"Ta session a expiré. Actualise la page.",invalid_fields:"Vérifie le pseudo et le mot de passe."};

async function groupRequest(path,body) {
  if(window.location.origin!=="https://miss2027-test.onrender.com")throw Error("Ce service est réservé au site test.");
  const user=auth.currentUser;
  if(!user)throw Error("Connexion en cours. Réessaie dans quelques instants.");
  const token=await user.getIdToken();
  const response=await fetch(GROUP_API+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+token,...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(90000),cache:"no-store"});
  const data=await response.json();
  if(!response.ok)throw Object.assign(Error(groupErrors[data.error]||"Le serveur n’a pas pu terminer l’opération ("+response.status+")."),{code:data.error});
  if(auth.currentUser?.uid!==user.uid)throw Error("La session a changé. Recommence l’opération.");
  return data;
}

export default function Login({ setUser }) {
  const { connectionsOpen, connectionsLoaded, connectionsError, demoEnabled, demoLoaded, gameId, finaleStarted } = useContext(AppContext);
  const [showRules, setShowRules] = useState(false);
  const [pseudo, setPseudo] = useState("");
  const [entryMode, setEntryMode] = useState("home");
  const [groupQuery, setGroupQuery] = useState("");
  const [groupResults, setGroupResults] = useState(null);
  const [groupSearching,setGroupSearching]=useState(false);
  const [searchMembershipReady,setSearchMembershipReady]=useState(false);
  const [searchRetry,setSearchRetry]=useState(0);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupPassword, setGroupPassword] = useState("");
  const [joinedGroup, setJoinedGroup] = useState(null);
  const [lobbyGroups,setLobbyGroups]=useState([]),[multiReady,setMultiReady]=useState(false),[groupsLocked,setGroupsLocked]=useState(false),[additionalFlow,setAdditionalFlow]=useState(false);
  const knownPseudo=lobbyGroups[0]?.pseudo||"";
  const [renameDraft,setRenameDraft]=useState(""),[renameFrom,setRenameFrom]=useState(""),[renameNotice,setRenameNotice]=useState("");
  const [inviteIdentityReady,setInviteIdentityReady]=useState(false);
  const [recoveryInput,setRecoveryInput]=useState("");
  const [recoveryPseudo,setRecoveryPseudo]=useState("");
  const [lobbyMembers,setLobbyMembers]=useState([]);
  const [lobbyError,setLobbyError]=useState("");
  const restoredIdentity=useRef(null);
  const [firebaseIdentity,setFirebaseIdentity]=useState(null);
  const [recoverableGroup,setRecoverableGroup]=useState(null);
  const [recoveryStatus,setRecoveryStatus]=useState("idle");
  const [creatorName, setCreatorName] = useState("");
  const [creatorPseudo, setCreatorPseudo] = useState("");
  const [creatorPassword,setCreatorPassword]=useState("");
  const [ownerGroup,setOwnerGroup]=useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const invitation = searchParams.get("invite");
  const [inviteGroup,setInviteGroup]=useState(null);
  const [invitationPassword,setInvitationPassword]=useState("");
  const [inviteForm,setInviteForm]=useState(false);
  const [rejoinSent,setRejoinSent]=useState(false);
  const inviteStepHeading=useRef(null);
  const [inviteLink,setInviteLink]=useState("");
  const [showInvitation,setShowInvitation]=useState(false);
  const [showParticipants,setShowParticipants]=useState(false);
  useEffect(()=>{setShowParticipants(false);},[firebaseIdentity,ownerGroup?.id,entryMode]);
  useEffect(()=>{setShowInvitation(false);setInviteLink("");},[firebaseIdentity,ownerGroup?.id]);
  const [inviteStatus,setInviteStatus]=useState("");
  const screen = invitation ? "invite" : entryMode;
  useEffect(()=>{if(screen==="invite"&&inviteForm){inviteStepHeading.current?.focus({preventScroll:true});window.scrollTo(0,0);}},[screen,inviteForm]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const activePseudo=screen==="rename-pseudo"?renameDraft:screen==="create-group"?creatorPseudo:["public","invite","join-group"].includes(screen)?pseudo:"";
  const pseudoKey=activePseudo.trim()?JSON.stringify([firebaseIdentity,gameId,activePseudo.trim(),screen==="create-group"]):"";
  const [pseudoCheck,setPseudoCheck]=useState({key:"",status:""});
  const [pseudoRetry,setPseudoRetry]=useState(0);
  const pseudoStatus=!pseudoKey?"":pseudoCheck.key===pseudoKey?pseudoCheck.status:"checking";
  const pseudoReady=pseudoStatus==="available";
  useEffect(()=>{
    if(!pseudoKey||!firebaseIdentity)return;
    let active=true;
    setPseudoCheck({key:pseudoKey,status:"checking"});
    const timer=setTimeout(async()=>{
      try{
        const result=await groupRequest("/groups/pseudo",{pseudo:activePseudo.trim(),creating:screen==="create-group"});
        if(active)setPseudoCheck({key:pseudoKey,status:result.available===true?"available":"taken"});
      }catch(e){if(active)setPseudoCheck({key:pseudoKey,status:e.code==="player_removed"?"removed":"error"});}
    },750);
    return()=>{active=false;clearTimeout(timer);};
  },[pseudoKey,pseudoRetry,firebaseIdentity]);
  const pseudoFeedback=()=>!pseudoStatus?null:<div aria-live="polite" style={{fontSize:13,fontWeight:600,color:pseudoStatus==="available"?"#78ffbd":pseudoStatus==="taken"||pseudoStatus==="error"||pseudoStatus==="removed"?"#ff929a":"#c6d3ee"}}>{pseudoStatus==="available"?"✓ Pseudo disponible":pseudoStatus==="taken"?"✗ Pseudo déjà pris":pseudoStatus==="removed"?<>Ton inscription a été retirée par la régie. Contacte l’organisateur pour la réautoriser. <button type="button" onClick={()=>setPseudoRetry(n=>n+1)} style={{fontSize:12,padding:"3px 8px"}}>Réessayer</button></>:pseudoStatus==="error"?<>Vérification indisponible. <button type="button" onClick={()=>setPseudoRetry(n=>n+1)} style={{fontSize:12,padding:"3px 8px"}}>Réessayer</button></>:"Vérification du pseudo…"}</div>;
  const nameKey=screen==="create-group"&&creatorName.trim()?JSON.stringify([firebaseIdentity,gameId,creatorName.trim()]):"";
  const [nameCheck,setNameCheck]=useState({key:"",status:""});
  const [nameRetry,setNameRetry]=useState(0);
  const nameStatus=!nameKey?"":nameCheck.key===nameKey?nameCheck.status:"checking";
  const nameReady=nameStatus==="available";
  useEffect(()=>{
    if(!nameKey||!firebaseIdentity)return;
    let active=true;
    setNameCheck({key:nameKey,status:"checking"});
    const timer=setTimeout(async()=>{
      try{
        const result=await groupRequest("/groups/name",{name:creatorName.trim()});
        if(active)setNameCheck({key:nameKey,status:result.available===true?"available":"taken"});
      }catch{if(active)setNameCheck({key:nameKey,status:"error"});}
    },750);
    return()=>{active=false;clearTimeout(timer);};
  },[nameKey,nameRetry,firebaseIdentity]);
  const nameFeedback=()=>!nameStatus?null:<div aria-live="polite" style={{fontSize:13,fontWeight:600,color:nameStatus==="available"?"#78ffbd":nameStatus==="taken"||nameStatus==="error"?"#ff929a":"#c6d3ee"}}>{nameStatus==="available"?"✓ Nom du groupe disponible":nameStatus==="taken"?"✗ Nom du groupe déjà pris":nameStatus==="error"?<>Vérification indisponible. <button type="button" onClick={()=>setNameRetry(n=>n+1)} style={{fontSize:12,padding:"3px 8px"}}>Réessayer</button></>:"Vérification du nom du groupe…"}</div>;
  const [remaining, setRemaining] = useState(getRemainingTime);
  useEffect(()=>{
    if(remaining.total>0||connectionsOpen)return;
    let active=true,busy=false;
    const wake=async()=>{if(!active||busy||!auth.currentUser)return;busy=true;try{await groupRequest("/groups/me");}catch{}finally{busy=false;}};
    void wake();const timer=setInterval(wake,30000);
    return()=>{active=false;clearInterval(timer);};
  },[remaining.total===0,connectionsOpen]);
  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(getRemainingTime()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const navigate = useNavigate();
  useEffect(()=>{try{localStorage.removeItem("miss2027_test_creator_email_draft");}catch{}},[]);

  // Authenticate first-time visitors before reading the admin-controlled entry flag.
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if(!active)return;
      setFirebaseIdentity(firebaseUser?.uid||null);
      if(firebaseUser&&firebaseUser.uid!==import.meta.env.VITE_ADMIN_UID){
        // Preserve the existing identity, including users upgraded from tab-only storage.
        setPersistence(auth,browserLocalPersistence).catch(()=>{});
      }else if (!firebaseUser) {
        (async()=>{
          try{
            try{await setPersistence(auth,browserLocalPersistence);}catch{}
            if(active&&!auth.currentUser)await signInAnonymously(auth);
          }catch(error){
            if(active)setError("Connexion au serveur impossible : "+(error?.code||error?.message));
          }
        })();
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  function applyLobby(data){
    const groups=Array.isArray(data.groups)?data.groups:data.group?[{...data.group,members:data.members||[]}]:[];
    setMultiReady(data.maxGroups===3);setGroupsLocked(data.locked===true);
    setLobbyGroups(groups);setJoinedGroup(groups[0]||null);setLobbyMembers(groups[0]?.members||[]);setRecoverableGroup(groups[0]||null);
    return groups;
  }
  function showLobby(data){
    const groups=applyLobby(data);restoredIdentity.current=firebaseIdentity;
    setAdditionalFlow(false);setEntryMode(groups.length?"joined-group":"home");
  }
  useEffect(()=>{setLobbyGroups([]);setJoinedGroup(null);setOwnerGroup(null);setRecoverableGroup(null);setMultiReady(false);setAdditionalFlow(false);},[firebaseIdentity]);
  const searchGeneration=useRef(0);
  const location=useLocation();
  const intentionalEntry=useRef(location.state?.returnHome===true);
  useEffect(()=>{searchGeneration.current++;setGroupResults(null);setSelectedGroup(null);},[gameId]);
  useEffect(()=>{
    if(!firebaseIdentity||firebaseIdentity===import.meta.env.VITE_ADMIN_UID||invitation||restoredIdentity.current===firebaseIdentity)return;
    let active=true;
    groupRequest("/groups/me").then(async result=>{
      if(!active)return;
      if(result.removed){restoredIdentity.current=firebaseIdentity;setError("La régie a retiré ton inscription du concours.");return;}
      if(intentionalEntry.current){applyLobby(result);restoredIdentity.current=firebaseIdentity;}else showLobby(result);
    }).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[firebaseIdentity,invitation]);
  const lobbyGroup=screen==="joined-group"?joinedGroup:["creator-confirm","creator-dashboard"].includes(screen)?ownerGroup:null;
  useEffect(()=>{
    if(!lobbyGroup?.id)return;
    let active=true,busy=false,missing=0;
    async function poll(){
      if(!active||busy||document.visibilityState==="hidden")return;
      busy=true;
      try{
        const data=await groupRequest("/groups/me");
        if(!active)return;
        if(data.removed){applyLobby(data);setOwnerGroup(null);setEntryMode("home");setError("La régie a retiré ton inscription du concours.");return;}
        if(!data.group){
          if(++missing<2){setLobbyError("Vérification de ton inscription en cours…");return;}
          applyLobby(data);setOwnerGroup(null);setEntryMode("home");setError("Ton inscription n’est plus active après vérification.");return;
        }
        missing=0;const groups=applyLobby(data);setLobbyError("");
        if(["creator-confirm","creator-dashboard"].includes(screen)){
          const selected=groups.find(g=>g.id===lobbyGroup.id&&g.isOwner);
          if(!selected){setOwnerGroup(null);setEntryMode("joined-group");return;}
          setOwnerGroup(old=>old?.id===selected.id?{...old,...selected,registrationsOpen:!selected.locked&&selected.memberCount<30,members:selected.members||old.members}:old);
        }
      }catch(e){if(active)setLobbyError(e.message);}
      finally{busy=false;}
    }
    void poll();const timer=setInterval(poll,30000+Math.floor(Math.random()*4000));
    window.addEventListener("online",poll);document.addEventListener("visibilitychange",poll);
    return()=>{active=false;clearInterval(timer);window.removeEventListener("online",poll);document.removeEventListener("visibilitychange",poll);};
  },[lobbyGroup?.id,firebaseIdentity,screen]);
  // Recover from Firebase, not a cached group name or a pseudo. Do not redirect
  // automatically: the owner must remain free to manage the group or open the demo.
  useEffect(()=>{
    let active=true;
    if(screen!=="home"||!firebaseIdentity||firebaseIdentity===import.meta.env.VITE_ADMIN_UID)return;
    setRecoverableGroup(null);setRecoveryStatus("loading");
    groupRequest("/groups/me").then(result=>{
      if(active){applyLobby(result);setRecoverableGroup(result.group||null);setRecoveryStatus("done");}
    }).catch(()=>{if(active)setRecoveryStatus("failed");});
    return()=>{active=false;};
  },[screen,firebaseIdentity,gameId]);
  async function restoreAccount(event){
    event.preventDefault();
    if(pending||!firebaseIdentity)return;
    if(!recoveryPseudo.trim()){setError("Saisis ton pseudo.");return;}
    if(recoveryInput.length<6){setError("Saisis le mot de passe du groupe.");return;}
    setPending(true);setError("");
    try{
      const result=await groupRequest("/groups/recovery/login",{pseudo:recoveryPseudo.trim(),password:recoveryInput});
      if(!result.token||!result.uid)throw Error("Récupération non confirmée.");
      await setPersistence(auth,browserLocalPersistence);
      try{sessionStorage.removeItem(playerSessionKey("miss_manual_exit"));}catch{}
      const credential=await signInWithCustomToken(auth,result.token);
      if(credential.user.uid!==result.uid)throw Error("Identité non confirmée.");
      setRecoveryInput("");
      window.location.hash="/login";
      window.location.reload();
    }catch(e){setError(e.message);}finally{setPending(false);}
  }
  function startRename(){
    if(!knownPseudo||groupsLocked||pending)return;
    setRenameFrom(knownPseudo);setRenameDraft(knownPseudo);setRenameNotice("");setError("");setEntryMode("rename-pseudo");window.scrollTo(0,0);
  }
  async function saveRename(event){
    event.preventDefault();
    if(pending||!firebaseIdentity||!pseudoReady||!renameDraft.trim()||renameDraft.trim()===renameFrom)return;
    setPending(true);setError("");
    try{
      const result=await groupRequest("/groups/pseudo/rename",{pseudo:renameDraft.trim(),expectedPseudo:renameFrom});
      if(result.accepted!==true||result.pseudo!==renameDraft.trim())throw Error("Modification non confirmée. Actualise ton compte.");
      setRenameNotice("Ton pseudo a bien été modifié.");
      const fresh=await groupRequest("/groups/me");
      if(fresh.group?.pseudo!==result.pseudo)throw Error("Pseudo enregistré. Actualise ton compte pour le retrouver.");
      showLobby(fresh);
    }catch(e){setError(({pseudo_locked:"Le concours a commencé : le pseudo ne peut plus être modifié.",pseudo_changed:"Ton pseudo a déjà changé. Retourne à ton compte et réessaie.",pseudo_reserved:"Ce pseudo est réservé à la régie."})[e.code]||e.message);}
    finally{setPending(false);}
  }
  async function recoverGroup(){
    if(pending)return;
    setPending(true);setError("");
    try{
      const result=await groupRequest("/groups/me");
      setRecoverableGroup(result.group||null);setRecoveryStatus("done");
      if(result.group){showLobby(result);}
      else setError("Aucune inscription retrouvée sur cette session.");
    }catch(err){setError(err.message||"Impossible de retrouver ton groupe.");}
    finally{setPending(false);}
  }

  useEffect(()=>{
    let active=true;
    setInviteGroup(null);setInviteStatus("");setInvitationPassword("");setInviteForm(false);setRejoinSent(false);setInviteIdentityReady(false);
    if(!invitation||!firebaseIdentity)return;
    Promise.all([groupRequest("/groups/invite/preview",{token:invitation}),groupRequest("/groups/me")]).then(([r,data])=>{if(active){applyLobby(data);setInviteIdentityReady(true);setInviteGroup(r.group);setInvitationPassword(typeof r.password==="string"?r.password:"");setInviteStatus("ok");}}).catch(e=>{if(active)setInviteStatus(e.message);});
    return()=>{active=false;};
  },[invitation,firebaseIdentity,gameId]);
  async function acceptInvite(event){
    event?.preventDefault();
    if(pending||!inviteGroup||!inviteIdentityReady||(!knownPseudo&&!pseudoReady))return;
    setPending(true);setError("");
    try{const result=await groupRequest("/groups/invite/join",{token:invitation,pseudo:knownPseudo||pseudo.trim(),additional:multiReady&&!!knownPseudo});if(result.requestPending===true){setRejoinSent(true);return;}if(result.group?.id!==inviteGroup.id)throw Error("Ce groupe n’a pas été ajouté. Réessaie après actualisation.");showLobby(await groupRequest("/groups/me"));setSearchParams({}, {replace:true});}
    catch(e){setError(e.message);}finally{setPending(false);}
  }
  async function ownerAction(action,value,targetUid){
    if(pending||!ownerGroup)return;
    setPending(true);setError("");setInviteStatus("");
    try{
      const result=await groupRequest("/groups/owner/manage",{groupId:ownerGroup.id,action,value,targetUid});
      setOwnerGroup(result.group);
      if(action==="accept_rejoin"||action==="refuse_rejoin")setInviteStatus(action==="accept_rejoin"?"Demande acceptée.":"Demande refusée.");
      if(action==="invite"){
        if(!result.token)throw Error("Le serveur n’a pas renvoyé le lien d’invitation.");
        setInviteLink(window.location.origin+"/#/login?invite="+encodeURIComponent(result.token));
        setInviteStatus("Lien d’invitation prêt ! Appuie sur Partager le lien pour l’envoyer.");
      }
      if(action==="revoke"){setInviteLink("");setShowInvitation(false);}
    }catch(e){setError(e.message);}finally{setPending(false);}
  }
  async function loadInvitation(password){
    const result=await groupRequest("/groups/owner/invitation?groupId="+encodeURIComponent(ownerGroup.id),password===undefined?undefined:{password});
    if(result.group?.id!==ownerGroup?.id||!result.group?.isOwner)throw Error("Le groupe a changé.");
    setOwnerGroup(result.group);
    if(result.passwordRequired)return {passwordRequired:true};
    if(!/^[a-f0-9]{64}$/.test(result.token||"")||typeof result.password!=="string")throw Error("Invitation non confirmée.");
    return {password:result.password,link:window.location.origin+"/#/login?invite="+encodeURIComponent(result.token)};
  }
  async function refreshOwner(){
    if(pending)return;
    setPending(true);setError("");
    try{const result=await groupRequest("/groups/owner/manage?groupId="+encodeURIComponent(ownerGroup.id));setOwnerGroup(result.group);}catch(e){setError(e.message);}finally{setPending(false);}
  }

  // No fallback to legacy pseudo-based entry before V2 group assignment exists.
  function openEntry(mode) {
    intentionalEntry.current=true;setError(""); setEntryMode(mode);
  }
  function backToHome() {
    setError(""); setEntryMode(additionalFlow||invitation&&knownPseudo||["creator-confirm","creator-dashboard"].includes(screen)?"joined-group":"home");setAdditionalFlow(false);
    setGroupQuery(""); setGroupResults(null); setSelectedGroup(null); setGroupPassword("");
    setCreatorPassword("");setInviteLink("");setInviteStatus("");setRecoveryInput("");
    if (invitation) setSearchParams({}, {replace:true});
  }
  function goBack(){
    if(pending)return;
    setError("");setShowRules(false);
    if(screen==="invite"&&inviteForm&&!rejoinSent){setInviteForm(false);window.scrollTo(0,0);return;}
    if(screen==="join-group"&&!rejoinSent){setGroupPassword("");setSelectedGroup(null);setEntryMode("join");}
    else if(screen==="rename-pseudo"){setRenameDraft("");setRenameNotice("");setEntryMode("joined-group");}
    else if(screen==="recover-account"){setRecoveryInput("");openEntry("join");}
    else if(screen==="create-group"&&!additionalFlow){setCreatorPassword("");openEntry("manage");}
    else{setRejoinSent(false);setShowInvitation(false);backToHome();}
    window.scrollTo(0,0);
  }
  const backLabel=screen==="home"?null:
    screen==="invite"&&inviteForm&&!rejoinSent?"Retour à l’invitation":
    screen==="join-group"&&!rejoinSent?"Retour aux résultats":
    screen==="recover-account"?"Retour à la recherche":
    screen==="create-group"&&!additionalFlow?"Retour à la gestion":
    screen==="rename-pseudo"?"Retour à mon compte":
    screen==="joined-group"?"Retour au menu":
    additionalFlow||invitation&&knownPseudo||["creator-confirm","creator-dashboard"].includes(screen)?"Retour à mes groupes":"Retour au menu";
  // Reuse the player's current membership, including when arriving from home.
  // A single debounced lookup per stable query; stale responses never change the screen.
  useEffect(()=>{
    if(screen!=="join"||!firebaseIdentity)return;
    let active=true;setSearchMembershipReady(false);
    groupRequest("/groups/me").then(data=>{
      if(!active)return;
      const groups=applyLobby(data);
      setSearchMembershipReady(!data.removed);
      setAdditionalFlow(groups.length>0);
      if(data.removed)setError("La régie a retiré ton inscription du concours.");
    }).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[screen,firebaseIdentity,gameId]);
  useEffect(()=>{
    if(screen!=="join"||!firebaseIdentity){setGroupSearching(false);return;}
    const q=groupQuery.trim();
    const generation=++searchGeneration.current;
    setGroupResults(null);setGroupSearching(false);
    if(q.length<2)return;
    let active=true;
    const timer=setTimeout(async()=>{
      if(!active)return;
      setGroupSearching(true);
      try{
        const result=await groupRequest("/groups/search?q="+encodeURIComponent(q));
        if(active&&generation===searchGeneration.current)setGroupResults(Array.isArray(result.groups)?result.groups:[]);
      }catch(err){if(active&&generation===searchGeneration.current)setError(err.message||"Recherche impossible.");}
      finally{if(active&&generation===searchGeneration.current)setGroupSearching(false);}
    },750);
    return()=>{active=false;clearTimeout(timer);};
  },[screen,firebaseIdentity,gameId,groupQuery,searchRetry]);
  function searchRealGroups(event){
    event.preventDefault();
    if(groupQuery.trim().length<2||groupSearching)return;
    setError("");setSearchRetry(n=>n+1);
  }
  function selectPreviewGroup(group) {
    if(!searchMembershipReady||groupsLocked||lobbyGroups.length>=3)return;
    const additional=lobbyGroups.length>0;
    setRejoinSent(false);setAdditionalFlow(additional);setSelectedGroup(group); setGroupPassword(""); setPseudo(additional?knownPseudo:""); setError(""); setEntryMode("join-group");
  }
  async function submitRealGroup(event) {
    event.preventDefault();
    if(pending||!selectedGroup||(!additionalFlow&&!pseudoReady)||groupPassword.length<6)return;
    setPending(true);setError("");
    try{
      const result=await groupRequest("/groups/join",{id:selectedGroup.id,pseudo:additionalFlow?knownPseudo:pseudo.trim(),password:groupPassword,additional:additionalFlow});
      if(result.requestPending===true){setRejoinSent(true);return;}
      showLobby(await groupRequest("/groups/me"));
    }catch(err){setError(err.message||"Inscription impossible.");}
    finally{setGroupPassword("");setPending(false);}
  }
  function showExistingMembership(group){
    setJoinedGroup(group);setCreatorPassword("");setInviteLink("");setEntryMode("joined-group");
    setError("");
  }
  async function createRealGroup(event){
    event.preventDefault();
    if(pending||!firebaseIdentity||!nameReady||(!additionalFlow&&!pseudoReady)||creatorPassword.length<6)return;
    setPending(true);setError("");
    try{
      const result=await groupRequest("/groups/create",{name:creatorName.trim(),pseudo:additionalFlow?knownPseudo:creatorPseudo.trim(),password:creatorPassword,additional:additionalFlow});
      if(!result.group?.isOwner||result.group.id!==result.id)throw Error("Création non confirmée par le serveur. Essaie de retrouver ton groupe.");
      
      restoredIdentity.current=firebaseIdentity;
      setOwnerGroup(result.group);
      const fresh=await groupRequest("/groups/me");
      if(additionalFlow){showLobby(fresh);}else{applyLobby(fresh);setEntryMode("creator-confirm");}
    }catch(err){
      if(err.code==="already_member"){
        try{const membership=await groupRequest("/groups/me");if(membership.group){showLobby(membership);return;}}catch{}
      }
      setError(err.message||"Création impossible.");
    }finally{setCreatorPassword("");setPending(false);}
  }
  async function manageSelected(id){
    if(pending)return;setPending(true);setError("");
    try{const result=await groupRequest("/groups/owner/manage?groupId="+encodeURIComponent(id));setOwnerGroup(result.group);setInviteLink("");setInviteStatus("");setEntryMode("creator-dashboard");}catch(e){setError(e.message);}finally{setPending(false);}
  }
  function startAdditional(mode){
    if(pending||!multiReady||groupsLocked||lobbyGroups.length>=3||!knownPseudo)return;
    setAdditionalFlow(true);setGroupQuery("");setGroupResults(null);setSelectedGroup(null);setGroupPassword("");setCreatorName("");setCreatorPassword("");setCreatorPseudo(knownPseudo);setPseudo(knownPseudo);openEntry(mode);
  }
  async function startCreatorFlow(mode){
    if(pending)return;
    setError("");setPending(true);
    try{
      const membership=await groupRequest("/groups/me");
      const groups=applyLobby(membership),owned=groups.filter(g=>g.isOwner);
      if(mode==="creator-login"&&owned.length>1){showLobby(membership);return;}
      if(mode==="creator-login"||owned.length){
        if(!owned.length){
          setError("Aucun groupe à gérer sur ce navigateur. Seul son créateur peut y accéder.");
          return;
        }
        const result=await groupRequest("/groups/owner/manage?groupId="+encodeURIComponent(owned[0].id));
        setOwnerGroup(result.group);setInviteLink("");setInviteStatus("");setEntryMode("creator-dashboard");return;
      }
      if(membership.group){showLobby(membership);return;}
      setCreatorName("");setCreatorPseudo("");setCreatorPassword("");setOwnerGroup(null);setInviteLink("");setInviteStatus("");openEntry(mode);
    }catch(err){setError(err.message||"Impossible de vérifier ton inscription.");}
    finally{setPending(false);}
  }
  async function registerPublicPlayer(event) {
    event.preventDefault();
    if(pending||!pseudoReady||!connectionsLoaded||!connectionsOpen||connectionsError)return;
    setPending(true);setError("");
    try {
      const result=await groupRequest("/groups/public",{pseudo:pseudo.trim()});
      if(!result.group?.id||!result.group?.name)throw Error("Inscription non confirmée. Réessaie.");
      
      showLobby(await groupRequest("/groups/me"));
    }catch(err){setError(err.message||"Inscription impossible.");}
    finally{setPending(false);}
  }
  async function enterContest(event){
    event.preventDefault();
    if(pending||lobbyError)return;
    setPending(true);setError("");
    try{
      const result=await groupRequest("/game/enter",{});
      const uid=auth.currentUser?.uid;
      if(!uid||!result.group?.id||!result.gameId)throw Error("Entrée dans le concours non confirmée.");
      try{sessionStorage.removeItem(playerSessionKey("miss_manual_exit"));}catch{}
      setUser({role:"player",uid,pseudo:result.group.pseudo,groupId:result.group.id,groupName:result.group.name,gameId:result.gameId});
      navigate("/player",{replace:true});
    }catch(err){setError(err.message||"Accès impossible.");}
    finally{setPending(false);}
  }
  const entryButton = {
    width:"100%", minHeight:52, boxSizing:"border-box", borderRadius:13,
    padding:"13px 12px", color:"white", fontSize:16, fontWeight:800, lineHeight:1.35, cursor:"pointer",
    background:"linear-gradient(110deg,#143b87,#2862bb)", border:"1px solid #64a9ea",
    boxShadow:"0 0 12px rgba(39,131,255,.25)"
  };
  const greenButton = {
    ...entryButton, background:"linear-gradient(110deg,#003b26,#006f42,#009e63)",
    border:"2px solid #15ef98", boxShadow:"0 0 9px #00e58a,0 0 20px rgba(0,235,137,.35)"
  };
  const inputStyle = {
    width:"100%",minHeight:48,padding:"12px",boxSizing:"border-box",
    border:"1px solid #6a82bb",borderRadius:12,fontSize:16
  };
  const notice = message => <p role="status" style={{margin:0,color:"#e0e8ff",fontSize:14,lineHeight:1.5}}>{message}</p>;
  const canEnter = connectionsLoaded && connectionsOpen && !connectionsError;
  function accessControl(isPublic, action, disabled=false, resume=false) {
    const label = isPublic ? "Rejoindre un groupe public et jouer" : resume&&finaleStarted ? "Voir mes résultats" : "Accéder au concours";
    if (canEnter || (resume && finaleStarted && connectionsLoaded && !connectionsError)) return <button type="button" className="group-entry-green" onClick={action} disabled={disabled || pending}
      style={{...greenButton,opacity:disabled || pending ? .55 : 1}}>{label}</button>;
    return <button type="button" className="group-entry-green group-entry-countdown" disabled
      aria-label={connectionsError ? "Impossible de vérifier les connexions" : !connectionsLoaded ? "Connexion au serveur en cours" : remaining.total > 0 ? label + " dans " + remaining.days + " jours, " + remaining.hours + " heures, " + remaining.minutes + " minutes et " + remaining.seconds + " secondes" : "En attente de l’administrateur"}>
      {connectionsError ? "⚠️ Impossible de vérifier les connexions"
        : !connectionsLoaded ? "⏳ Connexion au serveur en cours…"
        : remaining.total > 0 ? <>
          <span className="group-entry-countdown-label">{label} dans :</span>
          <span className="group-entry-clock" aria-hidden="true">
            {[["j",remaining.days],["h",remaining.hours],["min",remaining.minutes],["s",remaining.seconds]].map(([unit,value]) => (
              <span key={unit} className="group-entry-clock-part">
                <span className="group-entry-clock-number">{String(value).padStart(2,"0")}</span>
                <span className="group-entry-clock-unit">{unit}</span>
              </span>
            ))}
          </span>
        </> : <>
          <span className="group-entry-countdown-label">{label}</span>
          <span className="group-entry-clock-wait">En attente de l’ouverture des connexions</span>
        </>}
    </button>;
  }

  function openTestPlayer(){
    const url=testPlayerUrl(window.location.href,crypto.randomUUID());
    if(url)window.open(url,"_blank","noopener,noreferrer");
  }

  return (
    <div className="tv-login-shell tv-show-v3 quiet-lobby-preview"><div className="tv-entry-stage" aria-hidden="true"><img className="tv-stage-crown" src="/images/couronne-prestige.svg" alt="" aria-hidden="true" style={{ width: "clamp(130px, 32vw, 195px)", height: "auto", objectFit: "contain", filter: "drop-shadow(0 0 8px rgba(238,190,107,.35))" }} /></div>
      {backLabel&&<BackNav label={backLabel} onBack={goBack} disabled={pending||showInvitation}/>}
      {screen!=="invite"&&<><header className="tv-hero" style={{ position: "relative", overflow: "hidden", padding: "34px 15px 30px", margin: "-12px -15px 24px", borderRadius: 22, background: "radial-gradient(ellipse at 50% -20%, rgba(248,205,132,.28), transparent 65%), linear-gradient(145deg,#18121b 0%,#0b0c14 100%)", border: "1px solid rgba(232,192,123,.45)", boxShadow: "0 14px 36px rgba(0,0,0,.24)", color: "#fff7e8" }}>
        <img src="/images/couronne-prestige.svg" alt="" aria-hidden="true" style={{ display: "block", width: 108, height: 73, objectFit: "contain", margin: "0 auto 12px", filter: "drop-shadow(0 0 5px rgba(240,198,119,.28))" }} />
        <h1 style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "clamp(34px, 9vw, 49px)", fontWeight: 500, lineHeight: 1.08, letterSpacing: "-.02em", margin: "14px 0 0", color: "#f9e4be", textShadow: "0 2px 22px rgba(238,187,100,.25)" }}>MISS FRANCE <span style={{ display: "block", fontSize: "1.25em", letterSpacing: ".05em" }}>2027</span></h1>
        <div style={{ width: 76, height: 1, margin: "20px auto", background: "linear-gradient(90deg,transparent,#e9c487,transparent)" }} />
        <p style={{ margin: "0 auto", maxWidth: 330, fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", fontSize: "clamp(21px, 5.5vw, 27px)", lineHeight: 1.35, color: "#fff9ee" }}>Qui aura le <span style={{ color: "#f2c784" }}>meilleur pronostic ?</span></p>
      </header>
      <div style={{width:"min(100%,600px)",margin:"0 auto 16px"}}>
        <RulesToggle open={showRules} controls="howto-rules" onToggle={()=>setShowRules(open=>!open)}>Comment jouer ?</RulesToggle>
        <div id="howto-rules" hidden={!showRules}>
        <GroupDiagram/>
      <section className="tv-howto tv-howto-v3" aria-label="Comment jouer" style={{ background: "linear-gradient(160deg, #231131, #18112d)", border: "1px solid #bc79be", color: "white", borderRadius: 22, padding: "18px 12px", marginBottom: 0, marginTop: 10, boxShadow: "0 10px 28px rgba(37,12,56,.23)" }}>
        <div className="rules-intro-2027">
          <style>{`
            .rules-intro-2027{color:#fff;text-align:center;display:grid;gap:14px;margin:0 0 18px;position:relative}
            .rules-intro-2027 *{box-sizing:border-box}
            .rules-intro-2027 .intro-independent{padding:10px 6px 13px;border-bottom:1px solid #e8bc7255;background:radial-gradient(ellipse at 50% 0%,#d9aa4820,transparent 75%)}
            .rules-intro-2027 .intro-kicker{display:flex;align-items:center;justify-content:center;gap:8px;color:#ffe0a2;font:700 clamp(16px,4.7vw,21px)/1.2 Georgia,"Times New Roman",serif}
            .rules-intro-2027 .intro-kicker::before,.rules-intro-2027 .intro-kicker::after{content:"";height:1px;flex:1;background:linear-gradient(90deg,transparent,#f5d38d)}
            .rules-intro-2027 .intro-kicker::after{transform:rotate(180deg)}
            .rules-intro-2027 .intro-independent p{color:#e6e5f4;font-size:clamp(12px,3.55vw,15px);line-height:1.45;margin:7px 0 0}
            .rules-intro-2027 .intro-title{font:700 clamp(19px,5.2vw,25px)/1.25 Georgia,"Times New Roman",serif;color:#ffe0a2;margin:0;text-shadow:0 0 12px #ffbf5d44}
            .rules-intro-2027 .intro-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
            .rules-intro-2027 .intro-option{position:relative;display:flex;align-items:center;flex-direction:column;gap:7px;min-width:0;padding:13px 7px 12px;border-radius:20px;border:1px solid var(--tone);background:radial-gradient(ellipse at 50% 0%,var(--halo),transparent 80%),linear-gradient(160deg,var(--fill),#111738);box-shadow:0 0 11px var(--halo),inset 0 0 13px var(--halo)}
            .rules-intro-2027 .intro-option-icon{width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--tone);border-radius:50%;color:#fff;background:var(--halo);box-shadow:0 0 11px var(--halo)}
            .rules-intro-2027 .intro-option-icon svg{width:25px;height:25px;display:block}
            .rules-intro-2027 .intro-option strong{font-size:clamp(13px,3.8vw,17px);line-height:1.2;color:#fff}
            .rules-intro-2027 .intro-option p{font-size:clamp(12px,3.45vw,15px);line-height:1.35;margin:0;color:#e9e9ff;font-weight:400}
            .rules-intro-2027 .intro-recap{display:grid;gap:5px;text-align:center;border-top:1px solid #edc57c66;border-bottom:1px solid #edc57c66;padding:12px 3px;background:radial-gradient(ellipse at 50% 50%,#b58a3420,transparent 85%)}
            .rules-intro-2027 .intro-recap strong{font-size:clamp(15px,4.3vw,19px);color:#ffe0a2;line-height:1.25}
            .rules-intro-2027 .intro-recap span{font-size:clamp(12px,3.6vw,15px);color:#fff;line-height:1.4}
          `}</style>
          <div className="intro-independent">
            <div className="intro-kicker">Un jeu indépendant</div>
            <p>Pour s’amuser entre amis ou en famille, sans aucune influence sur les votes officiels ni sur l’élection de Miss France.</p>
          </div>
          <h2 className="intro-title">Deux façons de jouer</h2>
          <div className="intro-options">
            <div className="intro-option" style={{"--tone":"#6bbfff","--halo":"#2389ed45","--fill":"#123f77"}}>
              <span className="intro-option-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/></svg></span>
              <strong>Salle publique</strong>
              <p>Joue avec d’autres participants.</p>
            </div>
            <div className="intro-option" style={{"--tone":"#e38afc","--halo":"#c058f344","--fill":"#52217b"}}>
              <span className="intro-option-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 13a5 5 0 0 1 3 5v2"/></svg></span>
              <strong>Groupe privé</strong>
              <p>Crée ton groupe ou rejoins tes amis et ta famille.</p>
            </div>
          </div>
          <div className="intro-recap">
            <strong>Un seul vote par tour !</strong>
            <span>Les mêmes points dans tous tes groupes.<br/>Un classement différent dans chacun.</span>
          </div>
        </div>
        <div className="rules-flow-2027">
          <style>{`
            .rules-flow-2027{--gold:#ffdf91;position:relative;text-align:left;isolation:isolate;margin:16px 0 0;padding:0 2px;color:#fff}
            .rules-flow-2027 *{box-sizing:border-box}
            .rules-flow-2027 .flow-notice{display:grid;grid-template-columns:clamp(54px,18%,78px) minmax(0,1fr);align-items:stretch;position:relative;min-height:64px;margin:0 0 13px;border:1.5px solid var(--edge);border-radius:29px;background:radial-gradient(ellipse at 12% 0%,var(--shine),transparent 55%),linear-gradient(160deg,var(--light),var(--dark) 64%,var(--light));box-shadow:0 0 10px var(--glow),inset 0 0 12px var(--glow);overflow:hidden}
            .rules-flow-2027 .flow-notice::after,.rules-flow-2027 .flow-ribbon::after{content:"";position:absolute;pointer-events:none;bottom:0;left:25%;right:15%;height:2px;background:linear-gradient(90deg,transparent,#fff0b0,transparent);filter:drop-shadow(0 0 5px #ffe09a)}
            .rules-flow-2027 .flow-notice-icon{display:grid;place-items:center;position:relative;font-size:clamp(24px,8vw,40px);padding:8px 10px 8px 4px;filter:drop-shadow(0 2px 3px #0007)}
            .rules-flow-2027 .flow-notice-icon::after{content:"";position:absolute;inset:0 0 0 auto;width:22px;background:linear-gradient(100deg,#a16b20,#fff2ac,#e9aa45);clip-path:polygon(0 0,24% 0,100% 50%,24% 100%,0 100%,76% 50%);filter:drop-shadow(0 0 4px #ffcf65)}
            .rules-flow-2027 .flow-copy{align-self:center;display:block;padding:11px 12px 11px 10px;font-size:clamp(13px,3.8vw,17px);font-weight:700;line-height:1.32;color:#fff;text-shadow:0 1px 3px #0007;overflow-wrap:break-word}
            .rules-flow-2027 .flow-steps{position:relative;display:grid;gap:9px;padding:3px 1px 0;margin-top:0;--medal:clamp(53px,16vw,76px)}
            .rules-flow-2027 .flow-steps::before{content:"";position:absolute;top:-16px;bottom:4px;left:calc(1px + var(--medal)/2 - 2px);width:4px;background:linear-gradient(90deg,#c58b32,#fff4c0,#f6ba48);box-shadow:0 0 8px #ffc754,0 0 14px #ffb13c;z-index:-1}
            .rules-flow-2027 .flow-step{position:relative;display:grid;grid-template-columns:var(--medal) minmax(0,1fr);align-items:center;min-height:var(--medal)}
            .rules-flow-2027 .flow-medal{position:relative;z-index:2;width:var(--medal);height:var(--medal);border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 34% 20%,var(--light),var(--dark) 76%);border:2px solid #ffdc83;box-shadow:0 0 0 1px #a76b27,inset 0 0 9px #fff1ae55,0 0 10px #ffc35a99;color:white;font:italic 700 clamp(25px,8.5vw,39px)/1 Georgia,"Times New Roman",serif;text-shadow:0 2px 3px #0008}
            .rules-flow-2027 .flow-medal::before,.rules-flow-2027 .flow-medal::after{content:"";position:absolute;left:50%;transform:translateX(-50%);width:6px;height:6px;border-radius:50%;background:#fff8c6;box-shadow:0 0 7px 3px #ffca5a}
            .rules-flow-2027 .flow-medal::before{top:-4px}.rules-flow-2027 .flow-medal::after{bottom:-4px}
            .rules-flow-2027 .flow-laurels{position:absolute;width:110%;height:110%;left:-5%;top:-5%;pointer-events:none;filter:drop-shadow(0 1px 2px #4c2400)}
            .rules-flow-2027 .flow-ribbon{position:relative;min-height:calc(var(--medal) - 7px);display:flex;align-items:center;margin-left:-13px;padding:9px 23px 9px 24px;background:linear-gradient(155deg,var(--edge),#ffdf95 48%,var(--edge) 84%);clip-path:polygon(0 0,100% 0,91% 100%,0 100%);border-radius:0 19px 25px 0;isolation:isolate;overflow:hidden}
            .rules-flow-2027 .flow-ribbon::before{content:"";position:absolute;inset:1.5px;z-index:-1;background:radial-gradient(ellipse at 45% 0%,var(--shine),transparent 60%),radial-gradient(ellipse at 100% 100%,var(--glow),transparent 45%),linear-gradient(155deg,var(--light),var(--dark) 62%,var(--light));clip-path:polygon(0 0,100% 0,91% 100%,0 100%);border-radius:0 17px 23px 0}
            .rules-flow-2027 .flow-ribbon .flow-copy{padding:0;font-size:clamp(13px,3.8vw,17px);line-height:1.28}
            .rules-flow-2027 .flow-arrow{height:30px;position:relative;display:flex;justify-content:center;align-items:flex-start;color:#ffdf91;filter:drop-shadow(0 0 5px #f9b743);margin:0 auto -6px;z-index:2}
            .rules-flow-2027 .flow-arrow svg{width:27px;height:30px}
            .rules-flow-2027+.rules-final-show{margin-top:0;border:0;border-radius:20px;box-shadow:none;padding-top:5px;padding-bottom:15px;background:radial-gradient(ellipse at 50% 55%,#70257a55,transparent 72%)}
            .rules-flow-2027+.rules-final-show::before,.rules-flow-2027+.rules-final-show::after{background:none;box-shadow:0 0 8px #ff9de577,0 0 20px #e24cc855;border-color:#ef9de088}
            .rules-flow-2027+.rules-final-show .rules-final-copy{font:700 clamp(19px,5.6vw,27px)/1.25 Georgia,serif;color:#ffe4aa;letter-spacing:.025em}
            .rules-flow-2027+.rules-final-show .rules-final-crown{filter:drop-shadow(0 0 9px #ffc75e99)}
            @media(max-width:350px){.rules-flow-2027 .flow-ribbon{padding-right:17px;padding-left:19px}.rules-flow-2027 .flow-copy{font-size:12px;padding-right:8px}}
          `}</style>
          <div className="flow-notice" style={{"--edge":"#57fbb2","--light":"#087d50","--dark":"#073b32","--shine":"#51f59555","--glow":"#2dfc9c77"}}>
            <span className="flow-notice-icon" aria-hidden="true">⏱️</span><span className="flow-copy">Ouverture du jeu après le décompte du chronomètre.</span>
          </div>
          <div className="flow-notice" style={{"--edge":"#ed77ff","--light":"#8a27bc","--dark":"#371066","--shine":"#e36aff77","--glow":"#e43fff88"}}>
            <span className="flow-notice-icon" aria-hidden="true">⏳</span><span className="flow-copy" aria-label="À chaque tour, valide tes choix à l’ouverture des votes, en même temps qu’à la télévision.">Votes ouverts en même temps qu’à la télé.</span>
          </div>
          <div className="flow-steps">
          {[
            {n:"01",text:"Sélectionne 12 Miss et ton coup de cœur.",light:"#a52b50",dark:"#570c2b",edge:"#ff729a",shine:"#f67a9a88",glow:"#ff256988"},
            {n:"02",text:"Sélectionne 5 Miss.",light:"#0767b3",dark:"#042c65",edge:"#59bdff",shine:"#56baff88",glow:"#00aaff99"},
            {n:"03",text:"Classe les 5 finalistes.",light:"#07895c",dark:"#034934",edge:"#45f5a1",shine:"#60fcb688",glow:"#00ff8c88"}
          ].map(item=>(
            <div className="flow-step" key={item.n} style={{"--light":item.light,"--dark":item.dark,"--edge":item.edge,"--shine":item.shine,"--glow":item.glow}}>
              <span className="flow-medal">{item.n}
                <svg className="flow-laurels" viewBox="0 0 100 100" fill="#ffdb83" aria-hidden="true">
                  {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?"translate(100 0) scale(-1 1)":undefined}>
                    <path d="M45 94Q14 91 8 47" fill="none" stroke="#f4c66b" strokeWidth="1.5"/>
                    {[ [9,48,-31],[11,59,-42],[15,69,-55],[21,78,-67],[29,85,-78],[38,90,-88] ].map(([x,y,a],i)=><g key={i} transform={"translate("+x+" "+y+") rotate("+a+")"}><path d="M0 0Q-8 -7 0 -18Q5 -8 0 0Z"/><path d="M0 0Q8 -6 5 -15Q-1 -8 0 0Z" fill="#e9b34e" transform="rotate(58)"/></g>)}
                  </g>)}
                </svg>
              </span>
              <div className="flow-ribbon"><span className="flow-copy">{item.text}</span></div>
            </div>
          ))}
          </div>
          <div className="flow-arrow" aria-hidden="true"><svg viewBox="0 0 28 32"><path d="M11 0H17V19L26 14L14 31L2 14L11 19Z" fill="currentColor"/></svg></div>
        </div>
        <div className="rules-final-show">
          <style>{`
            .rules-final-show{position:relative;isolation:isolate;overflow:hidden;text-align:center;margin:20px 0 14px;padding:16px 12px 22px;border-radius:17px;border:1.5px solid #e8be78;color:#fff0d9;background:radial-gradient(ellipse at 75% 100%,#641f65 0%,transparent 57%),radial-gradient(ellipse at 8% 0%,#52216d 0%,transparent 43%),linear-gradient(145deg,#160d37,#24154c 55%,#19102c);box-shadow:inset 0 0 22px #ad57ce24,0 0 12px #e9b96920}
            .rules-final-show::before,.rules-final-show::after{content:"";position:absolute;z-index:-1;pointer-events:none;width:85%;height:72%;border:1px solid #ef9de0;border-radius:50%;box-shadow:0 0 8px #ff9de5,0 0 20px #e24cc8,0 0 35px #9b3bb99c;background:linear-gradient(155deg,#d853b540,transparent 35%);transform:rotate(-35deg)}
            .rules-final-show::before{top:-59%;left:-31%}
            .rules-final-show::after{bottom:-59%;right:-32%}
            .rules-final-show .rules-final-crown{display:block;width:clamp(86px,26vw,128px);height:clamp(58px,18vw,87px);object-fit:contain;margin:0 auto 3px;filter:drop-shadow(0 0 8px #ffd18b88)}
            .rules-final-show .rules-final-title{display:block;margin:0;color:#ffe4aa;font:700 clamp(23px,6.8vw,35px)/1.15 Georgia,"Times New Roman",serif;letter-spacing:.025em;text-shadow:0 0 13px #f9bf6355}
            .rules-final-show .rules-final-divider{display:flex;align-items:center;justify-content:center;gap:7px;margin:10px auto 12px;width:68%;color:#ffdb95;font-size:18px;line-height:1;text-shadow:0 0 9px #ffb341}
            .rules-final-show .rules-final-divider::before,.rules-final-show .rules-final-divider::after{content:"";height:1px;flex:1;background:linear-gradient(90deg,transparent,#f8d48a)}
            .rules-final-show .rules-final-divider::after{transform:rotate(180deg)}
            .rules-final-show .rules-final-copy{font-size:14px;line-height:1.5;margin:0;color:#fff0df;font-weight:400}
          `}</style>
          <img className="rules-final-crown" src="/images/couronne-prestige.svg" alt="" aria-hidden="true"/>
          <strong className="rules-final-title">LE SHOW FINAL</strong>
          <div className="rules-final-divider" aria-hidden="true">✦</div>
          <p className="rules-final-copy">Les résultats</p>
        </div>
      </section>
        </div>
      </div>
      </>}
      {screen==="join"&&!additionalFlow&&<div style={{width:"min(100%,600px)",margin:"0 auto 16px"}}>
        <button className="quiet-account" type="button" disabled={pending} onClick={()=>{setError("");setEntryMode("recover-account");}} style={{...entryButton,display:"block",minHeight:74,fontSize:18,margin:0,border:"2px solid #80caff",boxShadow:"0 0 7px rgba(82,173,255,.85),0 0 19px rgba(39,131,255,.6),0 0 30px rgba(39,131,255,.23)"}}>Se connecter à son compte</button>
      </div>}
      <div className={"tv-entry tv-entry-v3 group-entry-panel"+(screen==="joined-group"&&joinedGroup?" group-entry-lobby":"")} style={{display:"grid",gap:12}}>
        <style>{`
          .tv-login-shell .group-entry-panel button { margin-top:0; }
          .tv-login-shell.tv-show-v3 .tv-entry-v3.group-entry-lobby {width:100%;box-sizing:border-box;padding:0!important;border:0!important;border-radius:0;background:transparent!important;box-shadow:none!important;gap:14px!important;}
          .tv-login-shell .group-entry-lobby::before {display:none!important;content:none!important;}
          .group-entry-lobby .waiting-group-card {display:grid;gap:16px;min-width:0;box-sizing:border-box;padding:24px 20px;border:2px solid #ffdb97;border-radius:22px;background:linear-gradient(150deg,rgba(12,34,89,.95),rgba(8,9,43,.98));box-shadow:0 0 20px rgba(255,219,151,.22),0 0 30px rgba(28,126,255,.22);}
          .group-entry-lobby .waiting-group-card h2 {margin:0!important;overflow-wrap:anywhere;font-size:clamp(19px,5.3vw,26px)!important;line-height:1.25;color:#ffe5ad;text-align:center;}
          .group-entry-lobby .waiting-group-roster {display:grid;gap:5px;padding:12px;border:1px solid #64a9ea;border-radius:13px;text-align:left;}
          .group-entry-lobby .waiting-group-roster h3 {margin:0 0 7px;color:#ffe5ad;text-align:center;font-size:clamp(16px,4.6vw,21px);}
          .group-entry-lobby .waiting-group-member {display:flex;align-items:center;gap:9px;padding:7px 0;color:#e0e8ff;overflow-wrap:anywhere;min-width:0;}
          .group-entry-lobby .waiting-group-count {margin:2px 0 0;text-align:center;font-size:14px;color:#e0e8ff;font-weight:700;}
          .tv-login-shell .group-entry-lobby button.waiting-group-action {display:flex;justify-content:center;align-items:center;gap:8px;padding:12px 10px;min-height:54px;font-size:15px;line-height:1.3;}
          .tv-login-shell .group-entry-lobby button.waiting-group-action:disabled {opacity:.62;cursor:not-allowed;}
          .group-entry-lobby .waiting-group-access {margin-top:4px;}
          .group-entry-lobby .waiting-group-access button {width:100%;}
          .tv-login-shell .waiting-return {display:block;margin:18px auto 0;background:transparent!important;color:#c6d3ee!important;border:0!important;box-shadow:none!important;font-size:14px;min-height:42px;padding:8px;}
          .tv-login-shell .group-entry-lobby + .demo-entry-link {padding-top:14px!important;}
          .tv-login-shell .group-entry-panel button.group-entry-blue {
            background:linear-gradient(110deg,#143b87,#2862bb)!important;
            color:#fff!important;border:1px solid #64a9ea!important;
            box-shadow:0 0 12px rgba(39,131,255,.25)!important;font-size:16px;
          }
          .tv-login-shell .group-entry-panel button.group-entry-neon {
            border:2px solid #80caff!important;
            box-shadow:0 0 7px rgba(82,173,255,.85),0 0 19px rgba(39,131,255,.6),0 0 30px rgba(39,131,255,.23)!important;font-size:16px;
          }
          /* Explicit styles override the older first-of-type gold rule. */
          .tv-login-shell .group-entry-panel button.group-entry-invite {
            background:linear-gradient(110deg,#b94b24 0%,#c52c68 48%,#8136bd 100%)!important;
            border:2px solid #ff9acf!important;color:#fff!important;
            box-shadow:0 0 9px rgba(255,115,181,.8),0 0 22px rgba(229,54,147,.38)!important;
            font-size:16px;
          }
          .tv-login-shell .group-entry-panel button.group-entry-participants {
            background:linear-gradient(110deg,#142650,#203e75)!important;
            color:#ffe5ad!important;border:0!important;box-shadow:none!important;
            font-size:17px;
          }
          .tv-login-shell .group-entry-panel button.waiting-group-action {background:linear-gradient(110deg,#14366b,#204783)!important;border:1px solid #649ad5!important;box-shadow:0 0 6px rgba(39,131,255,.18)!important;opacity:1!important;color:#fff!important;}
          .tv-login-shell .group-entry-panel button.waiting-group-action:disabled {opacity:.62!important;}
           .tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-add {width:100%!important;max-width:100%;min-width:0;box-sizing:border-box;margin:0!important;color:#fff!important;border:2px solid #e0b3ff!important;border-radius:15px!important;box-shadow:0 0 12px rgba(178,93,255,.55)!important;opacity:1!important;}
           .tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-join {background:linear-gradient(120deg,#6b25b7,#983dd4)!important;}
           .tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-create {background:linear-gradient(120deg,#9b246e,#b94297)!important;border-color:#ffc0e6!important;box-shadow:0 0 12px rgba(235,88,185,.42)!important;}
           .tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-add:disabled {opacity:1!important;color:#f0e3fc!important;background:#49335e!important;border-color:#a78bc2!important;box-shadow:none!important;cursor:not-allowed;}
           .waiting-group-add svg {flex-shrink:0;}
          .tv-login-shell .group-entry-panel button.group-entry-green {
            background:linear-gradient(135deg,#008743,#00c96b,#00a854)!important;
            color:#fff!important;border:2px solid #46ff9b!important;
            box-shadow:0 0 9px #00e58a,0 0 20px rgba(0,235,137,.35)!important;font-size:16px;
          }
          .tv-login-shell .group-entry-panel button.group-entry-countdown:disabled {
            opacity:1!important;cursor:not-allowed;
            min-height:90px;padding:15px 8px!important;
            box-sizing:border-box;display:grid;gap:10px;align-content:center;
            text-align:center;line-height:1.35;
          }
          .group-entry-countdown-label { display:block;color:#fff;font-size:16px;font-weight:800; }
          .group-entry-clock {
            display:flex;justify-content:center;align-items:baseline;gap:clamp(5px,2vw,13px);
            white-space:nowrap;font-variant-numeric:tabular-nums;color:#ff2020;
            text-shadow:0 1px 2px #002b17,0 0 1px #002b17;
          }
          .group-entry-clock-part {display:inline-flex;gap:2px;align-items:baseline;}
          .group-entry-clock-number {font-size:clamp(21px,6.4vw,30px);font-weight:900;line-height:1.1;}
          .group-entry-clock-unit {font-size:clamp(12px,3.5vw,16px);font-weight:800;}
          .group-entry-clock-wait {font-size:13px;color:#fff;}
          .tv-login-shell .group-entry-panel button.group-entry-danger {
            background:linear-gradient(135deg,#73263d,#a5394e)!important;
            color:#fff!important;border:1px solid #e4778d!important;
            box-shadow:none!important;font-size:13px;font-weight:700;
          }
          .tv-login-shell .group-entry-panel button.group-entry-remove {
            background:linear-gradient(135deg,#7b233e,#a8334c)!important;
            color:#fff!important;border:1px solid #ff859c!important;
            box-shadow:0 0 9px rgba(255,85,117,.25)!important;
            flex:0 0 auto!important;width:auto!important;min-width:0!important;min-height:32px!important;padding:7px 12px!important;font-size:12px!important;line-height:1.2!important;border-radius:8px!important;
          }
          .tv-login-shell .group-entry-panel button.group-entry-back {
            background:transparent!important;color:#c6d3ee!important;
            border:0!important;box-shadow:none!important;font-size:14px;
          }
        `}</style>
        {screen === "home" && <>
          {recoverableGroup&&<button type="button" className="group-entry-blue" style={entryButton} onClick={recoverGroup} disabled={pending}>Mon compte</button>}
          {accessControl(true, () => openEntry("public"))}
          <button type="button" className="group-entry-blue group-entry-neon" style={entryButton} disabled={pending} onClick={() => openEntry("join")}>Rejoindre un groupe d’amis ou de famille</button>
          <button type="button" className="group-entry-gold" style={{...entryButton,background:"linear-gradient(135deg,#d9a42d,#ffe078,#e8b63e)",color:"#342303",border:"2px solid #ffdf77",boxShadow:"0 0 12px rgba(255,204,70,.42)"}} onClick={() => openEntry("manage")}>Créer / Gérer son groupe</button>
        </>}
        {screen === "public" && <>
          <input aria-label="Mon pseudo" autoComplete="nickname" maxLength={24} placeholder="Mon pseudo" value={pseudo} disabled={pending} onChange={e => setPseudo(e.target.value)} style={inputStyle}/>
          {pseudoFeedback()}
          {notice("Tu seras automatiquement inscrit dans une salle publique de 30 joueurs maximum. Si tu appartiens déjà à un groupe, tu retrouveras ton groupe actuel.")}
          {accessControl(true,registerPublicPlayer,!pseudoReady)}
          {pending&&notice("Inscription en cours…")}
        </>}
        {screen === "invite" && <>
          {inviteGroup&&!inviteForm&&<InvitationCard name={inviteGroup.name} password={invitationPassword} disabled={pending||!inviteIdentityReady||!!knownPseudo&&!multiReady||lobbyGroups.length>=3&&!lobbyGroups.some(g=>g.id===inviteGroup.id)} onJoin={()=>{setError("");setInviteForm(true);}}/>}
          {inviteGroup&&lobbyGroups.length>=3&&!lobbyGroups.some(g=>g.id===inviteGroup.id)&&notice("Tu appartiens déjà à trois groupes. Tu ne peux pas en rejoindre un quatrième.")}
          {inviteGroup&&inviteForm&&<form className="miss-invite-card miss-invite-form" onSubmit={acceptInvite}>
            <h2 ref={inviteStepHeading} tabIndex={-1}>Bienvenue dans le groupe {inviteGroup.name} !</h2>
            <p style={{color:"#b3c9eb"}}>{knownPseudo?"Tu peux conserver ton pseudo habituel.":"Choisis ton pseudo et c’est parti !"}</p>
            <input aria-label="Mon pseudo" autoComplete="nickname" maxLength={24} placeholder="Mon pseudo" value={knownPseudo||pseudo} readOnly={!!knownPseudo} disabled={pending} onChange={e=>setPseudo(e.target.value)} style={inputStyle}/>
            {!knownPseudo&&pseudoFeedback()}
            <button type="submit" className="group-entry-green" style={greenButton} disabled={rejoinSent||pending||!inviteIdentityReady||(!knownPseudo&&!pseudoReady)||!!knownPseudo&&!multiReady||lobbyGroups.length>=3&&!lobbyGroups.some(g=>g.id===inviteGroup.id)}>{pending?"Inscription en cours…":inviteGroup.rejoinRequired?"Envoyer une demande au créateur":"Rejoindre le groupe"}</button>
            {rejoinSent&&<p role="status" style={{color:"#8fffc1"}}>Demande envoyée au créateur du groupe. Tu conserves tes autres groupes.</p>}
          </form>}
          {inviteStatus!=="ok"&&notice(inviteStatus||"Vérification de l’invitation…")}
        </>}
        {screen === "join" && <>
          <h2 style={{margin:0,color:"#ffe5ad",fontSize:20,textAlign:"center"}}>Rejoindre un groupe</h2>
          {knownPseudo&&notice("Connecté en tant que "+knownPseudo+" · "+lobbyGroups.length+"/3 groupes")}
          {groupsLocked&&notice("Le concours a commencé : les inscriptions aux groupes sont verrouillées.")}
          {lobbyGroups.length>=3&&notice("Tu as déjà atteint la limite de trois groupes.")}
          <form onSubmit={searchRealGroups} style={{display:"grid",gap:12}}>
            <input aria-label="Nom du groupe" placeholder="Nom du groupe" autoComplete="off" autoCorrect="off" maxLength={80} value={groupQuery} disabled={pending} onChange={e => {searchGeneration.current++;setGroupQuery(e.target.value);setGroupResults(null);setGroupSearching(false);setError("");}} style={inputStyle}/>
            <button type="submit" className="group-entry-blue" style={entryButton} disabled={pending||groupSearching||groupQuery.trim().length<2}>{groupSearching?"Recherche en cours…":"Rechercher"}</button>
            {groupQuery.trim().length<2&&notice("Tape au moins deux lettres pour afficher les suggestions.")}
          </form>
          {groupResults !== null && <div aria-live="polite" style={{display:"grid",gap:10,textAlign:"left"}}>
            
            {groupResults.length === 0 ? notice("Aucun groupe correspondant. Essaie une autre recherche.") : <>
              <p style={{margin:0,color:"#e0e8ff",fontWeight:700}}>Choisis ton groupe :</p>
              {groupResults.map(group => <button key={group.id} type="button" className="group-entry-blue" style={{...entryButton,textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center"}} disabled={!searchMembershipReady||groupsLocked||lobbyGroups.length>=3||!firebaseIdentity} onClick={() => selectPreviewGroup(group)}>
                <span>{group.name}{typeof group.memberCount==="number"&&<small style={{display:"block",color:"#d7e8ff",fontWeight:500}}>{group.memberCount}/30 participants</small>}</span><span aria-hidden="true">›</span>
              </button>)}
            </>}
          </div>}
        </>}
        {screen === "recover-account" && <form onSubmit={restoreAccount} style={{display:"grid",gap:12}}>
          <h2 style={{margin:0,color:"#ffe5ad",fontSize:20}}>Se connecter à son compte</h2>
          {notice("Saisis ton pseudo et le mot de passe de ton groupe pour retrouver ton inscription.")}
          <input aria-label="Mon pseudo" autoComplete="nickname" maxLength={24} placeholder="Mon pseudo" value={recoveryPseudo} onChange={e=>setRecoveryPseudo(e.target.value)} disabled={pending} style={inputStyle}/>
          <input aria-label="Mot de passe du groupe" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={128} placeholder="Mot de passe du groupe" value={recoveryInput} onChange={e=>{setRecoveryInput(e.target.value);setError("");}} disabled={pending} style={inputStyle}/>
          <button type="submit" className="group-entry-green" style={greenButton} disabled={pending||!firebaseIdentity}>{pending?"Connexion…":"Se connecter"}</button>
        </form>}
        {screen === "join-group" && selectedGroup && <form onSubmit={submitRealGroup} style={{display:"grid",gap:12}}>
          <h2 style={{margin:0,color:"#ffe5ad",fontSize:19}}>Rejoindre {selectedGroup.name}</h2>
          {additionalFlow?notice("Connecté en tant que "+knownPseudo):<><input aria-label="Mon pseudo" autoComplete="nickname" maxLength={24} placeholder="Mon pseudo" value={pseudo} onChange={e => setPseudo(e.target.value)} style={inputStyle}/>{pseudoFeedback()}</>}
          <input type="password" aria-label="Mot de passe du groupe" autoComplete="off" placeholder="Mot de passe du groupe" maxLength={128} value={groupPassword} onChange={e => setGroupPassword(e.target.value)} style={inputStyle}/>
          <button type="submit" className="group-entry-green" style={greenButton} disabled={rejoinSent||pending||(!additionalFlow&&!pseudoReady)||groupPassword.length<6}>{pending?"Inscription en cours…":selectedGroup.rejoinRequired?"Envoyer une demande au créateur":"Intégrer le groupe"}</button>
          {rejoinSent&&<p role="status" style={{color:"#8fffc1"}}>Demande envoyée au créateur du groupe. Tu conserves tes autres groupes.</p>}
        </form>}
        {screen==="rename-pseudo"&&knownPseudo&&<form onSubmit={saveRename} style={{display:"grid",gap:12}}>
          <h2 style={{margin:0,color:"#ffe5ad",fontSize:21}}>Modifier mon pseudo</h2>
          {notice("Pseudo actuel : "+renameFrom)}
          <label style={{display:"grid",gap:6,textAlign:"left",color:"#e0e8ff"}}>Nouveau pseudo<input aria-label="Nouveau pseudo" autoComplete="nickname" autoCorrect="off" maxLength={24} value={renameDraft} disabled={pending} onChange={e=>{setRenameDraft(e.target.value);setError("");}} style={inputStyle}/></label>
          {renameDraft.trim()!==renameFrom&&pseudoFeedback()}
          {notice("Ton nouveau pseudo sera utilisé dans tous tes groupes. Pour te reconnecter, utilise ce nouveau pseudo et le même mot de passe de groupe.")}
          <button type="submit" className="group-entry-green" style={greenButton} disabled={pending||!pseudoReady||!renameDraft.trim()||renameDraft.trim()===renameFrom}>{pending?"Modification…":"Enregistrer mon nouveau pseudo"}</button>
        </form>}
        {screen === "joined-group" && joinedGroup && <>
          {!groupsLocked&&<button type="button" className="group-entry-blue" style={entryButton} onClick={startRename} disabled={pending||!!lobbyError}>✎ Modifier mon pseudo</button>}
          {renameNotice&&<p role="status" style={{color:"#8fffc1",margin:0}}>{renameNotice}</p>}
          <WaitingGroups groups={lobbyGroups.length?lobbyGroups:[{...joinedGroup,members:lobbyMembers}]} buttonStyle={entryButton} onJoin={multiReady?()=>startAdditional("join"):undefined} onCreate={multiReady?()=>startAdditional("create-group"):undefined} onManage={manageSelected} pending={pending||!!lobbyError} locked={groupsLocked}/>
          <div className="waiting-group-access">{accessControl(false,enterContest,!!lobbyError,joinedGroup.entered===true)}</div>
        </>}
        {screen === "manage" && <>
          <button type="button" className="group-entry-gold" style={{...entryButton,background:"linear-gradient(135deg,#d9a42d,#ffe078,#e8b63e)",color:"#342303",border:"2px solid #ffdf77",boxShadow:"0 0 12px rgba(255,204,70,.42)"}} disabled={pending} onClick={()=>startCreatorFlow("create-group")}>Créer un groupe</button>
          <button type="button" className="group-entry-blue group-entry-neon" style={entryButton} disabled={pending} onClick={()=>startCreatorFlow("creator-login")}>Gérer mon groupe</button>
        </>}
        {screen === "create-group" && <form onSubmit={createRealGroup} style={{display:"grid",gap:12,textAlign:"left"}}>
          <h2 style={{margin:0,color:"#ffe5ad",fontSize:19,textAlign:"center"}}>Créer ton groupe</h2>
          {additionalFlow?notice("Connecté en tant que "+knownPseudo):<label style={{display:"grid",gap:5,color:"#e0e8ff",fontSize:14}}>Ton pseudo
            <input autoComplete="nickname" maxLength={24} required placeholder="Mon pseudo" value={creatorPseudo} onChange={e=>setCreatorPseudo(e.target.value)} disabled={pending} style={inputStyle}/>
            {pseudoFeedback()}
          </label>}
          <label style={{display:"grid",gap:5,color:"#e0e8ff",fontSize:14}}>Nom du groupe
            <input autoComplete="off" maxLength={80} required placeholder="Nom du groupe" value={creatorName} onChange={e=>setCreatorName(e.target.value)} disabled={pending} style={inputStyle}/>
            {nameFeedback()}
          </label>
          <label style={{display:"grid",gap:5,color:"#e0e8ff",fontSize:14}}>Mot de passe du groupe
            <input type="password" autoComplete="new-password" minLength={6} maxLength={128} required placeholder="Mot de passe (6 caractères minimum)" value={creatorPassword} onChange={e=>setCreatorPassword(e.target.value)} disabled={pending} style={inputStyle}/>
          </label>
          <p style={{fontSize:14,fontWeight:700,color:"#ffe5ad",margin:0,lineHeight:1.5}}>Crée un mot de passe qui sera partagé avec tes amis. <strong style={{display:"block",color:"#ffcf99",fontWeight:900}}>⚠ N’utilise pas de mot de passe personnel.</strong></p>
          <button type="submit" className="group-entry-green" style={greenButton} disabled={pending||!firebaseIdentity||!nameReady||(!additionalFlow&&!pseudoReady)||creatorPassword.length<6}>{pending?"Création…":"Créer mon groupe"}</button>
        </form>}
        {(screen === "creator-confirm" || screen === "creator-dashboard") && ownerGroup && <>
          <p style={{fontSize:12,color:"#78ffbd",margin:0}}>Groupe enregistré</p>
          <h2 style={{margin:0,color:"#ffe5ad",fontSize:21}}>{screen==="creator-confirm"?"Ton groupe est créé !":"Gérer mon groupe"}</h2>
          <div style={{padding:"16px 12px",background:"rgba(84,118,189,.17)",border:"1px solid #64a9ea",borderRadius:13}}>
            <div style={{fontSize:20,fontWeight:800,color:"#fff",overflowWrap:"anywhere"}}>{ownerGroup.name}</div>
            <p style={{margin:"8px 0 0",color:"#c6d3ee"}}>{ownerGroup.memberCount} participant{ownerGroup.memberCount>1?"s":""} · {ownerGroup.pseudo} (créateur)</p>
          </div>
          <button type="button" className="group-entry-invite" style={{...entryButton,background:"linear-gradient(110deg,#b94b24 0%,#c52c68 48%,#8136bd 100%)",border:"2px solid #ff9acf",boxShadow:"0 0 9px rgba(255,115,181,.8), 0 0 22px rgba(229,54,147,.38)",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",gap:10}} disabled={pending||ownerGroup.locked} onClick={()=>setShowInvitation(true)}><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>Inviter mes amis</button>
          {(ownerGroup.rejoinRequests||[]).length>0&&<section role="status" style={{display:"grid",gap:10,padding:14,background:"#39205a",border:"2px solid #e7b5ff",borderRadius:13}}>
            <strong>🔔 Demandes de réintégration ({ownerGroup.rejoinRequests.length})</strong>
            {ownerGroup.rejoinRequests.map(r=><div key={r.uid} style={{display:"grid",gap:8}}><p>{r.pseudo} souhaite réintégrer {ownerGroup.name}.</p><button type="button" className="group-entry-green" disabled={pending||ownerGroup.locked} onClick={()=>void ownerAction("accept_rejoin",undefined,r.uid)}>Accepter</button><button type="button" className="group-entry-danger" disabled={pending||ownerGroup.locked} onClick={()=>void ownerAction("refuse_rejoin",undefined,r.uid)}>Refuser</button></div>)}
          </section>}
          {showInvitation&&ownerGroup.isOwner&&<InvitationPreview key={ownerGroup.id} group={ownerGroup} load={loadInvitation} onClose={()=>setShowInvitation(false)}/>}
          {inviteStatus&&notice(inviteStatus)}
          {pending&&<p role="status" style={{color:"#ffe5ad",margin:0}}>Communication avec le serveur…</p>}
          {accessControl(false,enterContest,!!lobbyError,ownerGroup.entered===true)}
          {screen==="creator-confirm"?<button type="button" className="group-entry-blue" style={entryButton} onClick={()=>{setCreatorPassword("");openEntry("creator-dashboard");}}>Gérer mon groupe</button>:<>
            <section style={{display:"grid",gap:showParticipants?10:0,border:"1px solid #64a9ea",borderRadius:13,background:"rgba(84,118,189,.13)",textAlign:"left",overflow:"hidden"}}>
              <button type="button" className="group-entry-participants" aria-expanded={showParticipants} aria-controls="owner-participants" onClick={()=>setShowParticipants(open=>!open)} style={{...entryButton,minHeight:54,position:"relative",margin:0,padding:"14px 36px",border:0,borderRadius:12,background:"linear-gradient(110deg,#142650,#203e75)",boxShadow:"none",color:"#ffe5ad",fontSize:17}}>Participants ({ownerGroup.memberCount}/30)<span aria-hidden="true" style={{position:"absolute",right:14,top:"50%",transform:showParticipants?"translateY(-50%) rotate(180deg)":"translateY(-50%)",transition:"transform .18s ease",color:"#d7e8ff",fontSize:22,lineHeight:1}}>⌄</span></button>
              <div id="owner-participants" hidden={!showParticipants} style={{padding:showParticipants?"0 12px 12px":0}}>{showParticipants&&<div style={{display:"grid",gap:10}}>
              {ownerGroup.members.map(member=><div key={member.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:10,borderRadius:9,background:"#1b315d"}}>
                <span style={{flex:1,minWidth:0,overflowWrap:"anywhere",textAlign:"left",paddingRight:10}}>{member.pseudo}</span>{member.isOwner?<span style={{fontSize:12,color:"#ffe5ad"}}>Créateur</span>:<button type="button" className="group-entry-remove" disabled={pending||ownerGroup.locked} onClick={()=>{if(window.confirm("Retirer "+member.pseudo+" du groupe ?"))void ownerAction("remove",undefined,member.id);}}>Retirer</button>}
              </div>)}
              </div>}</div>
            </section>
          </>}
        </>}
        {lobbyGroup&&firebaseIdentity&&<MultiGroupChat user={{uid:firebaseIdentity,pseudo:lobbyGroup.pseudo}} groups={lobbyGroups.length?lobbyGroups:[lobbyGroup]} request={groupRequest}/>}
        {lobbyGroup&&lobbyError&&<p role="alert" style={{color:"#ffd0cf"}}>{lobbyError}</p>}
        {error && <p role="alert" style={{color:"#ffd0cf",margin:0}}>{error}</p>}
      </div>
      {screen==="home"&&<PublicInvitation/>}
      {screen!=="invite" && demoLoaded && demoEnabled && <div className="demo-entry-link" style={{ textAlign: "center", padding: "25px 10px 0" }}><button type="button" onClick={() => navigate("/demo")} style={{ background: "linear-gradient(110deg,#143b87,#2862bb)", border: "2px solid #dfbe7b", borderRadius: 15, boxShadow: "0 0 18px rgba(39,131,255,.45),0 0 14px rgba(246,198,102,.3)", color: "white", padding: "15px 24px", fontSize: 16, fontWeight: 800 }}>✦ ESSAYER LA DÉMO · SANS INSCRIPTION ✦</button></div>}
      <VisitorContact request={groupRequest} ready={!!firebaseIdentity}/>
      {screen!=="invite"&&<footer style={{ textAlign: "center", margin: "38px auto 0", padding: "12px 0 20px" }}>
        {window.location.origin===TEST_ORIGIN&&<div style={{display:"grid",justifyItems:"center",gap:9,marginBottom:14}}>
          {simulatedPlayerApp&&<p role="status" style={{color:"#ffd49c",fontSize:13,margin:0}}>Session de joueur simulé · {firebaseIdentity?("Identité "+firebaseIdentity.slice(0,8)):"Authentification en cours…"}</p>}
          <button type="button" onClick={openTestPlayer} disabled={pending} style={{background:"rgba(255,255,255,.06)",border:"1px dashed #9ba8c8",borderRadius:10,color:"#dce6ff",fontSize:13,padding:"9px 14px"}}>＋ Simuler un nouveau joueur</button>
          <p style={{color:"#9ba8c8",fontSize:12,margin:0}}>Ouvre un autre onglet sans modifier ton joueur actuel.</p>
          {simulatedPlayerApp&&<a href={TEST_ORIGIN+"/#/login"} style={{color:"#c6d3ee",fontSize:12}}>Revenir à ma session normale</a>}
        </div>}
        {!simulatedPlayerApp&&<a href={adminSessionUrl(window.location.href)} target="_blank" rel="noopener noreferrer" style={{color:"#9ba8c8",fontSize:12,textDecoration:"underline",textUnderlineOffset:3}}>Administrateur</a>}
        <TrafficNotice/>
      </footer>}

      <style>{`
        /* Test-only visual treatment. Scoped to Login, never the game or admin. */
        body:has(.quiet-lobby-preview){background:#111827;color:#f5f3ee}
        .quiet-lobby-preview.tv-login-shell.tv-show-v3{max-width:640px;padding:20px 16px 70px;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
        .quiet-lobby-preview .tv-entry-stage{display:none!important}
        .quiet-lobby-preview.tv-login-shell.tv-show-v3 .tv-hero{margin:0 auto 20px!important;padding:20px 12px 24px!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;backdrop-filter:none!important}
        .quiet-lobby-preview.tv-login-shell .tv-hero::before,.quiet-lobby-preview.tv-login-shell .tv-hero::after{display:none!important}
        .quiet-lobby-preview .tv-hero img{width:74px!important;height:52px!important;margin:0 auto 8px!important;filter:none!important;animation:none!important}
        .quiet-lobby-preview.tv-login-shell .tv-hero h1{color:#f1ddba!important;background:none!important;font-size:clamp(29px,8.5vw,47px)!important;letter-spacing:.045em!important;text-shadow:none!important;margin:0!important;line-height:1.04!important}
        .quiet-lobby-preview.tv-login-shell .tv-hero h1 span{display:inline!important;font-size:1em!important;letter-spacing:inherit!important}
        .quiet-lobby-preview .tv-hero h1+div{margin:15px auto!important;background:#b99a65!important;width:42px!important;opacity:.65}
        .quiet-lobby-preview .tv-hero p{font:400 clamp(16px,4.6vw,22px)/1.45 system-ui,sans-serif!important;color:#cbd1de!important}
        .quiet-lobby-preview .tv-hero p span{color:#e5c998!important}
        .quiet-lobby-preview.tv-login-shell .miss-rules-invite{min-height:54px!important;padding:12px 40px!important;border:1px solid #6c6288!important;border-radius:12px!important;background:#302942!important;box-shadow:none!important;font-weight:650!important}
        .quiet-lobby-preview .miss-rules-invite span span{font-size:17px!important;font-weight:650!important}
        .quiet-lobby-preview .miss-rules-invite::after{display:none!important;animation:none!important}
        .quiet-lobby-preview .miss-rules-arrow{animation:none!important}
        .quiet-lobby-preview.tv-login-shell.tv-show-v3 .tv-howto-v3{background:#192233!important;border:1px solid #354157!important;box-shadow:none!important;border-radius:15px!important;padding:15px 12px!important}
        .quiet-lobby-preview .rules-intro-2027 .intro-option{background:#222e45!important;box-shadow:none!important;border:1px solid #42506a!important}
        .quiet-lobby-preview .rules-intro-2027 .intro-option-icon{background:#2c3952!important;box-shadow:none!important;border-color:#53617b!important}
        .quiet-lobby-preview .rules-intro-2027 .intro-title{ text-shadow:none!important }
        .quiet-lobby-preview .rules-intro-2027 .intro-independent,.quiet-lobby-preview .rules-intro-2027 .intro-recap{background:none!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-notice{box-shadow:none!important;border:1px solid #526276!important;background:var(--dark)!important;border-radius:13px!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-notice::after,.quiet-lobby-preview .rules-flow-2027 .flow-ribbon::after{display:none!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-medal{box-shadow:none!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-medal::before,.quiet-lobby-preview .rules-flow-2027 .flow-medal::after,.quiet-lobby-preview .rules-flow-2027 .flow-steps::before{box-shadow:none!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-ribbon{background:var(--edge)!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-ribbon::before{background:var(--dark)!important}
        .quiet-lobby-preview .rules-flow-2027 .flow-arrow,.quiet-lobby-preview .rules-final-crown{filter:none!important}
        .quiet-lobby-preview .rules-final-show::before,.quiet-lobby-preview .rules-final-show::after{display:none!important}
        .quiet-lobby-preview .rules-final-show{background:transparent!important;border:0!important;box-shadow:none!important}
        .quiet-lobby-preview .rules-final-title,.quiet-lobby-preview .rules-final-divider{text-shadow:none!important}
        .quiet-lobby-preview.tv-login-shell.tv-show-v3 .tv-entry-v3{box-sizing:border-box;width:100%;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;gap:11px!important}
        .quiet-lobby-preview .tv-entry-v3::before,.quiet-lobby-preview .tv-entry-v3::after{display:none!important}
        .quiet-lobby-preview.tv-login-shell button.quiet-account{min-height:52px!important;background:#202b40!important;border:1px solid #46536c!important;border-radius:12px!important;color:#f3f5fa!important;box-shadow:none!important;font-size:15px!important;font-weight:650!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button{box-shadow:none!important;border-radius:12px!important;text-shadow:none!important;transition:background .15s,opacity .15s,transform .15s!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-blue,.quiet-lobby-preview.tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-action{background:#202c43!important;color:#f3f5fa!important;border:1px solid #43536e!important;box-shadow:none!important;font-weight:650!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-gold{background:#d9bd87!important;color:#252016!important;border:1px solid #dfc798!important;box-shadow:none!important;font-weight:700!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-green{background:#255d50!important;color:#fff!important;border:1px solid #478d79!important;box-shadow:none!important;font-weight:650!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-countdown:disabled{background:#1b2c33!important;border:1px solid #426d65!important}
        .quiet-lobby-preview .group-entry-clock{color:#efc78e!important;text-shadow:none!important}
        .quiet-lobby-preview .group-entry-clock-number{font-weight:700!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-invite{background:#483653!important;border:1px solid #786487!important;box-shadow:none!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-participants{background:#202c43!important;border:0!important;box-shadow:none!important;color:#efdfc3!important}
        .quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-danger,.quiet-lobby-preview.tv-login-shell .group-entry-panel button.group-entry-remove{background:#633244!important;border:1px solid #915268!important;box-shadow:none!important}
        .quiet-lobby-preview.tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-add{background:#252e46!important;border:1px solid #4d5974!important;color:#fff!important;box-shadow:none!important}
        .quiet-lobby-preview.tv-login-shell.tv-show-v3 .group-entry-panel button.waiting-group-add:disabled{opacity:.55!important}
        .quiet-lobby-preview .group-entry-lobby .waiting-group-card{background:#1b2639!important;border:1px solid #3c4a61!important;box-shadow:none!important;border-radius:15px!important;padding:17px 14px!important;gap:12px!important}
        .quiet-lobby-preview .group-entry-lobby .waiting-group-card h2{font-size:clamp(16px,4.7vw,21px)!important;text-transform:none!important;letter-spacing:0!important;color:#efdfc3!important;background:none!important}
        .quiet-lobby-preview .group-entry-lobby .waiting-group-roster{border:0!important;background:#151e30!important;border-radius:10px!important;padding:12px!important}
        .quiet-lobby-preview .group-entry-lobby .waiting-group-roster h3{font-size:15px!important;color:#d9dfeb!important;background:none!important;text-transform:none!important}
        .quiet-lobby-preview .group-entry-lobby .waiting-group-count{font-weight:500!important;color:#b6bfd0!important}
        .quiet-lobby-preview .group-entry-panel input{background:#172031!important;border-color:#45526b!important;color:#f4f6fb!important;box-shadow:none!important}
        .quiet-lobby-preview .group-entry-panel input::placeholder{color:#a7b2c6!important}
        .quiet-lobby-preview .group-entry-panel h2,.quiet-lobby-preview .group-entry-panel h3{background:none!important;text-transform:none!important;letter-spacing:0!important;text-shadow:none!important}
        .quiet-lobby-preview .demo-entry-link button{background:#202b40!important;border:1px solid #53617b!important;box-shadow:none!important;font-weight:650!important}
        .quiet-lobby-preview button:hover:not(:disabled){transform:none!important;filter:brightness(1.08);box-shadow:none!important}
        .quiet-lobby-preview button:focus-visible,.quiet-lobby-preview input:focus-visible{outline:2px solid #e4c78d!important;outline-offset:3px}
      `}</style>
    </div>
  );
}
