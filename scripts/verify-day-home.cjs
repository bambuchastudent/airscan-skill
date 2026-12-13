"use strict";
const {JSDOM}=require("jsdom");
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const dir=path.join(__dirname,"../src/main/resources/META-INF/resources/airscan-day");
const base=process.argv[2]||"http://127.0.0.1:19481";
if(!/^http:\/\/127\.0\.0\.1:(19480|19481)$/.test(base))throw Error("Local preview only");
(async()=>{
  const url=base+"/airscan-day/index.html?day=2026-12-17";
  const dom=new JSDOM(fs.readFileSync(path.join(dir,"index.html"),"utf8"),{url,runScripts:"outside-only"});
  const w=dom.window,d=w.document;
  w.fetch=(i)=>fetch(new URL(i,url));
  const until=async f=>{for(let i=0;i<120;i++){if(f())return;await new Promise(r=>setTimeout(r,25));}throw Error(d.getElementById("report").textContent);};
  try{
    for(const f of ["search.js","day.js"])w.eval(fs.readFileSync(path.join(dir,f),"utf8"));
    assert.equal(w.AirScanDay.madridDay(new Date("2026-12-16T23:15:00Z")),"2026-12-17");
    const box=d.getElementById("direction-filter");
    const set=q=>{box.value=q;box.dispatchEvent(new w.Event("input"));};
    await until(()=>d.querySelectorAll("details").length>20);
    set("Бильбао");assert.equal(d.querySelectorAll("details").length,1); d.querySelector("summary").click();
    assert(d.querySelector("details").open);assert.match(d.querySelector("details").textContent,/12:35.*VLG1715/s);
    const fare=new URL(d.querySelector(".fare-link").href);
    assert.deepEqual([...fare.searchParams],[["destination","BIO"],["focus","2026-12-17"],["flex","3"]]);
    set("BIO");assert.equal(d.querySelectorAll("details").length,1);
    set("нет такого города");assert.match(d.getElementById("directions").textContent,/Не нашёл/);
    set("Ибица"); d.getElementById("prev-day").click(); await until(()=>d.querySelectorAll("details").length===1);
    assert.match(d.querySelector("details").textContent,/07:00.*VLG5832/s);
    const input=d.getElementById("day");input.value="2026-12-27";input.dispatchEvent(new w.Event("change"));
    await until(()=>d.getElementById("report").textContent.includes("ещё не загружено"));
    console.log("PASS homepage: live date change; Cyrillic and IATA; route detail; price focus; unknown coverage");
  }finally{w.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
