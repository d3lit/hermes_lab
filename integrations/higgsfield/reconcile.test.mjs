import { reconcile } from './reconcile.mjs';
function test(reconcile){
const a=(x,m)=>{if(!x)throw Error(m)};
const s=(records,complete=true,scope="global")=>({scope,complete,records});
const old=s([{id:"a",status:"waiting",params:{a:1,b:2}},{id:"b",status:"completed"}]);
let r=reconcile(old,s([{id:"a",status:"completed",params:{b:2,a:1}},{id:"c",status:"completed"}],false));
a(r.events.length===3,"event count");
a(r.events[0].fields.join()==="status","canonical field diff");
a(r.events[1].kind==="observed_new","new");
a(r.events[2].kind==="not_observed_partial","partial absence");
a(reconcile(old,s([])).events.every(x=>x.kind==="not_observed_complete"),"complete absence not deletion");
a(reconcile(s([{id:"a",sha256:"x"}]),s([{id:"a",sha256:"y"}])).events[0].fields[0]==="sha256","checksum change");
a(reconcile(s([{id:"a",sha256:"x"}]),s([{id:"a"}])).events.length===0,"missing hash not change");
for(const next of [s([],true,"other"),s([{id:"a"},{id:"a"}]),{scope:"global",records:[]}]){let ok=false;try{reconcile(old,next)}catch{ok=true}a(ok,"invalid snapshot rejected")}
return 10;
}
console.log(`${test(reconcile)} checks passed`);
