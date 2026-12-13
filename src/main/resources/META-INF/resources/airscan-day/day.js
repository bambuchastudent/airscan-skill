// AirScan page logic — no dependencies, no innerHTML
(() => {
  const form = document.getElementById('date-form');
  const dayInput = document.getElementById('day');
  const report = document.getElementById('report');
  const directions = document.getElementById('directions');
  let abortCtrl = null;

  const { madridDay, matches } = window.AirScanDay;
  const today = madridDay();
  const filter = document.getElementById('direction-filter');
  let view = null;
  dayInput.value = today;

  // Fetch airports map (code → [lat, lng, label])
  let airportMap = {};
  const mapReady = fetch('../airscan-map/airports.json')
    .then(r => r.json())
    .then(data => { airportMap = data; })
    .catch(() => {});

  function shiftDay(delta) {
    const d = new Date((dayInput.value || today) + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + delta);
    dayInput.value = d.toISOString().slice(0, 10);
    runSearch();
  }

  document.getElementById('prev-day')?.addEventListener('click', () => shiftDay(-1));
  document.getElementById('next-day')?.addEventListener('click', () => shiftDay(1));

  function runSearch() {
    const date = dayInput.value;
    if (!date || !dayInput.validity.valid) return;

    // Cancel previous request to prevent stale overlapping responses
    if (abortCtrl) abortCtrl.abort();
    abortCtrl = new AbortController();
    const request = abortCtrl;

    view = null;
    report.textContent = 'Загружаю расписание…';
    directions.replaceChildren();

    const url = `/api/v1/routes/search?origin=VLC&from=${date}&to=${date}`;
    fetch(url, { signal: request.signal })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(async data => { await mapReady; if (abortCtrl === request) {
        view = { data, date };
        render(data, date);
      } })
      .catch(err => {
        if (err.name === 'AbortError' || abortCtrl !== request) return;
        report.textContent = 'Не удалось прочитать расписание из AirScan.';
      });
  }

  function render(data, date) {
    directions.replaceChildren();
    const destinations = data.destinations || [];

    // Filter non-empty, sort by label
    const entries = destinations
      .filter(d => d.confirmedDays && d.confirmedDays.length > 0)
      .map(d => ({
        ...d,
        label: (airportMap[d.destination]?.[2]) || d.destination
      }))
      .sort((a, b) => a.label.localeCompare(b.label));

    if (!entries.length) {
      report.textContent = data.dateCoverage === 'UNCOVERED'
        ? 'На эту дату расписание ещё не загружено. Попробуй другую дату.'
        : 'В загруженных данных нет подтверждённых вылетов на эту дату.';
      return;
    }
    const visible = entries.filter(entry => matches(entry, filter.value));

    const rows = entries.flatMap(e => e.confirmedDays);
    const latest = rows.map(r => r.source?.capturedAt).filter(Boolean).sort().at(-1);
    const stamp = latest ? new Intl.DateTimeFormat('ru', {timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}).format(new Date(latest)) : '';
    report.textContent = `Направлений: ${entries.length} · Номеров рейсов: ${rows.length}` + (stamp ? ' · Снимок: '+stamp : '') + (rows.some(r=>r.source?.stale)?' · Есть устаревшие данные.':'');
    if (filter.value.trim()) report.textContent += ` · Найдено: ${visible.length}`;
    if (!visible.length) {
      const p = document.createElement('p');
      p.textContent = 'Не нашёл такого направления в расписании на эту дату.';
      directions.appendChild(p);
    }
    visible.forEach(entry => {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = (entry.label === entry.destination ? entry.destination : `${entry.label} (${entry.destination})`) + ` · ${entry.confirmedDays.length}`;
      details.appendChild(summary);

      // Sort flights by departure time
      const flights = [...entry.confirmedDays].sort((a, b) =>
        (a.departureTime??"99:99").localeCompare(b.departureTime??"99:99") || (a.flightNumber??"").localeCompare(b.flightNumber??""));

      const ul = document.createElement('ul');
      flights.forEach(f => {
        const li = document.createElement('li');
        li.textContent = [f.departureTime ?? 'Время не указано', f.carrier, f.flightNumber].filter(Boolean).join(' · ');
        ul.appendChild(li);
      });
      details.appendChild(ul);
      const fares = document.createElement('a');
      fares.className='fare-link';
      fares.textContent='Сравнить цены по датам';
      fares.href='../airscan-fares/index.html?'+new URLSearchParams({ destination: entry.destination, focus: date, flex: '3' });
      details.appendChild(fares);
      directions.appendChild(details);
    });
  }

  // Event listeners
  form.addEventListener('submit', e => { e.preventDefault(); runSearch(); });
  dayInput.addEventListener('change', runSearch);
  filter.addEventListener('input', () => { if (view) render(view.data, view.date); });

  // Read ?day= from URL if present, else use today
  const params = new URLSearchParams(location.search);
  if (/^\d{4}-\d{2}-\d{2}$/.test(params.get('day')??'')) dayInput.value = params.get('day');
  if (!dayInput.value) dayInput.value = today;

  // Initial run
  runSearch();
})();
