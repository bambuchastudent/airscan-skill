const $ = id => document.getElementById(id);
const status = $("status"), results = $("results");
const normalize = s => s.normalize("NFD").replace(/\p{Diacritic}/gu,"").trim().toLowerCase();
const escapeDate = date => new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today = new Date();
const first = new Date(today), last = new Date(today);
first.setDate(today.getDate()+((8-today.getDay())%7||7));
last.setTime(first.getTime()); last.setDate(first.getDate()+6);
const init = new URLSearchParams(location.search);
$("city").value=init.get("city")??"";
$("from").value=init.get("from")??escapeDate(first);
$("to").value=init.get("to")??escapeDate(last);
let airports=[], request=0, importLimit=0, pendingSnapshot=null, importing=false;
function node(tag,text,className) {
  const x=document.createElement(tag);
  if(text) x.textContent=text;
  if(className) x.className=className;
  return x;
}
function datesBetween(from,to) {
  const end=Date.parse(to);
  const out=[];
  for(let n=Date.parse(from); n<=end && out.length<32; n+=86400000) {
    out.push(new Date(n).toISOString().slice(0,10));
  }
  return out;
}
function pretty(day) {
  return new Intl.DateTimeFormat("ru",{weekday:"short",day:"numeric",month:"long",timeZone:"UTC"})
    .format(new Date(day+"T00:00:00Z"));
}
async function json(url, options) {
  const response=await fetch(url,options);
  if(!response.ok) throw Error(response.status===400?"Проверь диапазон дат.":"Не удалось получить данные AirScan.");
  return response.json();
}
function resolveCity(query) {
  const q=normalize(query);
  if(!q) return [];
  const exact=airports.filter(x=>normalize(x.code)===q||normalize(x.label)===q||normalize(x.display)===q);
  if(exact.length) return exact;
  return airports.filter(x=>normalize(x.label).includes(q));
}
async function scan() {
  const token=++request;
  results.replaceChildren();
  const match=resolveCity($("city").value);
  if(match.length!==1) {
    status.textContent=match.length?"Уточни аэропорт: "+match.map(x=>x.display).slice(0,8).join(", "):"Не нашёл город в каталоге. Введи название или трёхбуквенный код.";
    return;
  }
  const route=match[0], from=$("from").value,to=$("to").value;
  if(!from||!to||from>to){status.textContent="Проверь даты.";return;}
  status.textContent="Ищу в загруженном расписании Aena…";
  try {
    const displayed=datesBetween(from,to);
    if(displayed.at(-1)!==to) throw Error("Сократи диапазон поиска.");
    const lookup="/api/v1/routes/search?"+new URLSearchParams({origin:"VLC",destination:route.code,from,to});
    const data=await json(lookup);
    if(token!==request) return;
    const records=data.destinations?.[0]?.confirmedDays??[];
    const has=new Set(records.map(r=>r.date));
    status.textContent="Валенсия → "+route.display+" · Данные на "+has.size+" из "+displayed.length+" дней";
    for(const d of displayed) {
      const group=node("article");
      const heading=node("h2",pretty(d));
      heading.dataset.date=d;
      group.append(heading);
      const entries=records.filter(r=>r.date===d).sort((a,b)=>
        (a.departureTime??"99:99").localeCompare(b.departureTime??"99:99")
        || (a.flightNumber??"").localeCompare(b.flightNumber??"")
        || a.carrier.localeCompare(b.carrier));
      if(!entries.length) {
        group.append(node("p","Нет загруженных данных","muted"));
      }
      else {
        const list=node("ul");
        for(const row of entries) {
          const item=node("li");
          item.append(node("span",row.departureTime??"Время не указано","flight-tag"),
            node("span",[row.flightNumber,row.carrier==="RYR"?"Ryanair":row.carrier,row.source?.stale?"снимок устарел":"снимок"].filter(Boolean).join(" · ")));
          list.append(item);
        }
        group.append(list);
      }
      results.append(group);
    }
  } catch(e) {if(token===request) status.textContent=e.message;}
}
$("query").addEventListener("submit",e=>{e.preventDefault();scan();});
(async()=>{
  try {
    const [catalog,geo,settings]=await Promise.all([
      json("/api/v1/routes?origin=VLC"),
      json("../airscan-map/airports.json").catch(()=>({})),
      json("/api/v1/routes/aena-snapshot").catch(()=>({enabled:false}))
    ]);
    if(settings.enabled===true) {
      importLimit=settings.maxBytes;
      $("aena-panel").hidden=false;
      if(["127.0.0.1","localhost"].includes(location.hostname) && location.protocol==="http:") {
        if(location.hash==="#aena-transfer") {
          $("aena-panel").open=true;
          $("aena-direct-status").textContent="Жду снимок табло Aena…";
          receiveSnapshot(payload=>{
            if(new Blob([payload]).size>importLimit) {
              $("aena-direct-status").textContent="Снимок слишком большой. Сократи диапазон дат на табло.";
              return;
            }
            pendingSnapshot=payload;
            $("aena-direct-status").textContent="Снимок получен. Нажми «Подтвердить импорт из Aena».";
            $("aena-direct-submit").hidden=false;
          }, message=>{$("aena-direct-status").textContent=message;});
        }
        prepareBookmarklet().catch(()=>{});
      }
    }
    airports=catalog.destinations.map(d=>{
      const code=d.destination,label=geo[code]?.[2]??code;
      return {code,label,display:label===code?code:label+" ("+code+")"};
    }).sort((a,b)=>a.label.localeCompare(b.label));
    for(const x of airports) {
      const option=node("option");
      option.value=x.display;
      $("airports").append(option);
    }
    $("submit").disabled=false;
    status.textContent="Введите город или код аэропорта.";
    if(init.has("city")) await scan();
  } catch(e) {status.textContent=e.message;}
})();


