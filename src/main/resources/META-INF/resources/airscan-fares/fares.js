"use strict";
(() => {
  const $ = id=>document.getElementById(id);
  const form=$("fare-form"), destination=$("destination"), from=$("from"), to=$("to"), report=$("fare-status"), cards=$("fare-results");
  const params=new URLSearchParams(location.search);
  const now=new Date();
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
  const plus=(date,n)=>new Date(Date.parse(date+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
  const focus=$("focus-day"), flex=$("flex-days");
  const latestDay=plus(today,13);
  from.value=today;to.value=latestDay;
  focus.min=today;focus.max=latestDay;
  const setFocusWindow=()=>{
    if(!focus.value) return;
    const spread=Number(flex.value);
    const lo=plus(focus.value,-spread), hi=plus(focus.value,spread);
    from.value=lo<today?today:lo;
    to.value=hi>latestDay?latestDay:hi;
  };
  if(/^\d{4}-\d{2}-\d{2}$/.test(params.get("focus")??"")){
    focus.value=params.get("focus");
    if(["0","1","2","3","5","6"].includes(params.get("flex")))flex.value=params.get("flex");
    if(focus.validity.valid)setFocusWindow();
  }
  let current=0;
  const get=async (path,params)=>{
    const res=await fetch(path+(params?"?"+new URLSearchParams(params):""));
    if(!res.ok) throw Error("GET "+res.status);
    return res.json();
  };
  const displayDate=d=>new Intl.DateTimeFormat("ru",{timeZone:"UTC",weekday:"short",day:"numeric",month:"long"}).format(new Date(d+"T00:00:00Z"));
  const euro=new Intl.NumberFormat("ru",{style:"currency",currency:"EUR",minimumFractionDigits:0});
  function node(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
  async function search(){
    if(!form.reportValidity())return;
    if(to.value<from.value||to.value>plus(from.value,13)){report.textContent="Выбери не более 14 дней.";cards.replaceChildren();return;}
    const token=++current;
    const q={origin:"VLC",destination:destination.value,from:from.value,to:to.value};
    report.textContent="Сравниваю сохранённые цены…";cards.replaceChildren();
    try{
      const [prices,schedule]=await Promise.all([
        get("/api/v1/fares/indicative",q),get("/api/v1/routes/search",q)
      ]);
      if(token!==current)return;
      const allowedDates=(schedule.destinations??[]).flatMap(d=>d.confirmedDays.map(f=>f.date));
      const cheapest=rankFares(prices.quotes,{...q,allowedDates,limit:5});
      if(!cheapest.length){report.textContent="На эти даты нет проверенных цен. Это не означает, что билетов нет.";return;}
      report.textContent="Самые дешёвые даты из сохранённых цен · "+destination.selectedOptions[0].textContent;
      for(const row of cheapest){
        const card=node(cards,"article","");card.className="fare-card";
        node(card,"strong",displayDate(row.date)+" · от "+euro.format(row.amount));
        const stamp=new Intl.DateTimeFormat("ru",{timeZone:"Europe/Madrid",dateStyle:"short",timeStyle:"short"}).format(new Date(row.capturedAt));
        const stale=Date.now()-Date.parse(row.capturedAt)>24*3600000;
        node(card,"p",(row.source==="VUELING_PUBLIC_CALENDAR"?"Vueling":"Календарь перевозчика")+" · проверено "+stamp+(stale?" · цена могла устареть":""));
        if(row.source==="VUELING_PUBLIC_CALENDAR"&&q.destination==="BIO"){
          const link=node(card,"a","Проверить у Vueling");
          link.href="https://www.vueling.com/es/vuelos-baratos-de-valencia-a-bilbao";
        }
      }
    }catch{if(token===current)report.textContent="Не удалось прочитать цены или расписание из AirScan.";}
  }
  form.addEventListener("submit",e=>{e.preventDefault();search();});
  destination.addEventListener("change",search);
  for(const input of [focus,flex])input.addEventListener("change",()=>{
    if(!focus.validity.valid)return;
    setFocusWindow();
    if(destination.value)search();
  });
  for(const input of [from,to])input.addEventListener("change",()=>{focus.value="";});
  (async()=>{
    try{
      const [catalog,map]=await Promise.all([
        get("/api/v1/routes/search",{origin:"VLC",from:today,to:plus(today,13)}),
        get("../airscan-map/airports.json").catch(()=>({}))
      ]);
      const list=(catalog.destinations??[]).filter(d=>d.confirmedDays?.length)
        .map(d=>({code:d.destination,label:map[d.destination]?.[2]??d.destination}))
        .sort((a,b)=>a.label.localeCompare(b.label));
      for(const x of list){const opt=node(destination,"option",x.label===x.code?x.code:x.label+" ("+x.code+")");opt.value=x.code;}
      const requested=params.get("destination");
      if(list.some(x=>x.code===requested)){destination.value=requested;await search();}
      else report.textContent="Выбери направление.";
    }catch{report.textContent="Не удалось загрузить список направлений.";}
  })();
})();
