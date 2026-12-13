function sendSnapshot(snapshot, targetOrigin) {
  const AENA_ORIGIN = "https://www.aena.es";
  if (location.origin !== AENA_ORIGIN) { alert("Открой официальное табло Aena."); return; }
  try {
    const u = new URL(targetOrigin);
    if (u.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(u.hostname)) return;
    if (u.origin !== targetOrigin) return;
  } catch (_) { return; }
  const popup = window.open(targetOrigin + "/airscan-scan/index.html#aena-transfer", "_blank");
  if (!popup) { alert("Браузер заблокировал окно AirScan. Разреши открытие окна или используй импорт JSON."); return; }
  let closed = false;
  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener("message", handler);
    clearTimeout(timeout);
  };
  const timeout = setTimeout(() => {
    cleanup();
  }, 30000);
  const handler = (event) => {
    if (event.origin !== targetOrigin || event.source !== popup) return;
    if (event.data && event.data.type === "aena-scanner-ready") {
      cleanup();
      popup.postMessage({ type: "aena-snapshot", marker: "#aena-transfer", payload: snapshot }, targetOrigin);
    }
  };
  window.addEventListener("message", handler);
}
