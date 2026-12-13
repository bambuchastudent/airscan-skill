// scripts/aena-airport-catalog.cjs
const ALLOWED = {
  BIO: "https://www.aena.es/en/bilbao/airlines-and-destinations/airport-destinations.html"
};

function parseAirportCatalog(document, { origin, sourceUrl, capturedAt }) {
  if (origin !== "BIO") throw new Error("Only BIO supported");
  if (sourceUrl !== ALLOWED[origin]) throw new Error("URL not in allowlist");

  const h1 = document.querySelector("main h1");
  if (!h1 || !h1.textContent.includes("Bilbao Airport destinations"))
    throw new Error("Unexpected h1");

  const match = document.body.textContent.match(
    /Bilbao Airport has a total of (\d+) destinations served by (\d+) airlines/
  );
  if (!match) throw new Error("Summary paragraph not found");
  const advertised = { destinations: +match[1], airlines: +match[2] };

  const cells = document.querySelectorAll("main ul.inner[role=row] > li[role=cell] > span.title");
  const seen = new Set();
  const destinations = [];
  for (const el of cells) {
    const raw = el.textContent.trim();
    const m = raw.match(/^(.+?)\s*\(([A-Z]{3})\)\s*$/);
    if (!m) continue;
    const dest = m[2];
    if (dest===origin || seen.has(dest)) throw new Error("Ambiguous destination row");
    seen.add(dest); destinations.push({ destination: dest });
  }

  if (!destinations.length) throw new Error("Empty destination list");
  if (destinations.length !== advertised.destinations)
    throw new Error(`Mismatch: parsed ${destinations.length} vs advertised ${advertised.destinations}`);

  return { kind: "AIRPORT_TOPOLOGY", origin, capturedAt, sourceUrl, advertised, destinations };
}

module.exports = { parseAirportCatalog };
