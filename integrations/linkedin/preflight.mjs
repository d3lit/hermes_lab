// Read-only OAuth smoke test; no token or identity output.
async function linkedinCheck(token, fetcher) {
 if (!token) throw new Error("Set LINKEDIN_ACCESS_TOKEN locally");
 const r=await fetcher("https://api.linkedin.com/v2/userinfo",{headers:{Authorization:"Bearer "+token,Accept:"application/json"},redirect:"error"});
 if(!r.ok) return {ok:false,http:r.status};
 const d=await r.json();
 return {ok:typeof d.sub==="string"&&d.sub.length>0,http:r.status};
}
try {const r=await linkedinCheck(process.env.LINKEDIN_ACCESS_TOKEN,(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(20000)}));console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}
