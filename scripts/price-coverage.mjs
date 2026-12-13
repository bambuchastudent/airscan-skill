const PRICE_MAX_AGE_MS=24*60*60*1000;
const dateKey=(origin,dest,date)=>[origin,dest,date].join("/");
const elapsed=(value,now)=>{const t=Date.parse(value);return Number.isFinite(t)&&t<=now?now-t:Infinity;};

export function summarizePriceCoverage(origin,from,to,routes,evidence,now=Date.now()){
  const byKey=new Map();
  for(const entry of evidence){
    if(entry.origin!==origin||entry.date<from||entry.date>to)continue;
    if(!["OFFERS","INDICATIVE","NO_OFFER"].includes(entry.state))continue;
    const key=dateKey(entry.origin,entry.destination,entry.date);
    const list=byKey.get(key)??[];
    list.push(entry);
    byKey.set(key,list);
  }
  return routes.map(({destination,days})=>{
    const due=[...new Set(days.filter(d=>d>=from&&d<=to))].sort();
    const rows=due.map(date=>{
      const all=byKey.get(dateKey(origin,destination,date))??[];
      const fresh=all.filter(x=>elapsed(x.checkedAt,now)<=PRICE_MAX_AGE_MS);
      const quotes=fresh.filter(x=>["OFFERS","INDICATIVE"].includes(x.state)&&Number.isInteger(x.minimumCents)&&x.minimumCents>0);
      quotes.sort((a,b)=>a.minimumCents-b.minimumCents||Date.parse(b.checkedAt)-Date.parse(a.checkedAt));
      const price=quotes[0];
      if(price)return {date,state:"QUOTED",minimumCents:price.minimumCents,checkedAt:price.checkedAt,carrier:price.carrier,kind:price.state};
      const missing=fresh.filter(x=>x.state==="NO_OFFER").sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt))[0];
      if(missing)return {date,state:"NO_OFFER_AT_CHECKED_SOURCE",carrier:missing.carrier,checkedAt:missing.checkedAt,minimumCents:null};
      return {date,state:all.some(x=>Number.isFinite(elapsed(x.checkedAt,now)))?"STALE":"NOT_CHECKED",minimumCents:null};
    });
    const quoted=rows.filter(x=>x.state==="QUOTED").length;
    return {destination,expectedDays:due.length,quotedDays:quoted,fullyCovered:due.length>0&&quoted===due.length,rows};
  }).filter(r=>r.expectedDays>0).sort((a,b)=>a.destination.localeCompare(b.destination));
}
