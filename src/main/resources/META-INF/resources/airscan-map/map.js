const $ = id => document.getElementById(id);
const svg = $("map");
const list = $("destinations");
const status = $("status");
const fmt = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today = new Date();
const madridDay = globalThis.AirScanDay?.madridDay ?? fmt;
$("from").value = $("to").value = madridDay(today);
const initialQuery = new URLSearchParams(location.search);
if (/^\d{4}-\d{2}-\d{2}$/.test(initialQuery.get("day")??"")) {
  $("from").value=$("to").value=initialQuery.get("day");
}
let coords = {}, land, catalog, selected, panelMode, request = 0, mapRoutes=[];
function closeChoices(){const p=$("route-options");if(p)p.hidden=true;}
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
function connectControl(el, label, action) {
  el.setAttribute("role","button"); el.setAttribute("aria-label",label); el.setAttribute("tabindex","0");
  el.addEventListener("click",action);
  el.addEventListener("keydown",event=>{
    if(event.key==="Enter"||event.key===" "){event.preventDefault();action();}
  });
}
function render() {
  const quick=$("quick-routes");if(quick){quick.hidden=true;quick.replaceChildren();}
  mapRoutes=[];
  svg.replaceChildren();
  list.replaceChildren();
  $("empty").hidden = true;
  $("selection").hidden = true;
  if (!catalog) return;
  if (land) svg.append(element("path",{d:land,fill:"#fafbfc","fill-rule":"evenodd",stroke:"#c1d0e2","stroke-width":1}));
  const lines=element("g"), nodes=element("g");
  svg.append(lines,nodes);
  const origin = coords[catalog.origin];
  const [x0,y0] = origin ? point(origin) : [0,0];
  const filter = $("filter").value.trim().toLocaleLowerCase();
  const mapPoints=origin?[[x0,y0]]:[];
  const routes = catalog.destinations.slice().sort((a,b) =>
    Number(b.availability==="CONFIRMED")-Number(a.availability==="CONFIRMED")
       || a.destination.localeCompare(b.destination));
  for (const route of routes) {
    const airport=coords[route.destination];
    const label=airport?.[2] ?? route.destination;
    const confirmed=route.availability==="CONFIRMED";
    if ($("only-scheduled").checked && !confirmed) continue;
    const active=selected===route.destination;
    const color=active?"#0646a3":confirmed?"#1473dc":"#71829a";
    const dates=[...new Set(route.confirmedDays.map(d => {
      const company=d.carrier==="RYR"?"Ryanair":d.carrier;
      const provider=d.source.url?.startsWith("https://www.aena.es/")?"Aena":"авиакомпания";
      return d.date+" · "+company+" ("+provider+(d.source.stale?", снимок устарел":"")+")";
    }))].join(", ");
    const carriers=route.listedCarriers?.join(", ");
    const details=dates || "Нет подтверждённых дат";
    const visible = !filter || (globalThis.AirScanDay?.matches({destination:route.destination,label},filter) ?? [route.destination,label].some(x=>x.toLocaleLowerCase().includes(filter)));
    if (active) {
      $("selection").textContent=route.destination+" · "+label+" — "+details+(carriers?" · В каталоге: "+carriers:"");
      $("selection").hidden=false;
    }
    if (origin && airport && (visible || active)) {
      const [x,y]=point(airport);
      const bend=Math.min(100,Math.abs(x-x0)*.18);
      const cx=(x+x0)/2,cy=(y+y0)/2-bend;
      mapPoints.push([x,y]);mapRoutes.push({code:route.destination,x0,y0,cx,cy,x1:x,y1:y});
      const path=element("path",{d:"M"+x0+" "+y0+" Q"+(x+x0)/2+" "+((y+y0)/2-bend)+" "+x+" "+y,fill:"none",stroke:color,
        "stroke-opacity":active?1:confirmed?.60:selected?.10:.27,"stroke-width":active?3:confirmed?1.5:1,"vector-effect":"non-scaling-stroke"});
      path.setAttribute("pointer-events","none");
      lines.append(path);
      const hit=element("path",{d:path.getAttribute("d"),class:"route-hit",fill:"none",stroke:"transparent",
        "stroke-width":12,"pointer-events":"none","data-route-hit":route.destination});
      connectControl(hit,"Рейсы и цены: "+catalog.origin+" → "+route.destination,()=>choose(route.destination));
      lines.append(hit);
      if(active) path.setAttribute("data-selected-route",route.destination);
      const dot=element("circle",{cx:x,cy:y,r:active?6:confirmed?4.7:3.5,fill:color,stroke:"#fff","stroke-width":2,"vector-effect":"non-scaling-stroke",class:"airport-dot","data-endpoint":route.destination});
      dot.append(element("title",{},route.destination+" · "+label+" · "+details));
      connectControl(dot,"Куда летают из "+label,()=>chooseAirport(route.destination));
      nodes.append(dot);
      if (active) nodes.append(element("text",{x:x+7,y:y-8,class:"halo","pointer-events":"none"},route.destination));
    }
    if (!visible) continue;
    const row=document.createElement("li"), button=document.createElement("button"), small=document.createElement("small");
    button.type="button"; button.textContent=label===route.destination?label:label+" · "+route.destination;
    button.setAttribute("aria-pressed",String(active)); button.addEventListener("click",()=>choose(route.destination));
    const times=[...new Set(route.confirmedDays.map(d=>d.departureTime).filter(Boolean))].sort();
    small.textContent=times.length ? times.slice(0,4).join(" · ")+(times.length>4?" · ещё "+(times.length-4):"") : "Расписание не подтверждено";
    row.append(button,small);
    list.append(row);
    if(filter&&quick&&quick.children.length<5){const b=document.createElement("button");b.type="button";b.textContent=label===route.destination?label:label+" · "+route.destination;b.dataset.code=route.destination;b.addEventListener("click",()=>choose(route.destination));quick.append(b);quick.hidden=false;}
  }
  $("empty").hidden = list.childElementCount > 0;
  if (origin) {
    const marker=element("circle",{cx:x0,cy:y0,r:7,fill:"#123d72",stroke:"#fff","stroke-width":3,"vector-effect":"non-scaling-stroke",class:"airport-dot","data-endpoint":catalog.origin});
    connectControl(marker,"Куда летают из "+(origin[2]??catalog.origin),()=>chooseAirport(catalog.origin));
    nodes.append(marker,element("text",{x:x0+9,y:y0+17,class:"halo","pointer-events":"none"},catalog.origin));
  }
  else svg.append(element("text",{x:532,y:295,"text-anchor":"middle",class:"halo","font-size":38},"Карта недоступна · список ниже"));
  globalThis.AirScanMapCamera?.setPoints(mapPoints);
}
function showPanel(scroll=false) {
  const panel=globalThis.AirscanMapDetails;
  if(!panel || !catalog || !panelMode) return;
  if(panelMode.kind==="airport") {
    const code=panelMode.code, titleFor=c=>coords[c]?.[2]??c;
    panel.airport({code,label:titleFor(code),titleFor,onAirport:chooseAirport});
  } else {
    const d=catalog.destinations.find(r=>r.destination===panelMode.code);
    panel.route({origin:catalog.origin,destination:panelMode.code,label:coords[panelMode.code]?.[2]??panelMode.code,
      from:$("from").value,to:$("to").value,flights:d?.confirmedDays??[],onAirport:chooseAirport});
  }
  if(scroll && typeof matchMedia==="function" && matchMedia("(max-width: 700px)").matches)
    $("map-detail")?.scrollIntoView?.({block:"nearest"});
}
function chooseAirport(dest) {
  closeChoices();
  selected=dest;
  panelMode={kind:"airport",code:dest};
  render();
  showPanel(true);
}
function choose(dest) {
  closeChoices();
  panelMode={kind:"route",code:dest};
  selected=dest;
  const last = document.activeElement;
  const focused = last?.tagName==="BUTTON" && list.contains(last);
  render();
  showPanel(true);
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
    if(!response.ok) throw Error("Не удалось загрузить расписание. Попробуй чуть позже.");
    const result=await response.json();
    if(id!==request) return;
    catalog=result;
    const n=catalog.destinations.filter(d=>d.availability==="CONFIRMED").length;
    status.textContent=n ? n+" направлений на выбранную дату" : "На эту дату расписание ещё не подтверждено.";
    render();
    if(panelMode) showPanel();
    else if(/^[A-Z]{3}$/.test(initialQuery.get("airport")??""))chooseAirport(initialQuery.get("airport"));
  } catch(e) { if(id===request){catalog=null;render();status.textContent=e.message;} }
}
svg.addEventListener("click",event=>{
  if(event.target.closest?.("[data-endpoint]")||event.detail===0)return;
  const cam=globalThis.AirScanMapCamera,geo=globalThis.AirScanMapGeometry;
  if(!cam||!geo||!mapRoutes.length)return;
  const candidates=mapRoutes.map(r=>{
    const [x0,y0]=cam.screenPoint(r.x0,r.y0),[cx,cy]=cam.screenPoint(r.cx,r.cy),[x1,y1]=cam.screenPoint(r.x1,r.y1);
    return {code:r.code,x0,y0,cx,cy,x1,y1};
  });
  const targets=geo.routeChoices(candidates,event.clientX,event.clientY);
  if(!targets.length||targets[0].distance>16){closeChoices();return;}
  const near=targets.filter(t=>t.distance<=Math.min(16,targets[0].distance+5));
  if(near.length===1){choose(near[0].code);return;}
  const picker=$("route-options");
  picker.replaceChildren();
  const heading=document.createElement("p");heading.textContent="Здесь несколько маршрутов. Выбери нужный:";picker.append(heading);
  for(const t of near.slice(0,5)){
    const b=document.createElement("button");b.type="button";b.textContent=(coords[t.code]?.[2]??t.code)+" · "+t.code;
    b.addEventListener("click",()=>choose(t.code));picker.append(b);
  }
  if(near.length>5){const p=document.createElement("p");p.textContent="Остальные проще найти по городу.";picker.append(p);}
  picker.hidden=false;
});
function dateChanged(){if(!$("from").value)return;$("to").value=$("from").value;closeChoices();load();}
$("filters").addEventListener("submit",e=>{e.preventDefault();dateChanged();});
$("from").addEventListener("change",dateChanged);
$("filter").addEventListener("input",()=>{closeChoices();render();});
$("only-scheduled").addEventListener("change",()=>{closeChoices();render();});
load();
