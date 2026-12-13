"use strict";
const fs=require("node:fs"),path=require("node:path"),{performance}=require("node:perf_hooks"),{JSDOM}=require("jsdom");
const collect=require("./export-aena-infovuelos.js");
const source="https://www.aena.es/es/infovuelos.html", base="http://127.0.0.1:8080";
const state=process.env.AIRSCAN_RUN_DIR;
if(!state) throw Error("Set AIRSCAN_RUN_DIR");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const now=()=>performance.now();
const log=(event,data={})=>console.log(JSON.stringify({ts:new Date().toISOString(),stage:"parse_import",event,...data}));
const dbKey=(d,r)=>JSON.stringify([d,r.date,r.carrier,r.flightNumber,r.departureTime]);
const validDay=/^\d{4}-\d{2}-\d{2}$/;
const elapsed=t=>Math.round((now()-t)*10)/10;
async function request(endpoint,options) {
 const response=await fetch((options?.method==="POST"?base:"http://127.0.0.1:19480")+endpoint,{redirect:"error",signal:AbortSignal.timeout(25000),...options});
 if(!response.ok) throw Error("AirScan HTTP "+response.status+" "+endpoint.split("?")[0]);
 return response.json();
}
function parse(day,rows,capturedAt){
 const dd=day.split("-").reverse().join("/");
 const html='<input id="Salidasen la red Aena:" value="Valencia"><input id="fecha" value="'+dd+' - '+dd+'"><div id="infovuelos-info">'+rows.length+' vuelos con las características buscadas Desde '+dd+' hasta '+dd+'</div><div class="listado"><div class="day separador">'+dd+'</div>'+rows.map(r=>
  '<div class="fila"><div class="linea mobile micro"><div class="origen-destino">'+esc(r.destination)+'</div><div class="comp"><img alt="'+esc(r.carrier)+'"></div><div class="vuelo">'+esc(r.flight)+'</div><div class="hsalida"><span>'+esc(r.time)+'</span></div><div class="estadovuelo">'+esc(r.status)+'</div></div></div>').join("")+'</div>';
 const dom=new JSDOM(html);
 try{return collect(dom.window.document,source,new Date(capturedAt));}finally{dom.window.close();}
}
(async()=>{
 const started=now(),input=JSON.parse(fs.readFileSync(path.join(state,"day-inputs.json"),"utf8"));
 if(input.stop || input.loaded!==input.expected) throw Error("Aena coverage incomplete; no import attempted");
 const days=Object.entries(input.days).sort();
 if(days.length<1||days.length>15) throw Error("Unexpected Aena date coverage");
 log("start",{source,days:days.length,browserMs:input.browserMs,sourceLoaded:input.loaded,sourceAdvertised:input.expected,sourceError:input.stop});
 const result=[];
 for(const [date,rows] of days){
   const rec={date,sourceRows:rows.length};
   result.push(rec);
   try {
    if(!validDay.test(date)||!Array.isArray(rows)||rows.length>500) throw Error("Unexpected date or day size");
    const startParse=now(),snapshot=parse(date,rows,input.capturedAt);rec.parseMs=elapsed(startParse);
    rec.normalized=snapshot.dates.length;rec.skipped=snapshot.skippedRows;rec.duplicates=snapshot.collapsedRows;
    rec.destinations=new Set(snapshot.dates.map(r=>r.destination)).size;
    const body=JSON.stringify(snapshot);
    if(Buffer.byteLength(body)>90000 || snapshot.dates.some(r=>r.date!==date)) throw Error("Invalid snapshot scope or size");
    fs.writeFileSync(path.join(state,"snapshots",date+".json"),body,{mode:0o600});
    const startImport=now();const ack=await request("/api/v1/routes/aena-snapshot",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body});rec.importMs=elapsed(startImport);rec.receipt=ack.state;rec.ackRows=ack.observations;
    const qs=new URLSearchParams({origin:"VLC",from:date,to:date});
    const startRead=now(),db=await request("/api/v1/routes/search?"+qs);rec.searchMs=elapsed(startRead);
    const keys=new Set(db.destinations.flatMap(d=>d.confirmedDays.map(r=>dbKey(d.destination,r))));
    rec.missing=snapshot.dates.filter(r=>!keys.has(dbKey(r.destination,r))).map(r=>[r.destination,r.flightNumber,r.departureTime]);
    rec.matched=rec.normalized-rec.missing.length;rec.dbRows=keys.size;
    log("day",rec);
    if(rec.missing.length) console.error(JSON.stringify({event:"database_mismatch",date,missing:rec.missing}));
   }catch(error){rec.error=error.message;console.error(JSON.stringify({event:"day_error",date,error:error.message}));log("day",rec);}
 }
 const summary={rows:result,sourceError:input.stop??null,sourceLoaded:input.loaded,sourceAdvertised:input.expected,browserMs:input.browserMs,workerMs:elapsed(started),rssBytes:process.memoryUsage().rss};
 fs.writeFileSync(path.join(state,"summary.json"),JSON.stringify(summary,null,2),{mode:0o600});
 if(result.some(r=>r.error||r.missing?.length)) process.exitCode=1;
 log("done",{days:result.length,workerMs:summary.workerMs,rssBytes:summary.rssBytes,errors:result.filter(r=>r.error||r.missing?.length).length});
})().catch(err=>{console.error(JSON.stringify({event:"run_error",error:err.message}));process.exitCode=1;});
