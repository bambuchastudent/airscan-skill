(async()=>{
 const $=s=>document.querySelector(s), wait=ms=>new Promise(r=>setTimeout(r,ms)), start=performance.now();
 const log=(event,extras)=>console.info("AIRSCAN-HORIZON "+JSON.stringify({ts:new Date().toISOString(),stage:"browser",event,...extras}));
 if(location.origin!=="https://www.aena.es" || location.pathname!=="/es/infovuelos.html") return {error:"Unexpected browsing page"};
 const origin=document.getElementById("Salidasen la red Aena:")?.value;
 const root=$("#infovuelos"), info=$("#infovuelos-info")?.innerText??"";
 if(!root || !/^(?:Valencia|VLC)$/i.test(origin??"") || !document.getElementById("fecha")?.value.split(" - ").every(day=>info.includes(day))) return {error:"Unexpected Aena origin or range"};
 const expected=Number(/^\s*(\d+) vuelos/.exec(info)?.[1]);
 if(!Number.isFinite(expected)||expected<1||expected>2600) return {error:"Out-of-bounds Aena result size",expected};
 const count=()=>root.querySelectorAll(".listado .fila").length;
 const pacing=[];
 let stop=null;
 log("start",{expected,initial:count()});
 for(let i=0;i<Math.ceil(expected/20)&&count()<expected;i++){
   if(/bloqueada por seguridad|access denied/i.test(document.title) || [...document.querySelectorAll('iframe')].some(x=>x.src.includes('/recaptcha/')&&x.getBoundingClientRect().width>100&&x.getBoundingClientRect().height>100)){stop="protection_active";break;}
   const more=$(".btn-see-more");
   if(!more || !more.getBoundingClientRect().width){stop="no_more_control";break;}
   const before=count(), t=performance.now();
   more.click();
   for(let p=0;p<16&&count()===before;p++) await wait(300);
   pacing.push(Math.round(performance.now()-t));
   if(count()===before){stop="page_not_loaded";break;}
   if(i%8===7) log("page_progress",{pages:i+1,rows:count(),ms:Math.round(performance.now()-start)});
   await wait(550);
 }
 const loaded=count();
 if(!stop && loaded!==expected) stop="short_table";
 const rowsByDay={}; let previous="";
 for(const list of root.querySelectorAll(".listado")) {
   let day="";
   for(const row of list.children) {
     if(row.matches(".day.separador")) {
       const m=/^(\d\d)\/(\d\d)\/(\d{4})$/.exec(row.textContent.trim());
       if(!m) throw Error("Unexpected date separator");
       day=m[3]+"-"+m[2]+"-"+m[1];
       if(day<previous) throw Error("Non-chronological table");
       previous=day; continue;
     }
     if(!row.matches(".fila")) continue;
     if(!day) throw Error("Missing date separator");
     if(!rowsByDay[day]) rowsByDay[day]=[];
     const elem=row.querySelector(".desktop .linea.micro,.linea.mobile.micro");
     const carrier=elem?.querySelector(".comp img")?.alt || elem?.querySelector(".comp")?.textContent || "";
     const rowOut={destination:elem?.querySelector(".origen-destino")?.textContent??"",flight:elem?.querySelector(".vuelo")?.textContent??"",carrier,time:elem?.querySelector(".hora span,.hsalida span")?.textContent??"",status:elem?.querySelector(".estadovuelo,.estado")?.textContent??""};
     rowsByDay[day].push(rowOut);
   }
 }
 const days=Object.fromEntries(Object.entries(rowsByDay).filter(([date])=>loaded===expected || date<previous));
 const dates=Object.keys(rowsByDay); const stats={from:dates[0],to:dates.at(-1),loaded,expected,stop,pages:pacing.length,browserMs:Math.round(performance.now()-start),meanPageMs:Math.round(pacing.reduce((a,b)=>a+b,0)/Math.max(1,pacing.length)),committedDays:Object.fromEntries(Object.entries(days).map(([k,v])=>[k,v.length])),lastSeen:previous,capturedAt:new Date().toISOString()};
 log("done",stats);
 return {...stats,days};
})()
