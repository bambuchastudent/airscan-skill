# Search VLC flight schedules by city
- OpenSpec tasks 0.20 and 0.21. Search is part of the existing localhost AirScan and does not depend on map selection.
- Fix: independent date containers; preserve optional flight number/time, keep historic inputs compatible; no seat availability or price.
- Evidence: structural DOM tests cover two containers; wire tests verify detailed records, stale/unknown and route filtering. Actual Valencia–Bilbao tab had 42 loaded source listings in eight date groups. Programmatic Chrome acceptance for 14–20 December verified seven date groups and source-listed airlines against the Mac backend.
- Remaining: schedule inputs are manual and scope-specific. Do not equate no imported data with no service. PR remains draft and the CI Wrapper fix remains separate.
