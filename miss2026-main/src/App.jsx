// src/App.jsx

import React, { useEffect, useState, useContext } from "react";
import {
  HashRouter as Router,   // ⭐ LA LIGNE IMPORTANTE
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import Login from "./pages/Login";
import Demo from "./pages/Demo";
import {adminSessionUrl,playerSessionKey} from "./testPlayerSession.mjs";
import GameSession from "./GameSession";

import { AppContext } from "./context/AppContext";
import FinaleOverlay from "./components/FinaleOverlay";
import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import {restoredPlayer} from "./sessionRecovery.mjs";

export default function App() {
  return (
    <Router>
      <RouterContent />
    </Router>
  );
}

function RouterContent() {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem(playerSessionKey("miss_user"));
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [recoveryError,setRecoveryError]=useState("");
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true,seq=0,timer=null,controller=null;
    const cancel=()=>{clearTimeout(timer);timer=null;controller?.abort();controller=null;};
    const stop=onAuthStateChanged(auth,firebaseUser=>{
      cancel();
      const n=++seq;
      setRecoveryError("");setAuthReady(false);
      if(!firebaseUser||firebaseUser.uid===import.meta.env.VITE_ADMIN_UID){
        setUser(null);setAuthReady(true);return;
      }
      const current=()=>active&&seq===n&&auth.currentUser?.uid===firebaseUser.uid;
      let attempt=0,forceToken=false;
      async function recover(){
        if(!current())return;
        let retryable=true;
        try{
          if(window.location.origin!=="https://miss2027-test.onrender.com"){
            retryable=false;throw Error("Origine test invalide.");
          }
          const token=await firebaseUser.getIdToken(forceToken);
          if(!current())return;
          controller=new AbortController();
          const requestController=controller;
          const timeout=setTimeout(()=>requestController.abort(),45000);
          let res;
          try{res=await fetch("https://miss2027-test-api.onrender.com/groups/me",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:requestController.signal});}finally{clearTimeout(timeout);}
          if(!current())return;
          if(!res.ok){
            if(res.status===401&&!forceToken)forceToken=true;
            else retryable=res.status===429||res.status>=500||res.status===408;
            throw Error("Reconnexion temporairement indisponible (HTTP "+res.status+").");
          }
          const data=await res.json();
          if(!current())return;
          if(!data||typeof data!=="object"||!("group" in data))throw Error("Réponse de reconnexion incomplète.");
          let manual=false;try{manual=sessionStorage.getItem(playerSessionKey("miss_manual_exit"))===firebaseUser.uid;}catch{}
          setUser(restoredPlayer(firebaseUser.uid,data,manual));
          setRecoveryError("");setAuthReady(true);
        }catch(e){
          if(!current())return;
          if(retryable&&attempt<5){
            const delay=Math.min(30000,3000*2**attempt++)+Math.random()*3000;
            setRecoveryError("Reconnexion en cours… nouvel essai automatique. Ton inscription n’est pas effacée.");
            timer=setTimeout(()=>{timer=null;void recover();},delay);
          }else{
            setRecoveryError((e.message||"Reconnexion indisponible.")+" Tu peux réessayer sans te réinscrire.");
          }
        }
      }
      void recover();
    });
    return()=>{active=false;cancel();stop();};
  },[retry]);
  const { finaleStarted, players, adminSelections, gameId } = useContext(AppContext);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!authReady) return;
    try{if (user) sessionStorage.setItem(playerSessionKey("miss_user"), JSON.stringify(user));
    else sessionStorage.removeItem(playerSessionKey("miss_user"));}catch{}
  }, [user,authReady]);

  useEffect(() => {
    if (!authReady||!user) return;

    if (user.role === "player" && !["/player","/waiting","/demo"].includes(location.pathname) && !new URLSearchParams(location.search).has("invite")) {
      navigate("/player", { replace: true });
      return;
    }
  }, [user,authReady]);

  const shouldShowFinale =
    false; // National multigroup result publication will be connected separately.

  // The interactive demo needs no Firebase identity and cannot mutate the game.
  if (location.pathname === "/demo") return <Demo />;

  if (!authReady) return <main className="tv-page"><p role="status">{recoveryError||"Récupération de ta session…"}</p>{recoveryError&&<button onClick={()=>setRetry(n=>n+1)}>Réessayer</button>}</main>;

  return (
    <>
      {shouldShowFinale && (
        <FinaleOverlay
          players={players}
          adminSelections={adminSelections}
          isAdmin={user?.role === "admin"}
        />
      )}

      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login setUser={setUser} />} />

        <Route
          path="/admin"
          element={<LegacyAdminRedirect />}
        />

        <Route
          path="/player"
          element={
            user?.role === "player" ? (
              <GameSession user={user} setUser={setUser} waiting={false} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/waiting"
          element={
            user?.role==="player" ? <GameSession user={user} setUser={setUser} waiting={true} /> : <Navigate to="/login" replace />
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}

function LegacyAdminRedirect(){
 useEffect(()=>{const url=adminSessionUrl(window.location.href);if(url)window.location.replace(url);},[]);
 return <p role="status">Ouverture de la régie indépendante…</p>;
}
