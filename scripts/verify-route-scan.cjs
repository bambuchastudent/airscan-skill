const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const {JSDOM}=require("jsdom");
const folder=path.resolve(__dirname,"../src/main/resources/META-INF/resources/airscan-scan");
const dom=new JSDOM(fs.readFileSync(path.join(folder,"index.html"),"utf8"),
  {runScripts:"outside-only",url:"http://localhost:8080/airscan-scan/index.html"});
const w=dom.window, el=id=>w.document.getElementById(id);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const flight={date:"2026-01-02",carrier:"Example Air",departureTime:"12:10",flightNumber:"ABC120",source:{stale:false}};
let searched;
w.fetch=async target=>{
  if(target.startsWith("/api/v1/routes/search?")) {
    searched=new URL(target,"http://localhost").searchParams;
    return {ok:true,json:async()=>({destinations:[{destination:"BIO",confirmedDays:[flight]}]})};
  }
  if(target.startsWith("/api/v1/routes?")) return {ok:true,json:async()=>({destinations:[{destination:"BIO"}]})};
  return {ok:true,json:async()=>({BIO:[0,0,"Bilbao"]})};
};
(async()=>{
  try {
    w.eval(fs.readFileSync(path.join(folder,"scan.js"),"utf8"));
    await flush();
    el("city").value="bilbao";
    el("from").value="2026-01-01";
    el("to").value="2026-01-03";
    el("query").dispatchEvent(new w.Event("submit",{cancelable:true}));
    await flush();
    assert.equal(searched.get("destination"),"BIO");
    assert.equal(searched.get("from"),"2026-01-01");
    assert.equal(searched.get("to"),"2026-01-03");
    assert.equal(el("results").querySelectorAll("article").length,3);
    const group=el("results").querySelector('[data-date="2026-01-02"]').parentElement;
    assert.match(group.textContent,/12:10ABC120 · Example Air/);
    assert.equal(el("results").querySelectorAll(".muted").length,2);
    console.log("PASS scanner: typed Bilbao resolves to BIO, inclusive date groups, times/carriers, unknown days.");
  } finally {w.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

const importDom=new JSDOM(fs.readFileSync(path.join(folder,"index.html"),"utf8"),
  {runScripts:"outside-only",url:"http://localhost:8080/airscan-scan/index.html?city=Bilbao&from=2026-01-01&to=2026-01-03"});
const lw=importDom.window, le=id=>lw.document.getElementById(id);
let posts=0, external=0;
lw.fetch=async (target,options)=>{
  if(target.startsWith("http")) external++;
  if(target==="/api/v1/routes/aena-snapshot") {
    if(options?.method==="POST") {
      posts++;
      assert.equal(options.body,'{"example":"file content"}');
      return {ok:true,json:async()=>({state:"IMPORTED",from:"2026-01-01",to:"2026-01-03",
        observations:1,renderedRows:1,reportedRows:2})};
    }
    return {ok:true,json:async()=>({enabled:true,maxBytes:90000})};
  }
  if(target.startsWith("/api/v1/routes/search?")) return {
    ok:true,json:async()=>({destinations:[{destination:"BIO",confirmedDays:[flight]}]})
  };
  if(target.startsWith("/api/v1/routes?")) return {ok:true,json:async()=>({destinations:[{destination:"BIO"}]})};
  return {ok:true,json:async()=>({BIO:[0,0,"Bilbao"]})};
};
(async()=>{
  try {
    lw.eval(fs.readFileSync(path.join(folder,"scan.js"),"utf8"));
    await flush();
    assert.equal(posts,0,"deep-link must not import automatically");
    assert.equal(le("aena-panel").hidden,false);
    Object.defineProperty(le("aena-file"),"files",{value:[
      {size:27,text:async()=>'{"example":"file content"}'}]});
    le("aena-upload").dispatchEvent(new lw.Event("submit",{cancelable:true}));
    await flush();
    assert.equal(posts,1);
    assert.equal(external,0);
    assert.match(le("aena-status").textContent,/1 из 2.*Незагруженные строки не проверены/);
    assert.match(le("results").textContent,/Example Air/);
    console.log("PASS Aena UI: no external request; explicit file upload, partial coverage and search refresh.");
  } finally {lw.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
