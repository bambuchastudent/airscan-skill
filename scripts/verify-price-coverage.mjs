import assert from "node:assert/strict";
import {summarizePriceCoverage as summarize} from "./price-coverage.mjs";
const now=Date.parse("2026-12-13T17:15:00Z");
const routes=[{destination:"BIO",days:["2026-12-18","2026-12-18","2026-12-19"]},{destination:"PMI",days:["2026-12-18"]},{destination:"SVQ",days:["2026-12-18"]},{destination:"TFN",days:["2026-12-19"]}];
const quote=(destination,date,checkedAt,state="OFFERS",minimumCents=2800,origin="VLC")=>({destination,date,carrier:"Vueling",origin,checkedAt,state,minimumCents});
const data=[
quote("BIO","2026-12-18","2026-12-12T17:15:00Z"), // exactly 24h
quote("BIO","2026-12-19","2026-12-12T17:14:59Z"), // stale
quote("PMI","2026-12-18","2026-12-13T17:16:00Z"), // future does not qualify
quote("PMI","2026-12-18","2026-12-13T16:30:00Z","OFFERS",100,"BIO"), // wrong origin
quote("PMI","2026-12-18","2026-12-13T16:45:00Z","INDICATIVE",3300),
quote("SVQ","2026-12-18","2026-12-13T16:45:00Z","NO_OFFER",null),
quote("TFN","2026-12-18","2026-12-13T16:45:00Z"), // not a scheduled day
];
const [bio,pmi,svq,tfn]=summarize("VLC","2026-12-18","2026-12-19",routes,data,now);
assert.equal(bio.expectedDays,2);assert.equal(bio.quotedDays,1);assert.equal(bio.rows[1].state,"STALE");
assert.equal(pmi.fullyCovered,true);assert.equal(pmi.rows[0].minimumCents,3300);
assert.equal(svq.rows[0].state,"NO_OFFER_AT_CHECKED_SOURCE");assert.equal(svq.fullyCovered,false);
assert.equal(tfn.rows[0].state,"NOT_CHECKED");assert.equal(tfn.rows[0].minimumCents,null);
console.log("PASS exact date and route, 24-hour boundary, duplicate days, future evidence, one-source no-offer and unknown");
