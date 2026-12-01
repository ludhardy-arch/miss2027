import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("regie groups eight matching tiles and keeps all details expandable",()=>{
 const a=read("../../src/pages/Admin.jsx"),c=read("../../src/components/ConsumptionPanel.jsx"),t=read("../../src/components/TrafficPanel.jsx"),f=read("../../src/components/AdminFeedback.jsx"),css=read("../../src/pages/AdminRegie.css");
 const start=a.indexOf('<section className="regie-kpis regie-service-kpis"'),end=a.indexOf('{/* Sélection tour 1 & 2 */}',start);
 assert.ok(start>=0&&end>start,"KPI grid boundaries");
 const grid=a.slice(start,end);
 const order=['<TrafficPanel','<AdminFeedback visitor','aria-expanded={groupsExpanded}','aria-expanded={votesExpanded}','{groupsExpanded&&<section className="regie-expand regie-kpi-detail"','{votesExpanded&&<section className="regie-expand regie-kpi-detail"','aria-expanded={rankExpanded}','aria-expanded={favoritesExpanded}','{rankExpanded && <section className="regie-expand regie-kpi-detail"','{favoritesExpanded&&<section className="regie-expand regie-kpi-detail"','aria-expanded={chatExpanded}','<ConsumptionPanel','id="regie-room-chat" className="regie-expand regie-kpi-detail"'];
 let last=-1;for(const marker of order){const pos=grid.indexOf(marker);assert.ok(pos>last,"Panel order: "+marker);last=pos;}
 assert.match(grid,/<\/section>\s*<\/section>\s*$/);
 assert.equal((grid.match(/className="regie-kpi"/g)||[]).length,5);
 assert.match(grid,/<TrafficPanel/);assert.match(grid,/<AdminFeedback visitor/);assert.match(grid,/<ConsumptionPanel/);
 assert.equal((a.match(/<section className="regie-kpis(?: |")/g)||[]).length,1);
 assert.ok(a.indexOf('<AdminFeedback request={adminRequest}')>a.indexOf("<ConsumptionPanel"));
 assert.match(grid,/CLASSEMENT DES JOUEURS/);assert.doesNotMatch(grid,/<strong>TOP<\/strong>/);
 assert.match(grid,/CHAT DES SALLES/);
 assert.match(a,/id="regie-room-chat"[^>]*hidden=\{!chatExpanded\}/);
 assert.match(c,/className="regie-kpi" aria-expanded=\{expanded\}/);
 assert.match(c,/id="regie-consumption"[^>]*hidden=\{!expanded\}/);
 assert.match(t,/className="regie-kpi regie-traffic-tile"[\s\S]*?<strong[^>]*>[\s\S]*?<\/strong>\s*<span>FRÉQUENTATION DU SITE/);
 assert.match(f,/className="regie-kpi regie-inbox-tile"[\s\S]*?<strong[^>]*>[\s\S]*?<\/strong>\s*<span>BOÎTE DE MESSAGES/);
 assert.match(t,/id="regie-traffic" className="regie-expand regie-kpi-detail/);
 assert.match(f,/regie-expand regie-kpi-detail regie-inbox-detail/);
 assert.match(css,/\.regie-service-kpis \.regie-kpi\{height:130px;min-height:130px/);
 assert.match(css,/\.regie-service-kpis \.regie-kpi\{height:110px;min-height:110px/);
});
