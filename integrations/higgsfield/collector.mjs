// Read-only integration. callTool must use an authorized MCP transport and return the decoded result.
function normalizeGeneration(item, options = {}) {
  if (!item || typeof item.id !== "string" || !item.id) throw new Error("Missing generation ID");
  if (typeof item.status !== "string" || typeof item.model !== "string") throw new Error("Missing status/model");
  const out = { id:item.id, model:item.model, type:item.type ?? null, status:item.status,
    createdAt:typeof item.createdAt==="number"?item.createdAt:null,
    folderId:item.folder_id??null, hasResult:typeof item.results?.rawUrl==="string" && !!item.results.rawUrl,
    payment:item.payment ? {source:item.payment.source??null, credits:item.payment.credits??null}:null,
    params:{duration:item.params?.duration??null,aspect_ratio:item.params?.aspect_ratio??null,resolution:item.params?.resolution??null} };
  if(options.includeParams) out.params=item.params??{};
  if(options.includeUrls) out.result={rawUrl:item.results?.rawUrl??null,minUrl:item.results?.minUrl??null,thumbnailUrl:item.results?.thumbnailUrl??null};
  return out;
}
async function collectHistory(callTool, options = {}) {
  const {pageSize=50,maxPages=100,includeParams=false,includeUrls=false}=options;
  if(!Number.isInteger(pageSize)||pageSize<1||pageSize>100||!Number.isInteger(maxPages)||maxPages<1)throw new Error("Invalid limits");
  const records=new Map(),cursors=new Set();let cursor=null,pages=0,duplicates=0,complete=false;
  for(;pages<maxPages;) {
    const args={only_completed:false,size:pageSize};
    if(cursor!==null)args.cursor=cursor;
    const page=await callTool("show_generations",args);
    if(page?.error||!Array.isArray(page?.items))throw new Error("History request failed");
    pages++;
    for(const item of page.items){const n=normalizeGeneration(item,{includeParams,includeUrls});if(records.has(n.id)){duplicates++;continue;}records.set(n.id,n);}
    if(page.next_cursor===null){complete=true;break;}
    if(typeof page.next_cursor!=="number"||!Number.isFinite(page.next_cursor))throw new Error("Invalid or missing cursor");
    if(cursors.has(page.next_cursor))throw new Error("Repeated history cursor");
    cursors.add(page.next_cursor);cursor=page.next_cursor;
  }
  return {complete,pages,duplicates,nextCursor:complete?null:cursor,records:[...records.values()]};
}
export { normalizeGeneration, collectHistory };
