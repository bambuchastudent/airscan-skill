const $ = id => document.getElementById(id);
const svg = $("map");
const list = $("destinations");
const status = $("status");
const fmt = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today = new Date();
$("from").value = fmt(today);
$("to").value = fmt(new Date(today.getTime()+7*86400000));
let coords = {}, land, catalog, selected, request = 0;
const fetchAsset = async path => {
  const response = await fetch(path);
  if (!response.ok) throw Error("Не удалось загрузить карту");
  return response.json();
};
// The list must not wait for, or depend on, map geometry.
Promise.allSettled(["airports.json","land.json"].map(fetchAsset)).then(([airports, outline])=>{
  if (airports.status==="fulfilled") coords=airports.value;
  if (outline.status==="fulfilled") land=outline.value;
  render();
});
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
  $("empty").hidden = true;
  $("selection").hidden = true;
  if (!catalog) return;
  if (land) svg.append(element("path",{d:land,fill:"#26465c","fill-rule":"evenodd",stroke:"#395d72","stroke-width":1}));
  const origin = coords[catalog.origin];
  const [x0,y0] = origin ? point(origin) : [0,0];
  const filter = $("filter").value.trim().toLocaleLowerCase();
  const routes = catalog.destinations.slice().sort((a,b) =>
    Number(b.availability==="CONFIRMED")-Number(a.availability==="CONFIRMED")
       || a.destination.localeCompare(b.destination));
  for (const route of routes) {
    const airport=coords[route.destination];
    const label=airport?.[2] ?? route.destination;
    const confirmed=route.availability==="CONFIRMED";
    if ($("only-scheduled").checked && !confirmed) continue;
    const active=selected===route.destination;
    const color=active?"#ffcd72":confirmed?"#5ce8c3":"#829db6";
    const dates=[...new Set(route.confirmedDays.map(d => {
      const company=d.carrier==="RYR"?"Ryanair":d.carrier;
      const provider=d.source.url?.startsWith("https://www.aena.es/")?"Aena":"авиакомпания";
      return d.date+" · "+company+" ("+provider+(d.source.stale?", снимок устарел":"")+")";
    }))].join(", ");
    const carriers=route.listedCarriers?.join(", ");
    const details=dates || "Нет подтверждённых дат";
    const visible = !filter || [route.destination,label].some(x=>x.toLocaleLowerCase().includes(filter));
    if (active) {
      $("selection").textContent=route.destination+" · "+label+" — "+details+(carriers?" · В каталоге: "+carriers:"");
      $("selection").hidden=false;
    }
    if (origin && airport && (visible || active)) {
      const [x,y]=point(airport);
      const bend=Math.min(100,Math.abs(x-x0)*.18);
      const path=element("path",{d:"M"+x0+" "+y0+" Q"+(x+x0)/2+" "+((y+y0)/2-bend)+" "+x+" "+y,fill:"none",stroke:color,
        "stroke-opacity":active?1:confirmed?.9:selected?.16:.30,"stroke-width":active?4:confirmed?2:1});
      svg.append(path);
      if(active) path.setAttribute("data-selected-route",route.destination);
      const dot=element("circle",{cx:x,cy:y,r:active?6:confirmed?5:3,fill:color});
      dot.append(element("title",{},route.destination+" · "+label+" · "+details));
      dot.addEventListener("click",()=>choose(route.destination));
      svg.append(dot);
      if (active||confirmed) svg.append(element("text",{x:x+7,y:y-8,class:"halo"},route.destination));
    }
    if (!visible) continue;
    const row=document.createElement("li"), button=document.createElement("button"), small=document.createElement("small");
    button.type="button"; button.textContent=route.destination+" · "+label;
    button.setAttribute("aria-pressed",String(active)); button.addEventListener("click",()=>choose(route.destination));
    small.textContent=details;
    row.append(button,small);
    if (carriers) {
      const listed=document.createElement("small");
      listed.textContent="В каталоге: "+carriers;
      row.append(listed);
    }
    list.append(row);
  }
  $("empty").hidden = list.childElementCount > 0;
  if (origin) svg.append(element("circle",{cx:x0,cy:y0,r:6,fill:"#fff"}),element("text",{x:x0+9,y:y0+17,class:"halo"},"VLC"));
  else svg.append(element("text",{x:532,y:295,"text-anchor":"middle",class:"halo","font-size":38},"Карта недоступна · список ниже"));
}
function choose(dest) {
  selected=dest;
  const last = document.activeElement;
  const focused = last?.tagName==="BUTTON" && list.contains(last);
  render();
  if(focused)list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
async function load() {
  const id=++request;
  status.textContent="Загружаю направления…";
  try {
    const params=new URLSearchParams({origin:"VLC",from:$("from").value,to:$("to").value});
    const response=await fetch("/api/v1/routes/search?"+params);
    if(id!==request) return;
    if(response.status===404) throw Error("Каталог ещё не загружен. Сначала импортируй снимок Aena.");
    if(!response.ok) throw Error("Не удалось получить данные. Проверь даты или запусти локальный сервер.");
    const result=await response.json();
    if(id!==request) return;
    catalog=result;
    const n=catalog.destinations.filter(d=>d.availability==="CONFIRMED").length;
    status.textContent=catalog.destinations.length+" направлений · "+n+" с данными расписания"+
      (catalog.topologySource?.stale?" · снимок каталога устарел":"")+
      (catalog.topologySource?.capturedAt?" · снимок "+catalog.topologySource.capturedAt.slice(0,10):"");
    render();
  } catch(e) { if(id===request){catalog=null;render();status.textContent=e.message;} }
}
$("filters").addEventListener("submit",e=>{e.preventDefault();load()});
$("filter").addEventListener("input",render);
$("only-scheduled").addEventListener("change",render);
load();
