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
