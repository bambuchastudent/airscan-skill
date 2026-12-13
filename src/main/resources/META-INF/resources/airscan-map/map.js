const $ = id => document.getElementById(id);
const svg = $("map");
const list = $("destinations");
const status = $("status");
const fmt = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today = new Date();
$("from").value = fmt(today);
$("to").value = fmt(new Date(today.getTime()+7*86400000));
let assets, catalog, selected, focused = false, request = 0;
const point = ([lat,lon]) => [(lon+79)*8,(74-lat)*10];
function element(tag, attributes = {}, text) {
  const x = document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [k,v] of Object.entries(attributes)) x.setAttribute(k,v);
  if (text) x.textContent = text;
  return x;
}
function render() {
  svg.replaceChildren();
  list.replaceChildren();
  if (!assets || !catalog) return;
  const [coords,land] = assets;
  svg.append(element("path",{d:land,fill:"#26465c","fill-rule":"evenodd",stroke:"#395d72","stroke-width":1}));
  const [x0,y0] = point(coords[catalog.origin]);
  const filter = $("filter").value.trim().toLocaleLowerCase();
  const routes = catalog.destinations.slice().sort((a,b) =>
    Number(b.availability==="CONFIRMED")-Number(a.availability==="CONFIRMED")
       || a.destination.localeCompare(b.destination));
  for (const route of routes) {
    const airport=coords[route.destination];
    const label=airport?.[2] ?? route.destination;
    if (filter && ![route.destination,label].some(x=>x.toLocaleLowerCase().includes(filter))) continue;
    const confirmed=route.availability==="CONFIRMED";
    const active=selected===route.destination;
    const color=confirmed?"#5ce8c3":"#829db6";
    const dates=route.confirmedDays.map(d => d.date+" · "+d.carrier+(d.source.stale?" · данные устарели":"")).join(", ");
    const details=dates || "Нет подтверждённых дат";
    if (airport) {
      const [x,y]=point(airport);
      const bend=Math.min(100,Math.abs(x-x0)*.18);
      const path=element("path",{d:"M"+x0+" "+y0+" Q"+(x+x0)/2+" "+((y+y0)/2-bend)+" "+x+" "+y,fill:"none",stroke:color,
        "stroke-opacity":active||confirmed?.9:.30,"stroke-width":active?3:confirmed?2:1});
      svg.append(path);
      const dot=element("circle",{cx:x,cy:y,r:active?6:confirmed?5:3,fill:color});
      dot.append(element("title",{},route.destination+" · "+label+" · "+details));
      dot.addEventListener("click",()=>choose(route.destination));
      svg.append(dot);
      if (active||confirmed) svg.append(element("text",{x:x+7,y:y-8,class:"halo"},route.destination));
    }
    const row=document.createElement("li"), button=document.createElement("button"), small=document.createElement("small");
    button.type="button"; button.textContent=route.destination+" · "+label;
    button.setAttribute("aria-pressed",String(active)); button.addEventListener("click",()=>choose(route.destination));
    small.textContent=details+(airport?"":" · нет координат");
    row.append(button,small); list.append(row);
  }
  svg.append(element("circle",{cx:x0,cy:y0,r:6,fill:"#fff"}),element("text",{x:x0+9,y:y0+17,class:"halo"},"VLC"));
}
function choose(dest) {
  selected=dest;
  const last = document.activeElement;
  focused = last?.tagName==="BUTTON" && list.contains(last);
  render();
  if(focused)list.querySelector('[aria-pressed=true]')?.focus();
}
async function load() {
  const id=++request;
  status.textContent="Загружаю направления…";
  try {
    assets ??= await Promise.all(["airports.json","land.json"].map(async path=>{
      const r=await fetch(path); if(!r.ok)throw Error("Не удалось загрузить карту"); return r.json();
    }));
    const params=new URLSearchParams({origin:"VLC",from:$("from").value,to:$("to").value});
    const response=await fetch("/api/v1/routes/search?"+params);
    if(id!==request) return;
    if(response.status===404) throw Error("Каталог ещё не загружен. Сначала импортируй снимок Aena.");
    if(!response.ok) throw Error("Не удалось получить данные. Проверь даты или запусти локальный сервер.");
    const result=await response.json();
    if(id!==request) return;
    catalog=result;
    const n=catalog.destinations.filter(d=>d.availability==="CONFIRMED").length;
    status.textContent=catalog.destinations.length+" направлений · "+n+" с подтверждёнными датами"+
      (catalog.topologySource?.stale?" · снимок каталога устарел":"")+
      (catalog.topologySource?.capturedAt?" · снимок "+catalog.topologySource.capturedAt.slice(0,10):"");
    render();
  } catch(e) { if(id===request){catalog=null;render();status.textContent=e.message;} }
}
$("filters").addEventListener("submit",e=>{e.preventDefault();load()});
$("filter").addEventListener("input",render);
load();
