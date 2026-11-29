import {membershipIds,membershipView,normalizePseudo,pseudoAvailable,isExcluded} from "./registration.mjs";
import {locked} from "./management.mjs";
const fail=code=>({code});
export function renamePseudo(root,{uid,pseudo,expectedPseudo}){
 const event=root?.events?.miss2027||{},reg=event.registration;
 if(isExcluded(reg,uid))return fail("player_removed");
 const current=membershipView(reg,uid);
 if(!current)return fail("not_registered");
 if(typeof pseudo!=="string"||pseudo.length>24||!normalizePseudo(pseudo)||/[\x00-\x1f\x7f]/.test(pseudo))return fail("invalid_fields");
 const name=pseudo.trim(),key=normalizePseudo(name);
 if(current.pseudo===name)return {state:root,result:{accepted:true,pseudo:name}};
 if(locked(root)||event.results)return fail("pseudo_locked");
 if(typeof expectedPseudo!=="string"||current.pseudo!==expectedPseudo)return fail("pseudo_changed");
 if(["admin","*admin*","administrateur","regie"].includes(key))return fail("pseudo_reserved");
 if(!pseudoAvailable(reg,name,uid))return fail("pseudo_taken");
 const ids=membershipIds(reg,uid),groups={...reg.groups};
 for(const [id,g] of Object.entries(groups)){
  const member=ids.includes(id),removed=Object.hasOwn(g.removedMembers||{},uid);
  if(!member&&!removed)continue;
  groups[id]={...g,...(member?{members:{...g.members,[uid]:{...g.members[uid],pseudo:name}}}:{}),...(removed?{removedMembers:{...g.removedMembers,[uid]:{...g.removedMembers[uid],pseudo:name}}}:{})};
 }
 return {state:{...root,events:{...root.events,miss2027:{...event,registration:{...reg,groups}}}},result:{accepted:true,pseudo:name}};
}
