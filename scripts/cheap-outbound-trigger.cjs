'use strict';

const validAirport = x=>/^[A-Z]{3}$/.test(x??"");
const positive = x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const validFareKind = x=>x==="FLIGHT_FARE"||x==="ROUTE_DAY_FROM";
const validDate = x=>/^\d{4}-\d{2}-\d{2}$/.test(x??"")&&
  Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function planReturnSearch(outbound, { outboundCeiling, tripCeiling, minNights, maxNights, horizonEnd, returnAirports = [] } = {}) {
  if (!outbound || outbound.origin !== "VLC" || !validAirport(outbound.destination)
      || outbound.destination==="VLC" || !validDate(outbound.date) || !validDate(horizonEnd)
      || !validFareKind(outbound.kind) || outbound.currency!=="EUR" || !positive(outbound.amount)
      || !positive(outboundCeiling) || !positive(tripCeiling) || outbound.amount>outboundCeiling
      || !Number.isInteger(minNights) || !Number.isInteger(maxNights)
      || minNights<0 || maxNights<minNights || maxNights>366 || !Array.isArray(returnAirports)) return null;

  const remaining = Math.round(tripCeiling*100)-Math.round(outbound.amount*100);
  if (remaining<=0) return null;
  const dep = new Date(outbound.date);
  if (isNaN(dep.getTime())) return null;

  const earliest = new Date(dep.getTime() + minNights * 864e5);
  const latest = new Date(Math.min(dep.getTime() + maxNights * 864e5, new Date(horizonEnd).getTime()));
  if (earliest > latest) return null;

  const isExact = outbound.kind === 'FLIGHT_FARE';
  const dest = outbound.destination;
  const primary = { origin: dest, destination: 'VLC', earliest: earliest.toISOString().slice(0, 10), latest: latest.toISOString().slice(0, 10) };

  const fallbacks=[...new Set(returnAirports)].filter(a=>validAirport(a)&&a!==dest&&a!=="VLC")
    .map(a=>Object.freeze({origin:a,destination:"VLC",earliest:primary.earliest,latest:primary.latest}));
  return Object.freeze({outbound:Object.freeze({...outbound}), remaining:remaining/100,
    primary:Object.freeze(primary),fallbacks:Object.freeze(fallbacks), scope:isExact?"flight_quote":"indicative"});
}

function composeReturn(outbound,offers,plan) {
  if(!plan || !outbound || !Array.isArray(offers) ||
     ["origin","destination","date","amount","currency","kind"].some(k=>outbound[k]!==plan.outbound[k])) return null;
  const validFor = routes=>offers.filter(o=>o&&positive(o.amount)&&o.currency==="EUR"&&validFareKind(o.kind)
    && validDate(o.date) && Math.round(o.amount*100)<=Math.round(plan.remaining*100)
    && routes.some(r=>o.origin===r.origin&&o.destination===r.destination&&o.date>=r.earliest&&o.date<=r.latest));
  const primary=validFor([plan.primary]);
  const ranked=(primary.length?primary:validFor(plan.fallbacks)).sort((a,b)=>a.amount-b.amount||a.date.localeCompare(b.date)||a.origin.localeCompare(b.origin));
  if(!ranked.length)return null;
  const best=ranked[0], alternativeReturnAirport=best.origin!==plan.primary.origin;
  const scope=plan.scope==="indicative"||best.kind==="ROUTE_DAY_FROM"?"indicative":"flight_quotes";
  return Object.freeze({best:Object.freeze({...best}),
    fareSubtotal:(Math.round(outbound.amount*100)+Math.round(best.amount*100))/100,
    remaining:(Math.round(plan.remaining*100)-Math.round(best.amount*100))/100,
    scope,alternativeReturnAirport,requiresGroundTransferReview:alternativeReturnAirport,
    candidates:Object.freeze(ranked.map(o=>Object.freeze({...o})))});
}

module.exports = { planReturnSearch, composeReturn };
