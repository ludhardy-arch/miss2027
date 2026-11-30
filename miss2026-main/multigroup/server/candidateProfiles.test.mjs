import test from "node:test";
import assert from "node:assert/strict";
import {CANDIDATES} from "../../src/data/candidates.js";
import {CANDIDATE_PROFILES} from "../../src/data/candidateProfiles.mjs";
import {existsSync,readFileSync} from "node:fs";
test("All 31 candidates have a unique local profile and a local portrait",()=>{
 assert.equal(CANDIDATES.length,31);
 assert.equal(Object.keys(CANDIDATE_PROFILES).length,31);
 assert.equal(new Set(Object.values(CANDIDATE_PROFILES).map(p=>p.name)).size,31);
 for(const c of CANDIDATES){
  const p=CANDIDATE_PROFILES[c.id];
  assert.ok(p?.name&&p.age&&p.height&&p.city&&p.career,c.label);
  assert.ok(existsSync(new URL("../../public"+c.image.split("?")[0],import.meta.url)),c.label);
 }
 assert.equal(CANDIDATE_PROFILES[30].name,"Leia Diard");
 assert.equal(CANDIDATE_PROFILES[31].name,"Naïla Parotte");
});
test("Profile integration uses independent controls on both vote grids",()=>{
 const player=readFileSync(new URL("../../src/pages/Player.jsx",import.meta.url),"utf8");
 const modal=readFileSync(new URL("../../src/components/CandidateProfile.jsx",import.meta.url),"utf8");
 assert.equal((player.match(/<CandidateInfoButton candidate=\{miss\}/g)||[]).length,2);
 assert.match(modal,/event\.stopPropagation\(\);onOpen\(candidate\)/);
 assert.match(modal,/dialog\.showModal\(\)/);
 assert.doesNotMatch(modal,/firebase|updatePlayerVote|navigate\(/);
});
