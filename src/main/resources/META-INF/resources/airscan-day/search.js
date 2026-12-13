window.AirScanDay = (() => {
  const normalize = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const aliases = {
    BIO: ["bilbao"], TFN: ["tenerife"], TFS: ["tenerife south"], IBZ: ["ibiza"],
    CDG: ["paris charles de gaulle"], ORY: ["paris orly"], MAD: ["madrid"],
    LHR: ["london heathrow"], LGW: ["london gatwick"], STN: ["london stansted"],
    LTN: ["london luton"], AMS: ["amsterdam"]
  };
  const cyrillicAliases = {
    MAD: ["мадрид"], CDG: ["парис"], ORY: ["парис орли"], IBZ: ["ибиса", "ибица"],
    LHR: ["лондон хитроу"], LGW: ["лондон гатвик"], STN: ["лондон станстед"],
    LTN: ["лондон лутон"], AMS: ["амстердам"], BIO: ["бильбао", "бельбао"],
    TFN: ["тенерифе"], TFS: ["тенерифе юг"]
  };

  function matches(entry, query) {
    if (!query || !query.trim()) return true;
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    const label = normalize(entry.label || "");
    const dest = normalize(entry.destination || "");
    return tokens.every(token => {
      if (label.includes(token) || dest.includes(token)) return true;
      const iata = entry.destination?.toUpperCase();
      const aliasList = [...(aliases[iata] || []), ...(cyrillicAliases[iata] || [])];
      return aliasList.some(alias => normalize(alias).includes(token));
    });
  }

  function madridDay(date = new Date()) {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Madrid",
      year: "numeric", month: "2-digit", day: "2-digit"
    });
    const parts = fmt.formatToParts(date);
    const y = parts.find(p => p.type === "year").value;
    const m = parts.find(p => p.type === "month").value;
    const d = parts.find(p => p.type === "day").value;
    return `${y}-${m}-${d}`;
  }

  return { matches, madridDay };
})();
