# AirScan getaway digest (private pilot)

`GET /api/v1/trips/quick?origin=VLC&from=2026-12-18&to=2026-12-20&nights=1`

Optional: `destination=BIO`, `maxCents=9000`. Dates are inclusive for both departures. One night is two local calendar dates, not two nights. Rates are for one adult, EUR cents. `best` selects maximum duration between arrival and return departure, then lower price; `cheapest` reverses those priorities. `verifiedDestinations` discloses scope. `state` is CHECKED, NOT_CHECKED or STALE (90 minutes); expired prices are not returned as current. An empty value is not proof of no flights. Airport/ground transfers are outside this first direct-flight pilot.

`GET /api/v1/fares/verified?origin=VLC&destination=BIO&from=2026-12-18&to=2026-12-18` exposes exact observed prices. This is separate from route/date minima at `/api/v1/fares/indicative`. A returned `searchUrl` opens the carrier's search with those airports, date and party. It does not choose, book or pay for a flight.

Proof (2026-12-13): airline Vueling showed VY1715 on Dec 18 at €48 and VY1712 returning Dec 19 at €44; €92 total and 2,035 minutes between arrival and return departure. Cheaper checked pair: €84 with 1,125 minutes. Both sums are separate one-way fares as observed, not a purchase guarantee. No external parties were contacted outside ordinary read-only price queries. Local Qwen independently checked the trade-off with tools disabled; deterministic tests check the results, missing-return and stale cases.

The hosted evidence uploader writes only to the owner's private replica and requires both platform access and the site-specific write secret. It never writes to the airline. The existing Aena refresher does not poll fares and cannot erase the separate verified offer record. Full-day origin-wide price refresh and additional cities are separate acceptance tasks, not features of this pilot.

## Multi-carrier proof and 24-hour discovery coverage

`GET /api/v1/fares/coverage?origin=VLC&from=2026-12-18&to=2026-12-18` reports scheduled destinations, destinations with at least one price within 24 hours, those with prices on every scheduled day, and per-day rows. A checked-source “no offer” is not a market-wide conclusion. The browser map uses the same rows for marker color; previous prices and price dates are never inferred from flight schedules.

Pilot evidence for Dec 18–19, one adult: Palma €83 (31h25 between flights), Bilbao €92 (33h55), Porto €91.98 (27h20, Ryanair) and Bologna €160.21 (24h05, Ryanair). Seville return on Dec 19 was absent in Vueling results; no full itinerary is claimed. Exact searches were read-only and no flight was selected. The checked scope is small; automated daily calendar pilot currently covers Bilbao, Palma and Seville only, and the general on-click price refresh is not yet attached to a live provider.
