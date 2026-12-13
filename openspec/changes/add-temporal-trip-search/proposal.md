## Why

A flight from Valencia can be useful only if it can be paired with a workable return or another leg. Users should be able to explore any destination with observed flights instead of entering a preselected city.

## What Changes

- Explore confirmed outbound, round-trip and onward itineraries over a bounded date window; use observed airport/time data rather than route topology alone.
- Keep trade-offs for price, time and number of flights explicit, including the distinction between route/day indicative prices and matching flight-specific offers.
- Separate a planned stay from a connection and flag separate-ticket connections.

## Capabilities

### New Capabilities
- `temporal-trip-search`: Date-aware route discovery using explicitly loaded multiairport schedules.

### Modified Capabilities
- None in the schedule read model; additional ingestion and arrival data are prerequisites tracked separately.

## Impact

Requires dated service edges with actual arrival times and source coverage for additional origins; the current Valencia-only snapshot is insufficient for real returns and onward flights.
