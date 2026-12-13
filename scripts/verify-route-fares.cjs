"use strict";
const assert=require("node:assert/strict"),{JSDOM}=require("jsdom");
const base=process.argv[2]??"http://127.0.0.1:19481";
if(!/^http:\/\/127\.0\.0\.1:(19480|19481)$/.test(base)) throw Error("Run only against local fare preview");
(async()=>{
  const url=base+"/airscan-fares/index.html?destination=BIO&focus=2026-12-17&flex=3";
  const request=async p=>{const r=await fetch(p);assert(r.ok,r.status+" "+p);return r.text();};
  const html=await request(url);
  const dom=new JSDOM(html,{url,runScripts:"outside-only"}),w=dom.window,d=w.document;
  w.fetch=(i,o)=>fetch(new URL(i,url),o);
  const until=async f=>{for(let i=0;i<80;i++){if(f())return;await new Promise(r=>setTimeout(r,25));}throw Error("UI did not update: "+d.getElementById("fare-status")?.textContent);};
  try {
    await until(()=>d.getElementById("focus-day")!==null);
    w.eval((await Promise.all(["rank-route-day-fares.js","fares.js"].map(f=>request(base+"/airscan-fares/"+f)))).join("\n"));
    await until(()=>d.querySelectorAll(".fare-card").length>=3);
    const all=[...d.querySelectorAll(".fare-card strong")].map(e=>e.textContent);
    assert.deepEqual(all.slice(0,3).map(e=>e.match(/от\s+(\d+)/u)?.[1]),["23","26","40"]);
    assert(all.every(e=>!e.includes("26 дек")));
    assert.equal(d.getElementById("from").value,"2026-12-14");
    assert.equal(d.getElementById("to").value,"2026-12-20");
    assert(d.querySelector(".fare-card p").textContent.includes("Vueling"));
    const dest=d.getElementById("destination");
    dest.value="TFN";dest.dispatchEvent(new w.Event("change"));
    await until(()=>d.getElementById("fare-status").textContent.includes("нет проверенных цен"));
    assert.equal(d.querySelectorAll(".fare-card").length,0);
    console.log("PASS BIO Dec 17 ±3: Dec 14–20, sorted 23/26/40, no Dec 26; unknown TFN price not invented.");
  }finally{w.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
