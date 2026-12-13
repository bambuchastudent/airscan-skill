## Context

The dedicated schedule API currently provides VLC observations. Aena publishes a separate airport-specific catalog; Bilbao is a second independent origin source and not an inversion of Valencia's routes.

## Goals / Non-Goals

- Let a user select any IATA airport, display independently loaded direct destinations, and pivot through them.
- Display reference source and capture time; clearly distinguish route listing from dates, prices and permitted onward connections.
- Do not infer direct return from an outbound edge or pretend all origins are loaded.

## Decisions

1. Use a source registry rather than letting arbitrary input drive external network requests. Cache validated public catalog observations locally per origin, with advertised counts and sorted unique IATA destinations.
2. Keep the existing backend catalog for VLC while the BIO pilot loads its separate catalog, with no modification to the dated schedule store.
3. In the UI, show exact airport codes and allow a click-through origin change; an unpopulated origin gets an explicit “no catalog loaded” state, not “no routes.”
4. Runtime clicks read the local cache only. Refreshing other catalogs is a distinct, bounded import action and does not infer a viable through itinerary.
