# Tasks

## 0. VLC Route/Date Discovery POC milestone

### RT-1 — airport-wide contracts, source research, fixtures

- [x] 0.1 Define canonical airport, carrier, direct-route, source/scan and route-evidence contracts for all advertised direct routes from VLC. Canonical route identity must not depend on carrier or scan timestamp; test invariants.
- [x] 0.2 Define a topology provider and a **separate** date-availability observation provider, each with typed failures and provenance.
- [x] 0.3 Validate the public **Aena VLC airport-wide destination catalog** and document a reproducible **user-initiated rendered-DOM save/export → local file** capture workflow, observation provenance, completeness/freshness limits and local-use/legal restrictions. No unattended HTTP fetch, crawler authorization letter or recurring schedule is required for RT-1. Do not substitute Ryanair.
- [x] 0.4 Implement a manual one-shot Java file importer; verify it against a **minimal genuine source-native Aena rendered-DOM fixture** with offline tests, source candidate reconciliation, duplicates, malformed/missing IATA, multiple/unknown listed carriers, completeness diagnostics and atomic published-snapshot preservation. Do not commit full restricted HTML; a synthetic HTML mock alone is insufficient.
- [x] 0.5 Design local topology endpoint plus inclusive date-range query with explicit CONFIRMED versus UNKNOWN/UNCOVERED semantics. Research date sources without prematurely choosing a single-airline solution.

