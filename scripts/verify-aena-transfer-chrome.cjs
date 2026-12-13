/* Isolated integration only: inserts a synthetic row into port 19280. Never point at the live dataset. */
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=process.argv[2], port=+fs.readFileSync(path.join(root,"DevToolsActivePort"),"utf8").split("\n")[0];
const local="http://127.0.0.1:19280", source="https://www.aena.es/es/infovuelos.html";
const next=new Date(Date.now()+86400000);
const formatted=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit"}).format(next);
const [day,month,year]=formatted.split("/");
const iso=[year,month,day].join("-");
const date=formatted, fixture='<input id="Salidasen la red Aena:" value="Valencia">'
  +'<input id="fecha" value="'+date+' - '+date+'"><div id="infovuelos-info">1 vuelos con las características buscadas Desde '+date+' hasta '+date+'</div>'
  +'<div class="listado"><div class="day separador">'+date+'</div><div class="fila"><div class="desktop"><div class="linea micro"><div class="hora"><span>21:08</span></div>'
  +'<div class="vuelo">TST123</div><div class="comp"><img alt="Example Air"></div><div class="origen-destino">Amsterdam (AMS)</div></div></div></div></div>';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const dbg=await (await fetch("http://127.0.0.1:"+port+"/json/version")).json();
 const ws=new WebSocket(dbg.webSocketDebuggerUrl);
 try {
 await new Promise((ok,fail)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",fail,{once:true});});
 let seq=0, pending=new Map(), requested=0;
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq; pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 ws.addEventListener("message",async ev=>{
  const m=JSON.parse(ev.data);
  if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);return;}
  if(m.method==="Fetch.requestPaused"){
    const {request,requestId}=m.params;
    if(request.url!==source){await send("Fetch.failRequest",{requestId,errorReason:"BlockedByClient"},m.sessionId);return;}
    requested++;
    await send("Fetch.fulfillRequest",{requestId,responseCode:200,responseHeaders:[{name:"Content-Type",value:"text/html; charset=utf-8"}],body:Buffer.from(fixture).toString("base64")},m.sessionId);
  }
 });
 async function tab(url){const {targetId}=await send("Target.createTarget",{url}); return {targetId,...await send("Target.attachToTarget",{targetId,flatten:true})};}
 async function evaluate(sessionId,expression,userGesture=false){
  const r=await send("Runtime.evaluate",{expression,userGesture,returnByValue:true},sessionId);
  if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
  return r.result.value;
 }
 async function wait(fn){for(let i=0;i<80;i++){let v=await fn();if(v)return v;await sleep(250);}throw Error("Timed out");}
 const {sessionId:sc}=await tab(local+"/airscan-scan/index.html");
 const label=await wait(()=>evaluate(sc,'document.getElementById("aena-bookmarklet")?.getAttribute("href")'));
 assert(label.startsWith("javascript:"));
 const {targetId:fakeId,sessionId:fake}=await tab("about:blank");
 await send("Fetch.enable",{patterns:[{urlPattern:"*"}]},fake);
 await send("Page.navigate",{url:source},fake);
 await wait(()=>evaluate(fake,'!!document.querySelector(".listado")'));
 await evaluate(fake,'alert=(message)=>{throw Error(message)};const link=document.createElement("a"); link.href='+JSON.stringify(label)+';document.body.append(link);link.click();',true);
 const newTab=await wait(async()=> (await send("Target.getTargets")).targetInfos.find(t=>t.openerId===fakeId && t.url.startsWith(local) && t.url.endsWith("#aena-transfer")));
 const {sessionId:receiver}=await send("Target.attachToTarget",{targetId:newTab.targetId,flatten:true});
 await wait(()=>evaluate(receiver,'document.getElementById("aena-direct-submit")?.hidden===false'));
 const search=local+"/api/v1/routes/search?origin=VLC&destination=AMS&from="+iso+"&to="+iso;
 assert(!(await (await fetch(search)).text()).includes("TST123"));
 await evaluate(receiver,'document.getElementById("aena-direct-submit").click()',true);
 await wait(()=>evaluate(receiver,'document.getElementById("aena-status")?.textContent.includes("Снимок загружен")'));
 assert((await (await fetch(search)).text()).includes("TST123"));
 assert.equal(requested,1);
 console.log("PASS Chromium: bookmarklet URL executed, exact-origin popup handshake, confirmation before real local API/Firestore import.");
 } finally {ws.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
