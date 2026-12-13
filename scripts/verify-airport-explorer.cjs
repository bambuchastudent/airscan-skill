"use strict";
const assert=require("node:assert/strict"),{JSDOM}=require("jsdom");
const base=process.argv[2]??"http://127.0.0.1:19481";
if(!/^http:\/\/127\.0\.0\.1:(19480|19481)$/.test(base))throw Error("Local preview only");
(async()=>{
  const url=base+"/airscan-airports/index.html?origin=VLC";
  const get=async p=>{const r=await fetch(p);assert(r.ok,r.status+" "+p);return r.text();};
  const dom=new JSDOM(await get(url),{url,runScripts:"outside-only"}),w=dom.window,d=w.document;
  w.fetch=(i,o)=>fetch(new URL(i,url),o);
  const until=async f=>{for(let i=0;i<80;i++){if(f())return;await new Promise(r=>setTimeout(r,25));}throw Error("UI did not update: "+d.getElementById("airport-report").textContent);};
  try {
    w.eval(await get(base+"/airscan-airports/airports.js"));
    await until(()=>d.querySelector("#airport-list a[href='?origin=BIO']"));
    assert.equal(d.getElementById("airport").value,"VLC");
    d.querySelector("#airport-list a[href='?origin=BIO']").click();
    await until(()=>d.querySelectorAll("#airport-list a").length===56);
    assert.equal(d.getElementById("airport").value,"BIO");
    assert.equal(w.location.search,"?origin=BIO");
    assert.match(d.getElementById("catalog-source").textContent,/Aena/);
    const input=d.getElementById("airport");input.value="CPH";
    d.getElementById("airport-form").dispatchEvent(new w.Event("submit",{cancelable:true}));
    await until(()=>d.getElementById("airport-report").textContent.includes("каталог ещё не загружен"));
    assert.equal(d.querySelectorAll("#airport-list a").length,0);
    console.log("PASS VLC → BIO: 56 independent destinations; missing origin clearly marked.");
  }finally{w.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