**RT-1 review checkpoint (2026-12-13):** [local Qwen review](../../../docs/reviews/add-route-topology/2026-12-13-qwen-rt1-review.md) of `cf72455` returned `READY_WITH_FOLLOWUPS`. Real-capture reconciliation passed locally; follow-up: [exact-head CI passed](https://github.com/bambuchastudent/airscan-skill/actions/runs/49110283899), and a fresh local Qwen review examined the genuine private excerpt plus independently recomputed route/carrier reconciliation and returned PASS. 0.3/0.4 are technically accepted for the local POC; PR #8 remains draft and no Aena DOM is published.

### RT-2 — real airport-wide VLC topology

- [x] 0.6 Implement and execute one official airport-wide VLC topology source adapter (Aena if validated); do not hardcode current destination count.
- [x] 0.7 Ingest VLC route/evidence observations through existing authenticated worker, SQLite outbox and central idempotent control-plane submission; no worker direct Firestore writes.
- [x] 0.8 Implement local `VLC` known-direct-route catalog REST query with carrier/source/scan/freshness provenance.
- [x] 0.9 Clean-store local/emulated E2E, retry dedup and live smoke; compare stored route set with captured official source snapshot and explain every omission.
- [ ] 0.10 Publish RT-2 evidence and request independent topology gate review before dated provider integration.

### RT-3 — date availability over the VLC catalog

- [x] 0.11 Select/verify dated source path(s) with lawful low-volume access, coverage and freshness boundaries; no airline source can silently stand for the full airport.
- [x] 0.12 Implement positive dated availability observations linked to canonical VLC routes and source/scan, using the accepted worker/control-plane path.
- [x] 0.13 Implement inclusive date-range query with CONFIRMED dates and UNKNOWN/UNCOVERED, stale, failed-source states; no false global negatives.
- [x] 0.14 Verify local E2E, offline fixture tests and timestamped live smoke; document covered/uncovered proportion of known VLC catalog and user-facing limitations.
- [ ] 0.15 Produce reproducible local instructions and evidence; independent **PASS / VLC ROUTE-DATE POC COMPLETE** required before cloud deployment.

### RT-4 — local prototype map

- [ ] 0.16 Add a localhost browser page that consumes the same REST catalog and inclusive date query, plots VLC and its destinations using attributed public-domain coordinates, and distinguishes confirmed dates from no data. Verify the browser joins coordinates, changes interval, and keeps unknown destinations visible without claiming no flights.
- [x] 0.17 Put a searchable destination selector below the map; test selection on desktop/mobile and the list fallback when geometry cannot load.
- [x] 0.18 Import explicitly loaded VLC departure observations from the Infovuelos browser view; retain provenance and never infer no flights from partial data.
- [x] 0.19 Show source-listed airline names and distinguish date evidence from the topology carrier catalog on the map.
- [x] 0.20 Fix Infovuelos export for multiple date containers and preserve optional number/time; verify a real multi-day departure result.
- [x] 0.21 Provide an independent city/IATA and date schedule search in the same AirScan server; add a browser acceptance check for Bilbao and the selected week.
- [x] 0.22 Implement opt-in live route schedules using the published Cirium Sky contract, with safe local fallback and deterministic simulated-provider tests.
- [ ] 0.23 Cirium live validation deferred; free-provider tasks 0.24–0.25 supersede this for scanner acceptance.
- [x] 0.24 Replace active schedule provider with opt-in AeroDataBox Basic; verify airport-window reuse, quota persistence and graceful fallback with a loopback fixture.
- [ ] 0.25 Verify actual Valencia FIDS schedule coverage with a RapidAPI Basic key; no paid plan or account creation assumed.
- [x] 0.26 Make Aena the scanner source and support loopback import of a user-selected Infovuelos export without terminal or API key.






Proof for 0.6–0.9 and 0.11–0.14: [local POC evidence](../../../docs/agent/iterations/2026-12-13T1250Z-vlc-route-date-map.md). Selector passed DOM and Chromium at 390 and 1366 px; physical-device verification and the RT-2/RT-3 review gates remain open.

- [x] 0.27 Implement user-triggered transfer from the official Aena origin to the loopback scanner without a file; verify origin/window checks and explicit confirmation via a synthetic Chromium fixture and the real staging API.
- [ ] 0.28 Verify the installed bookmarklet from an actual Infovuelos tab in the user browser.

- [x] 0.29 Prove VLC to BIO with live standard-form browser collection and at least two departure times from initially empty local AirScan storage.
- [ ] 0.30 Wire the bounded collector to explicit scanner refresh with freshness, partial coverage and source errors visible; keep search model-free.

- [x] 0.31 Reconcile the complete published VLC day table for 2026-12-16 with parsed data and local search; review excluded rows independently.
- [ ] 0.32 Decide how to expose rows whose operator is missing, without inventing a carrier or implying a route has no flights.

- [x] 0.33 Read a day in AirScan, list observed destinations, and expand to time/carrier/flight number; verify 16 December (IBZ/TFN), 17 December (new GHV), and empty 27 December.
- [x] 0.34 Import the published 13–26 Dec window and make observed-only routes searchable on their own dates without altering topology. Reconcile all parsed rows and prove newer imports and idempotent replay.
- [x] 0.35 Keep dated rows with no named carrier as unknown-carrier observations. Qwen independently matched 2,211/2,211 rows after deduplication.
- [x] 0.36 Prototype the Vueling route/date indicative calendar parser after the schedule gate; require exact route/date, source and read timestamp; test mismatch/conflict/empty cases, without paid or restricted partner APIs.
- [ ] 0.37 Verify regular live Vueling collection and wire into the date UI. Direct HTTP returned 403; leave disabled if not available via ordinary authorised use.
- [ ] 0.38 Exact-flight price needs an identifiably matching airline offer; never label a route/day fare as a specific-flight price.
- [x] 0.39 Save and test replay path of the daily 08:00 Europe/Madrid refresh, with source errors preserving earlier data. First scheduled live execution to verify.

- [x] 0.40 Cheapest dates: select observed destination and date interval or an anchor date with ± days; rank at most five verified route/day minima; confirm Dec 17 ±3 cannot return Dec 26; show snapshot time and official link; verified on running Mac screen.

- [ ] 0.41 Distinguish an authoritative complete day from rolling/current or partial captures before replacing disappeared services; never delete from partial evidence.
- [x] 0.42 Document and smoke-test the read-only local digest contract: inclusive dates, optional destination, observed departures with capture time, unknown/partial coverage, and the separately labelled indicative fare and onward-catalog APIs. See [the digest quickstart](../../../docs/vlc-local-prototype.md#read-only-api-for-a-quick-flight-digest).
- [x] 0.43 Make the day page the default flow: date, city/IATA filter and expandable rows; keep map and indicative calendar linked; verify Bilbao and Ibiza on the running API.
- [x] 0.44 Publish an owner-only web read replica with map, timestamp and all 14 dates from a single verified AirScan collection; prove cloud read-back, unknown coverage, indicative fare separation, and rejection of unauthenticated writes.
- [ ] 0.45 Verify the first scheduled end-to-end synchronization, including failed capture retention and cross-month date windows.
- [x] 0.46 Consolidate the passenger flow into one map-first page: date and quick city search, touch and keyboard map camera, explicit overlap choices, dated flights, flexible cached fares and onward destinations inline. Test at 390px and 1366px in Chromium, including gestures and route selection.
- [ ] 0.47 Support dated returns for Bilbao and validated nearby airports with explicit ground-transfer time and full-trip cost; a nearby coordinate or onward topology alone must never confirm a return.

## 1. Domain and persistence after VLC POC

- [ ] 1.1 Complete the broader airport, carrier, route, source, scan, and route-evidence domain contracts aligned with INV-ROUTE-001/002 and INV-EVIDENCE-001; verify unit tests cover canonical identity and invalid endpoint cases.
- [ ] 1.2 Generalize storage boundaries and central topology persistence beyond the narrow VLC slice while preserving evidence history and idempotent ingestion.
- [ ] 1.3 Add configurable origins with VLC/CDT/ALC/MAD/BCN defaults and verify configuration override tests.

## 2. Formal identity/evidence checks

- [ ] 2.1 Add/update the Alloy route/evidence model for applicable invariants, document finite scopes, and verify the checker finds no counterexample in the committed configuration.
- [ ] 2.2 Decide from measured complexity whether canonical route identity merits Dafny; if yes implement/verify it and Java integration, otherwise document why normal Java/property tests are sufficient.

## 3. Topology provider expansion

- [ ] 3.1 Generalize the source-agnostic topology-provider contract from POC evidence without collapsing schedule availability or fares into topology.
- [ ] 3.2 Research additional authoritative topology sources for the configured origins only after the VLC POC and deployed POC are accepted.
- [ ] 3.3 Add further topology adapters only from explicit reviewed scope; every adapter requires sanitized fixtures/parser tests and separately classified live evidence.

## 4. Geographic candidate generation

- [ ] 4.1 Add a documented airport coordinate dataset/import path and verify all default origins have valid coordinates.
- [ ] 4.2 Implement deterministic geographic-distance candidate queries and verify known-distance fixtures plus the rule that distance alone never creates a ground-transport edge.

## 5. Integration and closeout

- [ ] 5.1 Run broader topology ingestion end-to-end through the worker/control-plane boundary into a clean emulated/local central store, verify repeated submissions attach to stable route identity, and verify provenance can be queried.
- [ ] 5.2 Run Maven tests, relevant Alloy/Dafny checks, strict OpenSpec validation, and Graphify/Serena impact review before marking the full change complete.

## Milestone ordering constraint

After tasks 0.1–0.26 receive independent **PASS / VLC ROUTE-DATE POC COMPLETE**, pause this change and return to `add-distributed-control-plane` tasks 4.1–4.5 for the deployed POC. Do not automatically continue to topology expansion tasks 1.x/3.x/4.x.
