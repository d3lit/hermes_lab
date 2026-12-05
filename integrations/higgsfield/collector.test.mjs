import { collectHistory } from './collector.mjs';
async function runTests(collectHistory){
 const assert=(v,m)=>{if(!v)throw new Error(m);};
 const job=(id,status="completed")=>({id,model:"seedance_2_5",status,createdAt:1796311372.845077,params:{prompt:"private",duration:10},results:{rawUrl:"https://example.invalid/media"}});
 let i=0;
 const result=await collectHistory(async(name,args)=>{assert(name==="show_generations","wrong tool");assert(args.only_completed===false,"missing states");if(i++===0)return {items:[job("a"),job("b","waiting")],next_cursor:10};assert(args.cursor===10,"cursor mismatch");return {items:[job("a"),job("c","failed")],next_cursor:null};});
 assert(result.complete&&result.records.length===3&&result.duplicates===1,"pagination/dedup");
 assert(!("prompt" in result.records[0].params)&&!("result" in result.records[0]),"privacy defaults");
 assert(result.records[1].status==="waiting"&&result.records[2].status==="failed","status preservation");
 const limited=await collectHistory(async()=>({items:[job("a")],next_cursor:10}),{maxPages:1});
 assert(!limited.complete&&limited.nextCursor===10,"incomplete snapshot");
 const privateRecord=await collectHistory(async()=>({items:[job("a")],next_cursor:null}),{includeUrls:true,includeParams:true});
 assert(privateRecord.records[0].params.prompt==="private"&&privateRecord.records[0].result.rawUrl,"opt in");
 const reject=async(fn)=>{let ok=false;try{await fn()}catch{ok=true}assert(ok,"expected rejection")};
 await reject(()=>collectHistory(async()=>({items:[],next_cursor:10})));
 await reject(()=>collectHistory(async()=>({error:"failure"})));
 await reject(()=>collectHistory(async()=>({items:[]})));
 await reject(()=>collectHistory(async()=>({items:[{}],next_cursor:null})));
 return 9;
}
console.log(`${await runTests(collectHistory)} test groups passed`);
