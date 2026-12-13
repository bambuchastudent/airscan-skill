/* User-initiated export of already rendered Infovuelos departure results. No requests. */
(function (deliver) {
  const clean = value => String(value ?? "").replace(/\s+/gu, " ").trim();
  const iso = value => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(clean(value));
    if (!m) throw Error("Не удалось распознать дату на табло.");
    const result = m[3] + "-" + m[2] + "-" + m[1];
    if (new Date(result + "T00:00:00Z").toISOString().slice(0, 10) !== result) {
      throw Error("Некорректная дата на табло.");
    }
    return result;
  };
  function collect(doc, currentUrl, now = new Date()) {
    const url = new URL(currentUrl);
    const origin = clean(doc.getElementById("Salidasen la red Aena:")?.value);
    if (url.origin !== "https://www.aena.es" || url.pathname !== "/es/infovuelos.html"
        || !/^(?:VLC|Val[eèé]ncia(?:\s*\(\s*VLC\s*\))?)$/iu.test(origin)) {
      throw Error("Открой испанскую версию Aena Infovuelos и выполни поиск вылетов из Valencia.");
    }
    const match = /^(\d+) vuelos con las características buscadas Desde (\d{2}\/\d{2}\/\d{4}) hasta (\d{2}\/\d{2}\/\d{4})/u
      .exec(clean(doc.querySelector("#infovuelos-info")?.textContent));
    const lists = doc.querySelectorAll(".listado");
    if (!match || lists.length === 0) throw Error("Результаты Aena ещё не загружены.");
    const from = iso(match[2]), to = iso(match[3]);
    const input = clean(doc.getElementById("fecha")?.value);
    if (input !== match[2] + " - " + match[3] || from > to) {
      throw Error("После изменения дат нажми Buscar и дождись новой таблицы.");
    }
    const dates = new Map();
    let renderedRows = 0, skippedRows = 0, collapsedRows = 0;
    for (const list of lists) {
      let day = "";
      for (const element of list.children) {
        if (element.matches(".day.separador")) {
          day = iso(element.textContent);
          continue;
        }
        if (!element.matches(".fila")) continue;
        const row = element.querySelector(".desktop .linea.micro") || element.querySelector(".linea.mobile.micro");
        if (!row || !day || day < from || day > to) throw Error("Структура расписания Aena изменилась.");
        renderedRows++;
        const destination = /\(([A-Z]{3})\)$/u.exec(clean(row.querySelector(".origen-destino")?.textContent))?.[1];
        const displayedCarrier = clean(row.querySelector(".comp img")?.alt) || clean(row.querySelector(".comp")?.textContent);
        const carrier = !displayedCarrier || /^[–—-]+$/u.test(displayedCarrier) ? "Не указана" : displayedCarrier;
        const flight = clean(row.querySelector(".vuelo")?.textContent).replace(/\s+/gu,"");
        const time = clean(row.querySelector(".hora span")?.textContent || row.querySelector(".hsalida span")?.textContent);
        const status = clean(row.querySelector(".estadovuelo")?.textContent);
        if (!destination || destination === "VLC"
            || !/^[A-Z0-9]{2,3}\s*\d{1,5}[A-Z]?$/u.test(flight)
            || !/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(time)
            || /cancel|anulad/u.test(status.toLowerCase())) {
          skippedRows++;
          continue;
        }
        const identity=destination + ":" + day + ":" + carrier.toUpperCase() + ":" + flight;
        if (dates.has(identity)) collapsedRows++;
        else dates.set(identity, {destination, carrier, date:day, flightNumber:flight, departureTime:time});
      }
    }
    const reportedRows = Number(match[1]);
    if (renderedRows > reportedRows || dates.size === 0 || dates.size > 500) {
      throw Error("Нет пригодных строк или выборка слишком большая. Проверь фильтр либо сократи диапазон.");
    }
    return {sourceUrl:"https://www.aena.es/es/infovuelos.html", origin:"VLC",direction:"DEPARTURES",
      capturedAt:now.toISOString(),from,to,coverage:"POSITIVE_ONLY",reportedRows,renderedRows,skippedRows,collapsedRows,dates:[...dates.values()]};
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = collect;
    return;
  }
  if (deliver) {
    try { deliver(collect(document, location.href)); }
    catch (error) { alert(error.message); }
    return;
  }
  const exportData = collect(document, location.href);
  const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(exportData,null,2)],{type:"application/json"}));
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = "airscan-infovuelos-" + exportData.from + ".json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
  console.info("AirScan: " + exportData.renderedRows + "/" + exportData.reportedRows
    + " строк табло; " + exportData.dates.length + " наблюдений, пропущено строк: "
    + exportData.skippedRows + ", объединено повторов: " + exportData.collapsedRows + ".");
  if (exportData.renderedRows < exportData.reportedRows) {
    console.warn("AirScan: выгрузка неполная. Пропуски не означают, что рейсов нет.");
  }
}(/* AIRSCAN_DELIVERY */));
