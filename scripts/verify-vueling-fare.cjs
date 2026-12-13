"use strict";
const assert=require("node:assert/strict"),{JSDOM}=require("jsdom");
const {parseCalendar}=require("./vueling-fare-calendar.cjs");
const doc=new JSDOM(`<main>
 <button aria-label="VLC–BIO, 16/12/2026: Desde 61EUR">16</button>
 <button aria-label="* VLC–BIO, 17/12/2026: Desde 40EUR">17</button>
 <button aria-label="VLC - BIO, 18/12/2026: Desde 41,50 €">18</button>
 <button aria-label="BIO–VLC, 17/12/2026: Desde 9EUR">17</button>
 <button aria-label="VLC–BIO, 19/12/2026: Buscar ofertas">19</button>
 </main>`).window.document;
const expected={origin:"VLC",destination:"BIO",date:"2026-12-17",capturedAt:"2026-12-13T16:05:00.000Z"};
assert.deepEqual(parseCalendar(doc,expected),{kind:"ROUTE_DAY_FROM",...expected,amount:40,currency:"EUR",source:"VUELING_PUBLIC_CALENDAR"});
assert.equal(parseCalendar(doc,{...expected,date:"2026-12-18"}).amount,41.5);
assert.equal(parseCalendar(doc,{...expected,date:"2026-12-19"}),null);
assert.equal(parseCalendar(doc,{...expected,destination:"TFN"}),null);
const group=doc.createElement("section");group.textContent="";group.innerHTML="<span>VLC–BIO, 20/12/2026:</span><span>Desde 12EUR</span>";
doc.body.append(group);
assert.equal(parseCalendar(doc,{...expected,date:"2026-12-20"}),null);
const clash=doc.createElement("span");clash.textContent="VLC–BIO, 17/12/2026: Desde 55EUR";doc.body.append(clash);
assert.equal(parseCalendar(doc,expected),null);
console.log("PASS Vueling: precise route and date; route-level only; null for absent or conflicting prices.");
