function receiveSnapshot(onSnapshot, onError) {
  const AENA_ORIGIN = "https://www.aena.es";
  const parent = window.opener;
  if (!parent) { onError("Не удалось связаться с вкладкой Aena. Запусти закладку на табло ещё раз."); return; }
  let resolved = false;
  const cleanup = () => {
    if (resolved) return;
    resolved = true;
    window.removeEventListener("message", handler);
    clearTimeout(timeout);
  };
  const timeout = setTimeout(() => {
    if (!resolved) { cleanup(); onError("Снимок не получен. Попробуй снова или используй импорт JSON."); }
  }, 30000);
  const handler = (event) => {
    if (resolved) return;
    if (event.origin !== AENA_ORIGIN || event.source !== parent) return;
    if (!event.data || event.data.type !== "aena-snapshot" || event.data.marker !== "#aena-transfer") return;
    const payload = event.data.payload;
    if (!payload || payload.sourceUrl !== AENA_ORIGIN+"/es/infovuelos.html"
        || payload.origin !== "VLC" || payload.direction !== "DEPARTURES"
        || payload.coverage !== "POSITIVE_ONLY" || !Array.isArray(payload.dates)
        || payload.dates.length < 1 || payload.dates.length > 500) {
      cleanup();
      onError("Получен некорректный снимок Aena.");
      return;
    }
    let body;
    try { body=JSON.stringify(payload); }
    catch (_) { cleanup(); onError("Не удалось прочитать снимок Aena."); return; }
    cleanup();
    onSnapshot(body);
  };
  window.addEventListener("message", handler);
  parent.postMessage({ type: "aena-scanner-ready" }, AENA_ORIGIN);
}
