const fs=require("node:fs");
const state=process.env.AIRSCAN_RUN_DIR;
if(!state) throw Error("Set AIRSCAN_RUN_DIR");
const port=+fs.readFileSync(state+"/DevToolsActivePort","utf8").split("\n")[0];
const aena="https://www.aena.es/es/infovuelos.html";
(async()=>{
 const dbg=await (await fetch("http://127.0.0.1:"+port+"/json/version")).json();
 const ws=new WebSocket(dbg.webSocketDebuggerUrl);
 try {
 await new Promise((ok,fail)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",fail,{once:true});});
 let seq=0, pending=new Map();
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq; pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}});
 let tab=(await call("Target.getTargets")).targetInfos.find(t=>t.type==="page" && t.url.startsWith(aena));
 const fresh=!tab;
 if(!tab) tab=await call("Target.createTarget",{url:"about:blank"});
 const {sessionId:sid}=await call("Target.attachToTarget",{targetId:tab.targetId,flatten:true});
 await call("Emulation.setDeviceMetricsOverride",{width:1440,height:960,deviceScaleFactor:1,mobile:false},sid);
 if(fresh) await call("Page.navigate",{url:aena},sid);
 await call("Runtime.enable",{},sid);
 if (process.argv[2]?.includes("aena-horizon")) {
   ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);const v=m.params?.args?.[0]?.value;
     if(m.method==="Runtime.consoleAPICalled" && typeof v==="string" && v.startsWith("AIRSCAN-HORIZON ")) console.log(v.slice(16));});
 }
 const evaluate=async (expr)=>{const r=await call("Runtime.evaluate",{expression:expr,awaitPromise:true,userGesture:true,returnByValue:true},sid);if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<35;i++){try{if(await evaluate('!!document.querySelector("#fecha")'))break;}catch{}await sleep(300);}
 const stage=process.argv[2]??"inspect";
 if(stage==="reset") {await call("Page.navigate",{url:aena},sid); return;}
 if(stage==="click") {
   const selector=process.argv[3];
   const rect=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.disabled) throw Error("No active control");e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
   for (const type of ["mousePressed","mouseReleased"]) await call("Input.dispatchMouseEvent",{type,...rect,button:"left",clickCount:1},sid);
   await sleep(600);
   return;
 }
 if(stage==="type") {
   const selector=process.argv[3], word=process.argv[4];
   const rect=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.disabled) throw Error("No active input");e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
   for (const type of ["mousePressed","mouseReleased"]) await call("Input.dispatchMouseEvent",{type,...rect,button:"left",clickCount:1},sid);
   await evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`);
   await call("Input.insertText",{text:word},sid);
   await sleep(600);
   console.log(await evaluate(`JSON.stringify([...document.querySelectorAll(".aeropuertoAena li,.aeropuertoOtro li")].map(e=>[e.textContent,e.getBoundingClientRect().width]))`));
   return;
 }
 if(stage==="inspect") {
   console.log(await evaluate(`JSON.stringify({url:location.href,challenge:[...document.querySelectorAll('iframe')].some(x=>x.src.includes('/recaptcha/') && x.getBoundingClientRect().width>100 && x.getBoundingClientRect().height>100),forms:[...document.querySelectorAll('form')].filter(f=>f.querySelector('#fecha')).map(f=>[...f.querySelectorAll('input,button,select,[role=combobox]')].filter(x=>x.getBoundingClientRect().width>0).map(e=>[e.id,e.name,e.type,e.placeholder,e.value,e.textContent?.trim().slice(0,40)])),info:document.querySelector('#infovuelos-info')?.innerText,total:document.querySelectorAll('.listado .fila').length,bio:[...document.querySelectorAll('.listado .fila .origen-destino')].filter(e=>e.textContent.includes('(BIO)')).length})`));
 } else {
   const result=await evaluate(fs.readFileSync(stage,"utf8"));
   if(typeof result==="object" && result?.html) {
      fs.writeFileSync(state+"/bio-genuine-live.html",result.html,{mode:0o600});
      delete result.html;
   }
   if(typeof result==="object" && result?.days) {
      fs.writeFileSync(state+"/day-inputs.json",JSON.stringify(result),{mode:0o600});
      delete result.days;
   }
   console.log(JSON.stringify(result));
 }
 } finally {ws.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
