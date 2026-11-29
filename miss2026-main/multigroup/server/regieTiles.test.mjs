import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("regie groups six matching tiles and keeps chat and consumption expandable",()=>{
 const a=read("../../src/pages/Admin.jsx"),c=read("../../src/components/ConsumptionPanel.jsx");
 const grid=a.split('<section className="regie-kpis"')[1].split("</section>")[0];
 assert.equal((grid.match(/className="regie-kpi"/g)||[]).length,5);
 assert.match(grid,/CLASSEMENT DES JOUEURS/);assert.doesNotMatch(grid,/<strong>TOP<\/strong>/);
 assert.match(grid,/CHAT DES SALLES/);assert.match(grid,/<ConsumptionPanel/);
 assert.match(a,/id="regie-room-chat"[^>]*hidden=\{!chatExpanded\}/);
 assert.match(c,/className="regie-kpi" aria-expanded=\{expanded\}/);
 assert.match(c,/id="regie-consumption"[^>]*hidden=\{!expanded\}/);
});
