# Aena horizon, date view, and first fare adapter

The official calendar exposed Dec 13–26 inclusive; Dec 27 was disabled. The public departure view loaded all 2,213 displayed rows, through ordinary pagination, in 109.054 seconds. After two duplicate observations were collapsed, 2,211 observations remained, including 25 with carrier unlisted. Qwen's independent audit verified all 2,211 against the new AirScan date read endpoint. Day results include positive dated Aena observations missing from the static Aena route topology; the map/catalog endpoint is unchanged. The refresh test verified a newer capture was served after import and repeating exactly the same bytes did not add records.

Mac date view: http://127.0.0.1:19480/airscan-day/index.html?day=2026-12-17. It reads the same local dataset as the established server. Tested day selection, expand on IBZ, TFN departure times, next day, and no fabricated empty dates. The daily shell runner and its 14-date replay passed without any write duplication; first daily live execution is pending.

Qwen authored the Vueling route/day calendar parser. Fixtures verify exact route/date and honest handling of missing and conflicting fares. It is not a flight-specific fare. Direct access on the Mac returned HTTP 403; no bypass or paid/partner API was used, and prices have not been enabled in the UI.

The local fare comparison page ranks recorded Vueling route/day indications only for dates with observations in AirScan. Tested BIO with 17 December ±3 (14–20): EUR 23 on 20 Dec, EUR 26 on 19 Dec, EUR 40 on 17 Dec. The underlying private cache is not committed; there is no live fare feed.
