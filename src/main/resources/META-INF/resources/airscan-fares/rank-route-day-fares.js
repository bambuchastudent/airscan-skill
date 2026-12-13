'use strict';

function rankFares(quotes, { origin, destination, from, to, allowedDates, limit = 5 } = {}) {
  if (!Array.isArray(quotes) || typeof origin !== 'string' || typeof destination !== 'string') return [];
  if (typeof from !== 'string' || typeof to !== 'string') return [];
  if (!Number.isInteger(limit) || limit < 1 || limit > 14) return [];

  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRe.test(from) || !dateRe.test(to)) return [];

  const allowedSet = Array.isArray(allowedDates)
    ? new Set(allowedDates.filter(d => dateRe.test(d)))
    : null;

  const best = new Map();

  for (const q of quotes) {
    if (!q || q.kind !== 'ROUTE_DAY_FROM') continue;
    if (q.origin !== origin || q.destination !== destination) continue;
    if (q.currency !== 'EUR') continue;
    if (typeof q.date !== 'string' || !dateRe.test(q.date)) continue;
    if (q.date < from || q.date > to) continue;
    if (allowedSet && !allowedSet.has(q.date)) continue;
    if (typeof q.amount !== 'number' || q.amount <= 0 || !Number.isFinite(q.amount)) continue;
    if (typeof q.source !== 'string' || typeof q.capturedAt !== 'string' || !Number.isFinite(Date.parse(q.capturedAt))) continue;

    const prev = best.get(q.date);
    if (!prev || q.amount < prev.amount ||
        (q.amount === prev.amount && q.capturedAt > prev.capturedAt)) {
      best.set(q.date, {
        date: q.date,
        amount: q.amount,
        currency: 'EUR',
        source: q.source,
        capturedAt: q.capturedAt
      });
    }
  }

  return [...best.values()]
    .sort((a, b) => a.amount - b.amount || a.date.localeCompare(b.date))
    .slice(0, limit);
}

if (typeof module !== 'undefined') module.exports = {rankFares};
