## ADDED Requirements

### Requirement: Show independent direct destinations for the selected airport

AirScan SHALL allow a user to select a valid IATA origin, show its independently sourced direct-destination catalog when loaded, and pivot to a clicked destination as a new origin.

#### Scenario: Pivot from Valencia to Bilbao

- **WHEN** a user opens the Valencia catalog and selects Bilbao
- **THEN** AirScan SHALL use the separately sourced BIO catalog, not reverse or copy the VLC list.

#### Scenario: The chosen airport is not loaded

- **WHEN** the local cache has no independent catalog for the selected origin
- **THEN** AirScan SHALL say that the catalog is not loaded and SHALL NOT imply that the airport has no direct routes.

#### Scenario: A catalog entry does not prove a dated service

- **WHEN** an airport is listed in a topology snapshot but dated schedules or prices have not been loaded
- **THEN** AirScan SHALL label it as a direct direction in the catalog only.

### Requirement: Distinguish route and endpoint interactions on the map

AirScan SHALL open a route panel beneath the map when a route line is selected, and SHALL open the selected airport’s own outgoing catalog when its marker is selected. Prices SHALL be labeled as indicative when they are route/date observations.

#### Scenario: An airport click replaces a pending route detail

- **WHEN** a user opens the VLC → BIO line and then selects the BIO marker before prices return
- **THEN** the panel SHALL remain on the BIO onward catalog when the earlier price response arrives
- **AND** the route interaction SHALL separately show loaded dates, flight numbers and airline names when selected again.
