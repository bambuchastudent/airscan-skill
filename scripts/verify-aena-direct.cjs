const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const {JSDOM}=require("jsdom");
const folder=path.resolve(__dirname,"../src/main/resources/META-INF/resources/airscan-scan");
const aena="https://www.aena.es", localhost="http://127.0.0.1:19280";
const data={sourceUrl:aena+"/es/infovuelos.html",origin:"VLC",direction:"DEPARTURES",coverage:"POSITIVE_ONLY",dates:[{destination:"BIO"}]};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  const dom=new JSDOM(fs.readFileSync(path.join(folder,"index.html"),"utf8"),
    {runScripts:"outside-only",url:localhost+"/airscan-scan/index.html#aena-transfer"});
  const w=dom.window, el=id=>w.document.getElementById(id);
  const popup={};
  let ready,sent;
  const opener={postMessage:(msg,origin)=>{ready={msg,origin};}};
  Object.defineProperty(w,"opener",{value:opener});
  let posts=0, external=0;
  w.fetch=async (target,options)=>{
    if(target.startsWith("http")) external++;
    if(target.startsWith("./")) return {ok:false};
    if(target==="/api/v1/routes/aena-snapshot"){
      if(options?.method==="POST"){
        posts++;
        assert.deepEqual(JSON.parse(options.body),data);
        return {ok:true,json:async()=>({state:"IMPORTED",from:"2026-01-01",to:"2026-01-01",observations:1,renderedRows:1,reportedRows:1})};
      }
      return {ok:true,json:async()=>({enabled:true,maxBytes:90000})};
    }
    return {ok:true,json:async()=>({destinations:[]})};
  };
  try {
    for(const f of ["receive-aena-snapshot.js","scan.js"]) w.eval(fs.readFileSync(path.join(folder,f),"utf8"));
    await flush();
    assert.equal(ready.msg.type,"aena-scanner-ready");
    assert.equal(ready.origin,aena);
    let listener, opened, removed=0;
    const sender={location:{origin:aena},alert:msg=>assert.fail(msg),URL,
      setTimeout:()=>1,clearTimeout:()=>{},
      window:{open:(url)=>{opened=String(url);return popup;},addEventListener:(type,fn)=>{listener=fn;},
        removeEventListener:(type,fn)=>{assert.equal(fn,listener);removed++;}}};
    popup.postMessage=(msg,origin)=>{sent={msg,origin};};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,"send-aena-snapshot.js"),"utf8"),sender);
    sender.sendSnapshot(data,localhost);
    assert.equal(opened,localhost+"/airscan-scan/index.html#aena-transfer");
    listener({origin:"https://other.invalid",source:popup,data:ready.msg});
    listener({origin:localhost,source:{},data:ready.msg});
    assert.equal(sent,undefined);
    listener({origin:localhost,source:popup,data:ready.msg});
    assert.equal(sent.origin,localhost);
    assert.equal(removed,1);
    const deliver=(origin,source,msg)=>w.dispatchEvent(new w.MessageEvent("message",{origin,source,data:msg}));
    deliver("https://other.invalid",opener,sent.msg);
    deliver(aena,{},sent.msg);
    assert.equal(el("aena-direct-submit").hidden,true);
    deliver(aena,opener,sent.msg);
    assert.equal(el("aena-direct-submit").hidden,false);
    assert.equal(posts,0);
    el("aena-direct-submit").click();
    await flush();
    assert.equal(posts,1);
    assert.equal(external,0);
    assert.match(el("aena-status").textContent,/Снимок загружен/);
    deliver(aena,opener,sent.msg);
    assert.equal(el("aena-direct-submit").hidden,true);
    console.log("PASS direct Aena: opener/origin checks both sides, confirms before POST, no external requests.");
  } finally {w.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
