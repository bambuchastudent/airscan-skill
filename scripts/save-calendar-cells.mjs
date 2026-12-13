import fs from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {pathToFileURL} from "node:url";
const ROUTES={BIO:"bilbao",PMI:"palmademallorca",SVQ:"sevilla"};
const labels=/^VLC\s*[-–—]\s*([A-Z]{3}),\s*(\d{2})\/(\d{2})\/(\d{4}):\s*Desde\s*(\d+(?:[.,]\d{1,2})?)\s*EUR$/u;
const iso=d=>Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
export function parseCalendarEvidence(input,now=Date.now()){
  const {route,url,from,to,labels:lines}=input;
  const slug=Object.hasOwn(ROUTES,route)?ROUTES[route]:null;
  if(!slug||url!=="https://www.vueling.com/es/vuelos-baratos-de-valencia-a-"+slug||!iso(from)||!iso(to)||to<from||
      Date.parse(to)-Date.parse(from)>13*86400000||!Array.isArray(lines)||lines.length>90)throw Error("Invalid route, calendar URL or date scope");
  const quotes=new Map(), conflict=new Set();
  for(const label of lines){
    const m=labels.exec(String(label).trim());
    if(!m||m[1]!==route)continue;
    const date=m[4]+"-"+m[3]+"-"+m[2],amount=Number(m[5].replace(",","."));
    if(!iso(date)||date<from||date>to||!Number.isFinite(amount)||amount<=0||amount>5000)continue;
    if(quotes.has(date)&&quotes.get(date).amount!==amount){conflict.add(date);continue;}
    quotes.set(date,{kind:"ROUTE_DAY_FROM",origin:"VLC",destination:route,date,amount,currency:"EUR",source:"VUELING_PUBLIC_CALENDAR",capturedAt:new Date(now).toISOString()});
  }
  for(const date of conflict)quotes.delete(date);
  return [...quotes.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
async function updateFile(file,quotes){
  const current=JSON.parse(await fs.readFile(file,"utf8"));
  if(!Array.isArray(current)||current.length>2000)throw Error("Price cache is not a trusted array");
  const key=q=>q.origin+"/"+q.destination+"/"+q.date;
  const merged=new Map(current.map(q=>[key(q),q]));
  for(const q of quotes){const old=merged.get(key(q));if(!old||Date.parse(old.capturedAt)<=Date.parse(q.capturedAt))merged.set(key(q),q);}
  const tmp=path.join(path.dirname(file),".calendar-"+randomUUID());
  try{await fs.writeFile(tmp,JSON.stringify([...merged.values()],null,2)+"\n",{flag:"wx",mode:0o600});await fs.rename(tmp,file);}
  finally{await fs.rm(tmp,{force:true});}
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  const file=process.argv[2];if(!file)throw Error("Price cache path required");
  let raw=""; for await(const part of process.stdin){raw+=part;if(raw.length>24_000)throw Error("Payload too large");}
  const parsed=parseCalendarEvidence(JSON.parse(raw));
  if(!parsed.length){console.log(JSON.stringify({stored:0}));process.exit(0);}
  await updateFile(file,parsed);console.log(JSON.stringify({stored:parsed.length,route:parsed[0].destination,checkedAt:parsed[0].capturedAt}));
}
