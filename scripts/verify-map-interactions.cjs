"use strict";
const assert=require("node:assert/strict"),{JSDOM}=require("jsdom");
const base=process.argv[2]??"http://127.0.0.1:19481";
if(!/^http:\/\/127\.0\.0\.1:(19480|19481)$/.test(base))throw Error("Local preview only");
(async()=>{
  const url=base+"/airscan-map/index.html?day=2026-12-17";
  const get=async p=>{const r=await fetch(p);assert(r.ok,r.status+" "+p);return r.text();};
  const html=await get(url), dom=new JSDOM(html,{url,runScripts:"outside-only"}),w=dom.window,d=w.document;
  let delay=false,release;
  w.fetch=async (i,o)=>{
    const target=new URL(i,url);
    const response=await fetch(target,o);
    if(delay && target.pathname==="/api/v1/fares/indicative")await new Promise(r=>{release=r;});
    return response;
  };
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const until=async f=>{for(let i=0;i<100;i++){if(f())return;await wait(30);}throw Error("Panel did not update: "+d.getElementById("map-detail")?.textContent.slice(0,200));};
  const trigger=(selector,type="click")=>d.querySelector(selector).dispatchEvent(new w.MouseEvent(type,{bubbles:true}));
  try {
    w.eval((await Promise.all(["map-details.js","map.js"].map(p=>get(base+"/airscan-map/"+p)))).join("\n"));
    await until(()=>d.querySelector('[data-route-hit="BIO"]'));
    trigger('[data-route-hit="BIO"]');
    await until(()=>d.querySelector("#map-detail-body").textContent.includes("VLG1715") && /40\s*€/.test(d.querySelector("#map-detail-body").textContent));
    assert.equal(d.querySelector("#map-detail").hidden,false);
    assert.match(d.querySelector("#map-detail-title").textContent,/VLC.*BIO/);
    delay=true;trigger('[data-route-hit="BIO"]');await until(()=>release);
    trigger('[data-endpoint="BIO"]');
    await until(()=>d.querySelectorAll("#map-detail-body li").length===56);
    assert.match(d.querySelector("#map-detail-title").textContent,/Куда летают.*BIO/);
    release();await wait(100);
    assert.equal(d.querySelectorAll("#map-detail-body li").length,56);
    assert.doesNotMatch(d.querySelector("#map-detail-body").textContent,/VLG1715|Цены «от»/);
    assert(d.querySelector('#map-detail-body a[href*="origin=VLC"]'));
    assert(d.querySelector('#map-detail-body a[href*="origin=MXP"]'));
    console.log("PASS route shows dated flights and indicative fare; endpoint shows 56 onward routes; slow stale fare does not overwrite airport.");
  }finally{w.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
