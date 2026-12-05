function reconcile(previous, current) {
  if (!previous || !current || typeof previous.scope !== "string" || !previous.scope || previous.scope !== current.scope) throw Error("Snapshot scope mismatch");
  const index = (s) => {
    if(!Array.isArray(s.records)||typeof s.complete!=="boolean")throw Error("Invalid snapshot");
    const m=new Map();
    for(const r of s.records){if(typeof r?.id!=="string"||!r.id||m.has(r.id))throw Error("Invalid or duplicate ID");m.set(r.id,r);}
    return m;
  };
  const canon = v => v===undefined?"undefined":v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canon).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canon(v[k])).join(",")+"}";
  const old=index(previous),now=index(current),events=[];
  for(const [id,r] of now){
    const p=old.get(id);
    if(!p){events.push({id,kind:"observed_new"});continue;}
    const fields=["status","model","type","createdAt","folderId","hasResult","payment","params","sha256"];
    const changed=fields.filter(k=>Object.hasOwn(p,k)&&Object.hasOwn(r,k)&&canon(p[k])!==canon(r[k]));
    if(changed.length)events.push({id,kind:"changed",fields:changed});
  }
  for(const id of old.keys())if(!now.has(id))events.push({id,kind:current.complete?"not_observed_complete":"not_observed_partial"});
  return {scope:current.scope,complete:current.complete,events};
}
export { reconcile };
