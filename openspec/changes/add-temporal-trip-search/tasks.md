## 1. Data contracts and coverage

- [ ] 1.1 Add sourced dated service edges with both UTC departure and arrival; verify midnight and timezone-crossing fixtures.
- [ ] 1.2 Import reverse and onward departures for observed airports using a permitted source; expose coverage per origin and day instead of assuming symmetry.
- [ ] 1.3 Store indicative and exact flight prices as distinct types, with timestamps and currency; surface unknown prices explicitly.

## 2. Planner

- [ ] 2.1 Implement and verify deterministic time-expanded search for explore, return and onward modes.
- [ ] 2.2 Verify overnight stays, separated tickets, missing arrival/price, and nondominated value/time/legs cases against a tiny brute-force oracle.
- [ ] 2.3 Benchmark the interactive horizon against dense schedules and report if any results were truncated.

- [x] 2.4a Prototype and test pure outbound-to-return budget/window logic with pinned outbound, explicit alternate airport and provisional-price labels. No live return lookup yet.
- [ ] 2.4 Trigger return lookup only for observed outbound prices under the chosen ceiling; subtract the outbound price from trip budget, pin the inexpensive leg, and test expanding the expensive leg only.
- [ ] 2.5 Label provisional calendar fares, missing prices and out-of-budget returns separately; never alert a trip as cheap based on the outbound alone.

## 3. UI and acceptance

- [ ] 3.1 Connect Valencia origin, date ± days, return/onward choice and optional stays/connection buffer.
- [ ] 3.2 With newly verified reverse or onward data, show a real trip chain, why its times connect, price certainty, and alternatives.
- [ ] 3.3 Test that the UI reports missing reverse coverage rather than assigning a fictitious return.

## 4. Spontaneous getaway digest and onboarding

- [x] 4.1 Prove Valencia–Bilbao with checked exact-flight prices and a reverse direction; rank by real stay and sum one-adult fares without purchasing. Expose read-only evidence and the two trade-offs from the private replica.
- [ ] 4.2 Add one-step city/airport onboarding and a saved home origin. Valencia is the existing personal default, not a global default for new users. Show not-loaded origins plainly.
- [ ] 4.3 Refresh a price index by home origin across all published directions daily. Track coverage and missing/unsupported/blocked/stale states per provider and direction; do not mark the source city fully covered when only some routes refresh.
- [x] 4.3a Expose the 24-hour price coverage ratio against the number of scheduled directions, preserve per-provider timestamps, and test fresh, stale, unchecked, and checked-source/no-offer states. A three-route Vueling calendar refresh is scheduled; its first unattended run is still to be verified.
- [ ] 4.4 Search and refresh exact same-flight offers for shortlisted both-way itineraries before digest delivery. Use explicit stay and optional budget; show best time-at-destination and cheaper credible option. Never send a checkout action.
- [ ] 4.5 Evaluate farther destinations such as Cabo Verde using genuine arrival/departure edges, grounded transfer allowances, protected vs separate tickets, and known price for every leg; do not imply direct service or invent a return.

- [x] 4.6 Open the private web app on verified trip cards before the optional map. In the map, show pins by default; draw at most one selected route, keep labels and pins at fixed screen scale, and color by fresh route/day minimum with unknown shown separately. Test empty and failed trip requests without a stuck spinner.
- [x] 4.7 Check Vueling and Ryanair separately across multiple directions, preserve immutable check times and one-way price scope, and compare complete trips deterministically with correct airport-local offsets.
- [ ] 4.8 Queue an on-demand price check when a person taps an unpriced route. Show pending only after a worker accepts, then distinguish a checked quote, no offer from a checked carrier, and a blocked/unavailable source. Keep no-booking and comparable-party guarantees; never call a carrier link an automatic check.
