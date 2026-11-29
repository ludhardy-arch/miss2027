import React from "react";
import BackNav from "./BackNav";
import {allShowsViewed} from "./finalResultsNavigation.mjs";
export default function GroupShowMenu({groups,seen,onSelect,onNational,onLeave,onHome}){
 return <main className="group-show-menu">
  <style>{`
   .group-show-menu{box-sizing:border-box;max-width:600px;margin:20px auto;padding:24px 16px 35px;text-align:center;border:2px solid #d8b474;border-radius:24px;color:#fff3dc;background:radial-gradient(ellipse at 50% 8%,#34538d 0,transparent 48%),linear-gradient(155deg,#101b42,#070b20);box-shadow:0 0 25px #d8b47426;position:relative;overflow:hidden}
   .group-show-menu .group-show-heading{font-family:Georgia,serif;color:#ffe5a6;font-size:clamp(29px,8vw,45px);line-height:1.15;margin:14px 0 18px;text-shadow:0 0 24px #ffd78366}
   .group-show-menu .group-show-card{margin:16px auto;padding:18px 12px;border:1px solid #bd9958;border-radius:16px;background:linear-gradient(145deg,#182a55,#101c3a);box-shadow:inset 0 0 20px #b78b3722}
   .group-show-menu .group-show-card h2{color:#ffe5a6;font:700 clamp(20px,5vw,26px) Georgia,serif;overflow-wrap:anywhere;margin:4px 0 16px}
   .group-show-menu button.group-show-gold{width:100%;box-sizing:border-box;padding:14px 8px;min-height:52px;background:linear-gradient(160deg,#fff2bf,#e2b45b 48%,#be8737 50%,#f5d491)!important;color:#37230d!important;border:1px solid #fff1bd!important;border-radius:12px;font-size:15px;font-weight:900;box-shadow:0 0 15px #e6b64d55!important}
   .group-show-menu button.group-show-seen{background:linear-gradient(110deg,#6b20b1,#9035cd)!important;color:#fff!important;border-color:#d6a4ff!important;box-shadow:0 0 12px #ac5ef755!important}
   .group-show-menu button.group-ranking{background:linear-gradient(110deg,#145839,#18734e)!important;color:#fff!important;border-color:#66e1a5!important;box-shadow:none!important;margin-top:10px}
   .group-show-menu button.group-national{margin-top:10px}
   .group-show-menu{width:calc(100% - 24px)}
  `}</style>
  <BackNav label="Retour à mes groupes" onBack={onLeave} embedded/>
  <img src="/images/couronne-prestige.svg" alt="" style={{width:148,height:100,objectFit:"contain",filter:"drop-shadow(0 0 15px #ffd78366)"}}/>
  <div style={{fontSize:12,letterSpacing:".22em",color:"#f2d59c"}}>MISS FRANCE 2027</div>
  <h1 className="group-show-heading">MES RÉSULTATS</h1>
  <div aria-hidden="true" style={{height:1,background:"linear-gradient(90deg,transparent,#e5c17d,transparent)",margin:"0 14px 18px"}}/>
  <p style={{fontFamily:"Georgia,serif",fontStyle:"italic",color:"#f7e4c2"}}>{groups.some(g=>seen[g.id])?"Retrouve tes résultats ou revis le show final.":"Le moment que tu attendais est arrivé…"}</p>
  {groups.map(g=><section key={g.id} className="group-show-card"><h2>✦ {g.type==="public"?g.name:"Groupe "+g.name} ✦</h2><button type="button" className={"group-show-gold"+(seen[g.id]?" group-show-seen":"")} onClick={()=>onSelect(g.id,"show")}>{seen[g.id]?"▶ Revoir le show final":"▶ DÉCOUVRE TON RÉSULTAT"}</button>{seen[g.id]&&<button type="button" className="group-show-gold group-ranking" onClick={()=>onSelect(g.id,"ranking")}>🏆 Voir le classement</button>}</section>)}
  {groups.some(g=>seen[g.id])&&<button type="button" className="group-show-gold group-national" onClick={onNational}>🇫🇷 Voir le classement national</button>}
  {allShowsViewed(groups,seen)&&<div style={{display:"flex",justifyContent:"center",marginTop:24}}><BackNav label="Retour à l’accueil" onBack={onHome} embedded/></div>}
 </main>;
}