async function prepareBookmarklet() {
  const sources=await Promise.all(["send-aena-snapshot.js","export-aena-infovuelos.js"].map(async filename=>{
    const response=await fetch("./"+filename+"?v=1");
    if(!response.ok) throw Error("Нет bookmarklet.");
    return response.text();
  }));
  const marker="/* AIRSCAN_DELIVERY */";
  if(!sources[1].includes(marker)) return;
  const source="void (()=>{"+sources[0]+"\n"+sources[1].replace(marker,
    "snapshot=>sendSnapshot(snapshot,"+JSON.stringify(location.origin)+")")+"\n})()";
  $("aena-bookmarklet").setAttribute("href","javascript:"+encodeURIComponent(source));
  $("aena-direct-help").hidden=false;
  $("aena-bookmarklet-row").hidden=false;
}
$("aena-upload").addEventListener("submit",async e=>{
  e.preventDefault();
  const file=$("aena-file").files[0], message=$("aena-status");
  if(!file||!importLimit||file.size>importLimit) {
    message.textContent="Выбери JSON из Infovuelos; файл должен быть не больше 90 КБ.";
    return;
  }
  try { await importSnapshot(await file.text()); }
  catch (_) { message.textContent="Не удалось прочитать файл."; }
});
$("aena-direct-submit").addEventListener("click",async ()=>{
  if(!pendingSnapshot) return;
  await importSnapshot(pendingSnapshot);
});
async function importSnapshot(body) {
  const message=$("aena-status");
  if(importing || !importLimit || new Blob([body]).size>importLimit) return;
  importing=true;
  $("aena-submit").disabled=true;
  $("aena-direct-submit").disabled=true;
  message.textContent="Проверяю снимок Aena…";
  try {
    const response=await fetch("/api/v1/routes/aena-snapshot",{
      method:"POST",headers:{"Content-Type":"application/json"},body
    });
    if(!response.ok) throw Error(response.status===400?
      "Этот файл не похож на корректную выгрузку вылетов Infovuelos из Валенсии.":
      "Не удалось импортировать. Проверь, что локальный импорт включён.");
    const receipt=await response.json();
    message.textContent=(receipt.state==="ALREADY_IMPORTED"?"Снимок уже загружен. ":"Снимок загружен. ")+
      receipt.from+" — "+receipt.to+" · "+receipt.observations+
      " записей · прочитано "+receipt.renderedRows+" из "+receipt.reportedRows+" строк табло"+
      (receipt.renderedRows<receipt.reportedRows?". Незагруженные строки не проверены.":".");
    if(body===pendingSnapshot) {
      pendingSnapshot=null;
      $("aena-direct-status").textContent="";
      $("aena-direct-submit").hidden=true;
    }
    if($("city").value) await scan();
  } catch(error) {
    message.textContent=error.message;
  } finally {
    importing=false;
    $("aena-submit").disabled=false;
    $("aena-direct-submit").disabled=false;
  }
}
