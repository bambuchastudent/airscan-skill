# AirScan localhost prototype: Valencia airport

This prototype is **local only**. It needs Java 25, the Maven Wrapper, a Firestore emulator and a
manually saved HTML capture from [Aena's Valencia catalog](https://www.aena.es/en/valencia/airlines-destinations/airport-destinations.html).
Follow [the manual export procedure](aena-manual-import.md); do not add captures, SQLite databases,
tokens or archive directories to git. No external service is contacted by the catalog/date importer
except the localhost control plane. The map has no tiles, trackers or remote runtime assets.

## Start

In terminal 1, start the Firestore emulator (Google Cloud CLI plus its emulator component):

```bash
gcloud emulators firestore start --database-mode=firestore-native --host-port=127.0.0.1:8089
```

In terminal 2, from the repository root:

```bash
export AIRSCAN_TEST_PROJECT_ID=demo-airscan FIRESTORE_EMULATOR_HOST=127.0.0.1:8089
export AIRSCAN_POC_ARCHIVE_DIR="$(mktemp -d)"
export AIRSCAN_POC_WORKERS_FILE="$(mktemp)"
printf 'local-worker=%s\n' "$(openssl rand -hex 24)" > "$AIRSCAN_POC_WORKERS_FILE"
./mvnw -B -ntp -DskipTests package
java -Dquarkus.http.host=127.0.0.1 -jar target/quarkus-app/quarkus-run.jar
```

In terminal 3, export the absolute path printed by `echo "$AIRSCAN_POC_WORKERS_FILE"` in terminal 2.
Prepare worker classpath, then run a manual import:

```bash
export AIRSCAN_POC_WORKERS_FILE=/absolute/path/from/terminal/2
export AIRSCAN_WORKER_TOKEN="$(cut -d= -f2 < "$AIRSCAN_POC_WORKERS_FILE")"
./mvnw -B -ntp -f worker/pom.xml -DskipTests package dependency:copy-dependencies
WORKER_CP='worker/target/classes:worker/target/dependency/*'
OUTBOX="$(mktemp -d)/vlc.sqlite"
java -cp "$WORKER_CP" dev.airscan.worker.VlcManualWorker topology \
  http://127.0.0.1:8080 "$OUTBOX" /path/to/saved-aena.html 2026-12-13T12:26:32Z
```

Use the **actual** capture time, not the example time. Only a complete reconciled catalog is accepted.
If acknowledgement was lost, replay the identical outbox payload with the job, lease and batch IDs
printed by the first attempt:

```bash
java -cp "$WORKER_CP" dev.airscan.worker.VlcManualWorker resume \
  http://127.0.0.1:8080 "$OUTBOX" JOB_ID LEASE_ID BATCH_ID
```

## Positive dates and map

The initial date adapter is intentionally limited to manually observed Ryanair VLC–POZ dates.
The provider's [route page](https://www.ryanair.com/ie/en/flights/flights-from-valencia-vlc-to-poznan)
showed 17 December 2026, observed 13 December. This is a source-specific positive observation, not a
guarantee of availability, a price, or claim about dates with no observation. To reproduce this old
observation for testing, create a local JSON file containing:

```json
{"sourceUrl":"https://www.ryanair.com/ie/en/flights/flights-from-valencia-vlc-to-poznan","dates":[{"destination":"POZ","carrier":"RYR","date":"2026-12-17"}]}
```

```bash
java -cp "$WORKER_CP" dev.airscan.worker.VlcManualWorker dates \
  http://127.0.0.1:8080 "$OUTBOX" /path/to/positive-dates.json 2026-12-13T12:41:00Z
curl 'http://127.0.0.1:8080/api/v1/routes?origin=VLC'
curl 'http://127.0.0.1:8080/api/v1/routes/search?origin=VLC&from=2026-12-17&to=2026-12-17'
```

Open [the local map](http://127.0.0.1:8080/airscan-map/index.html). Select 17 December on both ends
to see the observed POZ day. The other routes stay visible as unknown. Try 18 December to see
`UNCOVERED`, not “no flights”. Data age is shown separately. Map lines are illustrative, not flight
tracks. Location data is [OurAirports public domain](https://ourairports.com/data/), regional IATA
subset (source SHA-256 `64efa8612eb5b762d6e51554ed81c185be28513ece439704f20fc7a14e2feb9a`);
land is simplified/projected [Natural Earth 1:110m public-domain land](https://www.naturalearthdata.com/about/terms-of-use/)
(source SHA-256 `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9`).

On mobile and desktop, the searchable destination list is directly below the map. Selecting a
destination highlights its line and displays its status. The list still works if map assets fail.
To check the selector with synthetic fixture data, make jsdom 26 available on Node's module path and run
`node scripts/verify-route-map.cjs`.

## Import real Aena schedule dates

1. Open [Infovuelos](https://www.aena.es/es/infovuelos.html), choose **Salidas** from
   **Valencia**, set the date range, and press **Buscar**. Check the direction/date range on
   the results. Click **Ver más** manually if you want to include more result rows.
2. Run the contents of `scripts/export-aena-infovuelos.js` in the browser developer console
   while on the Spanish Infovuelos results page. Save the generated JSON locally; do not commit it.
   The script only reads loaded DOM rows and does not request additional results.
3. With the local worker credentials from the start instructions and the worker built:

   ```bash
   java -cp 'worker/target/classes:worker/target/dependency/*' \
     dev.airscan.worker.VlcManualWorker infovuelos \
     http://127.0.0.1:8080 /local/path/vlc.sqlite /local/path/airscan-infovuelos.json
   ```

4. Refresh the map and set the search dates. The list shows the source-listed airline for
   each observed date and, separately, airlines in the route catalog. Optional **Только с
   рейсами в расписании** filters the map and list.

Infovuelos has a short (up to 14 days) horizon; missing/unloaded/filtered/cancelled rows do not
prove no flights. The importer takes up to 500 distinct positive route/date/carrier observations per
export; split a larger import into narrower date ranges. An airline listed alongside a codeshare is
not necessarily the operating carrier. The map shows schedules, not seats, quotes, or prices.

## Search by city without the map

Open [AirScan's schedule search](http://127.0.0.1:8080/airscan-scan/index.html).
Enter **Bilbao** or **BIO**, select an inclusive date interval, and click **Найти рейсы**.
The same route API supports narrowing the result by destination=BIO; the map remains a
general catalog overview. Days without evidence are shown as unknown. Departure times are
local, and separate codeshare numbers are listings, not distinct physical flights.
The live smoke example used a private Aena export for Dec 14–20; nothing is fetched in the background.

## Optional automatic Cirium Sky schedules

The [Cirium Sky route departures API](https://developer.cirium.com/apis/cirium-sky-api/schedules)
requires **Contract** entitlement for this endpoint. Do not start a subscription on behalf of the user
or assume a trial includes this route query. With an entitled token in your local server environment,
enable AIRSCAN_CIRIUM_ENABLED=true and supply AIRSCAN_CIRIUM_TOKEN. Set the token from a local
secret manager or a hidden terminal prompt, never in a chat, URL, source file, or Git commit.
For a macOS zsh session, enter the token locally using:

    read -rs 'CIRIUM_SECRET?Cirium token: '
    export AIRSCAN_CIRIUM_TOKEN="$CIRIUM_SECRET"
    unset CIRIUM_SECRET
    export AIRSCAN_CIRIUM_ENABLED=true

Start the local server with that environment on 127.0.0.1. On explicit **Найти рейсы**, the
scanner will check one VLC route for up to seven upcoming dates via the fixed provider origin.
Opening or sharing an example URL triggers only local reads. Limits: one active search, 14
provider attempts per minute, and no durable provider cache. Server response flags distinguish
credential/entitlement, throttling, unknown/unchecked dates, and partial retrieval. Existing
imports stay available on failure or when Cirium is off. No ticket prices or fares are requested.
Real account authorization is a separate OpenSpec acceptance gate.

## Automatic schedules with a free Basic key

The active live provider for the scanner is [AeroDataBox on RapidAPI Basic](https://rapidapi.com/aedbx-aedbx/api/aerodatabox/pricing).
Do not upgrade the marketplace plan. Basic has a hard 400-unit monthly quota; the airport FIDS
endpoint costs two units per 12-hour window. A seven-day VLC interval costs at most 28 units on
cold cache, and the same windows are reused across destination searches for ten minutes. The
local rolling 32-day ledger stops this instance after 180 attempts (360 units); do not delete it
or share the API key with unrelated tools if expecting this bound to control overall usage.

Set AIRSCAN_AERODATABOX_ENABLED=true, AIRSCAN_AERODATABOX_KEY (from your local secret manager
or hidden terminal prompt), and AIRSCAN_AERODATABOX_QUOTA_FILE to a new persistent file path in
a private AirScan directory. Start the server on localhost. No key is placed in Git, logs,
the app's web page or URLs. Older Cirium instructions above apply only to the earlier experimental
adapter and no longer enable scanning. Provider date/airport coverage varies; missing data are
not proof that no flights operate. Currently there are no prices, seat requests or checkout actions.

## Import Aena from the scanner (current route)

With AIRSCAN_AENA_LOCAL_IMPORT_ENABLED=true on the local Mac server, open
[the scanner](http://127.0.0.1:8080/airscan-scan/index.html), expand **Импортировать
расписание Aena**, choose an Infovuelos JSON file saved by the existing exporter, and
click **Импортировать**. No API key, browser-held worker credential, or terminal step
is needed for importing that file. AirScan checks the source metadata, dated rows and
load fraction, then refreshes the selected route. Upload the same file again if the
emulator was reset and it is not in the currently loaded data.

This section documents the manual fallback. The Mac can also refresh from the
public form through the daily runner described below. Old live-provider settings
are not used by the scanner. Empty dates remain unknown.


### Без ручного файла

В AirScan открой «Импортировать расписание Aena» и один раз перетащи
«Передать рейсы в AirScan» в панель закладок. На испанском табло Aena
укажи вылеты из Valencia, выставь даты и нажми Buscar. Когда загрузятся
нужные строки, нажми закладку и подтверди импорт в открывшемся AirScan.
Если браузер не разрешит открыть локальное окно, остаётся импорт JSON.

### Views on the Mac

The map is the main passenger screen: date, quick city/IATA search, map controls, expandable flights, flexible calendar prices and onward airports. The simpler day page remains available as a direct URL.

- http://127.0.0.1:19480/airscan-map/index.html?day=2026-12-17 — click a route line for dated flights and available indicative fares, or an airport point for onward destinations.
- http://127.0.0.1:19480/airscan-day/index.html — date → observed destinations → detailed flights.
- http://127.0.0.1:19480/airscan-fares/index.html?destination=BIO&focus=2026-12-17&flex=3 — saved route/day calendar prices, ranked in the date window; never a live flight quote.
- http://127.0.0.1:19480/airscan-airports/index.html?origin=VLC — topology only, pivot to BIO for its independent catalog.

The UI reads the same loopback emulator as the importer. `scripts/run-aena-daily.sh` updates via the public form and logs browser load, parse/import and post-import verification separately. The first scheduled live run is pending; a stored full-run replay was tested without duplicate writes.

## Read-only API for a quick flight digest

Use the existing local database first. This request does not trigger a scan or need Qwen, an airline account, or an API key:

```bash
BASE=http://127.0.0.1:19480
curl -fsS "$BASE/api/v1/routes/search?origin=VLC&from=2026-12-17&to=2026-12-17&destination=BIO"
```

- `origin=VLC` is the only supported origin for scheduled departures in this prototype. Dates are inclusive; omit `destination` for all directions. Use three-letter uppercase IATA codes.
- Read each destination's `confirmedDays` for observed flight numbers, scheduled local departure times, carriers, and `source.capturedAt`. Sort by date and departure time for display. Codeshares can have separate rows; don't count rows as distinct aircraft departures.
- Report `dateCoverage` separately from `topologyCoverage`. An empty `confirmedDays` with `availability=UNKNOWN` means unconfirmed, not no flights. Observations describe the published schedule, not current seat availability.
- For optional prices, call `/api/v1/fares/indicative` with the same four parameters (up to 14 dates). Label `quotes` as cached route/date “from” prices, with their capture time. No quote is not zero; a quote is not a live or per-flight price.
- For onward destinations only, use `/api/v1/airport-catalog?origin=BIO`; it does not confirm departures by date. `NOT_LOADED` is not an empty route network.

Smoke check on the running Mac, 2026-12-13: Dec 17 VLC→BIO returned six published flight-number rows across four time slots in 93 ms. Dec 16 VLC→IBZ returned in 49 ms. Dec 27 VLC→BIO returned `UNCOVERED` / `UNKNOWN` rather than a no-flights claim. These are local response timings, not a service-level guarantee. If the Mac is unreachable, report that rather than substituting unverified data.

## Private web replica

The phone preview runs on a private Sites Worker. It does **not** run Java, the Firestore emulator or Chrome. Java remains authoritative on the Mac. The collector writes locally; the verified exporter then writes one complete 14-day window to cloud storage over outbound HTTPS. No inbound port or tunnel to the Mac is needed. The website continues reading its last successful window when the Mac is asleep or disconnected. It shows the data timestamp, never guesses coverage, and does not publish private archive content.

The hosted API mirrors the read-only route, date, onward and indicative-fare endpoints described above. Writes require both private service access and a separately configured synchronization key. A failed or partial capture never replaces the previous cloud window. The full window observed on 13 December contained **2,205 current displayed observations** across 13–26 December, after three exact unknown-carrier fallbacks were suppressed; older local observations were not copied nor deleted. Today's Aena list can be rolling rather than a full historical day. Live booking prices and seat availability are not part of this deployment.
