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
let airports=[], request=0, liveEnabled=false;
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
const providerIssues={
  RANGE:"Запрос к AeroDataBox пропущен: онлайн-поиск доступен максимум на семь будущих дней.",
  ACCESS:"AeroDataBox не разрешил запрос. Проверь бесплатный тариф Basic и локальный ключ.",
  BUSY:"Другой запрос к AeroDataBox ещё выполняется.",
  BUDGET:"Достигнут локальный предел запросов. Повтори через минуту.",
  THROTTLED:"AeroDataBox ограничил частоту запросов.",
  UNEXPECTED_RESPONSE:"Часть данных AeroDataBox не удалось распознать.",
  UNAVAILABLE:"Не удалось получить ответ AeroDataBox.",
  NOT_CONFIGURED:"AeroDataBox не настроен."
};
async function scan(refresh=false) {
  const token=++request;
  results.replaceChildren();
  const match=resolveCity($("city").value);
  if(match.length!==1) {
    status.textContent=match.length?"Уточни аэропорт: "+match.map(x=>x.display).slice(0,8).join(", "):"Не нашёл город в каталоге. Введи название или трёхбуквенный код.";
    return;
  }
  const route=match[0], from=$("from").value,to=$("to").value;
  if(!from||!to||from>to){status.textContent="Проверь даты.";return;}
  status.textContent=refresh&&liveEnabled?"Запрашиваю расписание AeroDataBox…":"Ищу в загруженном расписании…";
  try {
    const displayed=datesBetween(from,to);
    if(displayed.at(-1)!==to) throw Error("Сократи диапазон поиска.");
    const lookup="/api/v1/routes/search?"+new URLSearchParams({origin:"VLC",destination:route.code,from,to});
    const fetching=refresh&&liveEnabled;
    const livePromise=fetching?json("/api/v1/routes/live",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({destination:route.code,from,to})
    }).catch(()=>({state:"FAILED",issue:"UNAVAILABLE",days:[]})):Promise.resolve(null);
    const [data,live]=await Promise.all([json(lookup).catch(error=>({error})),livePromise]);
    if(token!==request) return;
    const local=data.destinations?.[0]?.confirmedDays??[];
    const consulted=new Map((live?.days??[]).map(day=>[day.date,day]));
    const positive=new Map([...consulted].filter(([,day])=>day.flights.length>0).map(([date,day])=>[date,day.flights]));
    if(data.error && positive.size===0) throw data.error;
    const records=local.filter(row=>!positive.has(row.date));
    for(const rows of positive.values()) records.push(...rows.map(row=>({...row,live:true})));
    const note=providerIssues[live?.issue];
    $("provider").textContent=live?
      (note?note+" Доступные снимки сохранены.":"Расписание AeroDataBox (RapidAPI Basic); для других дат используются загруженные данные."):
      (liveEnabled?"Показаны загруженные данные. Нажми «Найти рейсы» для запроса к AeroDataBox.":"AeroDataBox не подключён. Показаны загруженные снимки.");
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
        const description=consulted.has(d)?"AeroDataBox не вернул рейсы":
          live&&live.state!=="DISABLED"?"Нет загруженных данных · AeroDataBox не проверил дату":"Нет загруженных данных";
        group.append(node("p",description,"muted"));
      }
      else {
        const list=node("ul");
        for(const row of entries) {
          const item=node("li");
          item.append(node("span",row.departureTime??"Время не указано","flight-tag"),
            node("span",[row.flightNumber,row.carrier==="RYR"?"Ryanair":row.carrier,row.live?"AeroDataBox":row.source?.stale?"снимок устарел":"снимок"].filter(Boolean).join(" · ")));
          list.append(item);
        }
        group.append(list);
      }
      results.append(group);
    }
  } catch(e) {if(token===request) status.textContent=e.message;}
}
$("query").addEventListener("submit",e=>{e.preventDefault();scan(true);});
(async()=>{
  try {
    const [catalog,geo,settings]=await Promise.all([
      json("/api/v1/routes?origin=VLC"),
      json("../airscan-map/airports.json").catch(()=>({})),
      json("/api/v1/routes/live").catch(()=>({enabled:false}))
    ]);
    liveEnabled=settings.enabled===true;
    $("provider").textContent=liveEnabled?
      "При нажатии «Найти рейсы» проверяю AeroDataBox, до семи будущих дней.":
      "AeroDataBox не подключён. Поиск работает по загруженным снимкам.";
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
