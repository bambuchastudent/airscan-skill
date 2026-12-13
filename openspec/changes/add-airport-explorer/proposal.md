## Why

AirScan should answer where aircraft fly directly from a selected airport, independently of prices or finding a complete trip. Choosing a destination can pivot the explorer to that airport's own outgoing routes.

## What Changes

- Add an airport explorer that uses IATA identities, offers a direct-destination list, and supports a click-through pivot.
- Keep airport topology, dated schedule coverage and price observations visibly separate.
- Start with sources for VLC and BIO; show a clear missing-data state for other airports until a source is loaded.

## Capabilities

### New Capabilities
- `airport-explorer`: Browse a selected airport's outgoing route catalog and pivot to a different origin.

### Modified Capabilities
- Existing route/date and prices views remain independent; dated evidence is not implied by the airport catalog.

## Impact

Local read-only topology cache, a source-registered catalog parser, and UI navigation. No automatic reverse inference or ticket actions.
