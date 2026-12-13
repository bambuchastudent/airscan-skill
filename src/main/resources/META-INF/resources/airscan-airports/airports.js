"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const airport=$("airport"), report=$("airport-report"), results=$("airport-list"), source=$("catalog-source");
 let seq=0,labels={VLC:[null,null,"Валенсия"],BIO:[null,null,"Бильбао"]};
 const geo=fetch("../airscan-map/airports.json").then(r=>r.json()).then(data=>{labels={...data,...labels}}).catch(()=>{});
 const initial=()=>new URLSearchParams(location.search).get("origin")??"VLC";
 const title=code=>labels[code]?.[2]??code;
 const make=(tag,label)=>{const a=document.createElement(tag);a.textContent=label;return a;};
 async function load(code,changeUrl){
   const id=++seq;airport.value=code;results.replaceChildren();source.replaceChildren();
   if(!/^[A-Z]{3}$/.test(code)){report.textContent="Введи трёхбуквенный код, например VLC или BIO.";return;}
   if(changeUrl)history.pushState(null,"","?origin="+code);
   report.textContent="Читаю каталог…";
   try{
     const r=await fetch("/api/v1/airport-catalog?origin="+code);
     if(!r.ok)throw Error(r.status);
     const d=await r.json();await geo;
     if(id!==seq)return;
     if(d.status!=="LOADED"){report.textContent=title(code)+" ("+code+"): каталог ещё не загружен.";return;}
     report.textContent=title(code)+" ("+code+") · прямых направлений: "+d.destinations.length;
     if(d.sourceUrl){
       const url=new URL(d.sourceUrl);
       if(url.origin==="https://www.aena.es"){
         const a=make("a","Каталог Aena");a.href=url.href;source.append(a);
       }
       if(d.capturedAt)source.append(" · снимок "+new Intl.DateTimeFormat("ru",{timeZone:"Europe/Madrid",dateStyle:"short",timeStyle:"short"}).format(new Date(d.capturedAt)));
     }
     const list=make("ul","");
     for(const row of [...d.destinations].sort((a,b)=>title(a.destination).localeCompare(title(b.destination)))){
       const c=row.destination, item=make("li",""), link=make("a",title(c)===c?c:title(c)+" ("+c+")");
       link.textContent+=" →";link.href="?origin="+c;
       link.addEventListener("click",e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();load(c,true);});
       item.append(link);list.append(item);
     }
     results.append(list);
   }catch{if(id===seq)report.textContent="Не удалось прочитать локальный каталог AirScan.";}
 }
 $("airport-form").addEventListener("submit",e=>{e.preventDefault();load(airport.value.trim().toUpperCase(),true);});
 window.addEventListener("popstate",()=>load(initial(),false));
 load(initial(),false);
})();
