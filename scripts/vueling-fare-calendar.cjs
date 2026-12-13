// scripts/vueling-fare-calendar.cjs
"use strict";

const CELL = /^\s*\*?\s*([A-Z]{3})\s*[-–—]\s*([A-Z]{3})\s*,\s*(\d{1,2})[/.](\d{1,2})[/.](\d{4})\s*:\s*desde\s*(\d+(?:[.,]\d{1,2})?)\s*(?:EUR|€)\s*\*?\s*$/iu;

function parseCalendar(document, {origin, destination, date, capturedAt}) {
  if (!/^[A-Z]{3}$/u.test(origin) || !/^[A-Z]{3}$/u.test(destination)
      || !/^\d{4}-\d{2}-\d{2}$/u.test(date)) return null;
  let amount = null;
  for (const el of document.querySelectorAll("[aria-label], button, td, li, span, div")) {
    const label = el.getAttribute("aria-label") ?? (el.childElementCount === 0 ? el.textContent : "");
    const m = CELL.exec(label);
    if (!m || m[1].toUpperCase() !== origin || m[2].toUpperCase() !== destination) continue;
    const day = m[5]+"-"+m[4].padStart(2,"0")+"-"+m[3].padStart(2,"0");
    if (day !== date) continue;
    const found = Number(m[6].replace(",","."));
    if (!Number.isFinite(found) || found <= 0) continue;
    // The same calendar cell can be rendered twice for different viewports.
    // Conflicting values need another verified fetch, not a guess.
    if (amount !== null && amount !== found) return null;
    amount = found;
  }
  return amount === null ? null : {kind:"ROUTE_DAY_FROM",origin,destination,date,
    amount,currency:"EUR",source:"VUELING_PUBLIC_CALENDAR",
    capturedAt:capturedAt ?? new Date().toISOString()};
}

module.exports = { parseCalendar };
