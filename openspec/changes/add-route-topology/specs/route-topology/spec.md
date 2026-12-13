# Spec Delta

## Purpose

Maintain an explainable graph of direct air-route topology from configured origins so later fare and itinerary searches can operate on persisted evidence instead of rediscovering the network. The first user-value milestone proves this locally for Valencia by combining route evidence with separately modeled positive date-availability observations.

## ADDED Requirements

### Requirement: Airport-wide VLC direct-route catalog is the first milestone

The system SHALL first discover and preserve the advertised direct destination network of Valencia (VLC) across all carriers from an appropriate airport-wide topology source. Airline-specific pages SHALL NOT be treated as the complete airport network.

#### Scenario: VLC route catalog requested without dates

- **WHEN** a consumer requests the known direct routes from VLC without a date filter
- **THEN** it receives all normalized direct destinations supported by the successfully ingested airport-wide source snapshot
- **AND** every route has source/scan/freshness provenance
- **AND** multiple carrier observations do not fork a canonical origin–destination route

#### Scenario: Airport-wide source is incomplete or fails

- **WHEN** a source scan is partial, fails or its coverage cannot be established
- **THEN** the system exposes that failure/incomplete-coverage status
- **AND** does not infer that absent routes have ceased to exist

### Requirement: Dated VLC availability is a separate enrichment

The system SHALL support an inclusive date-range query that adds **positive observed** flight-date evidence to the existing airport-wide VLC topology catalog, preserving explicit coverage/unknown statuses.

#### Scenario: Availability confirmed for selected dates

- **WHEN** a date source reports positive direct-flight dates for a known VLC route inside a consumer-supplied inclusive interval
- **THEN** the response links those dates to that canonical route with the date source's provenance and observation freshness

#### Scenario: Airline-only date source covers a subset

- **WHEN** one airline-specific source supplies dated evidence for some known VLC routes
- **THEN** the system reports those as confirmed observations and marks uncovered routes UNKNOWN/UNCOVERED
- **AND** the result SHALL NOT claim to represent all available flights from VLC on the dates

#### Scenario: No positive date observations

- **WHEN** an existing VLC route has no positive observed dates inside the selected interval
- **THEN** its airport-wide route existence remains intact
- **AND** the date result is UNKNOWN/UNCONFIRMED unless an independently defined complete negative-evidence policy applies

#### Scenario: Date provider fails

- **WHEN** source fetch or parsing fails
- **THEN** the system surfaces error/staleness
- **AND** it does not turn failure into a claim of zero flights

### Requirement: Configured origin airports

The system SHALL maintain a configurable set of origin airports and initially provide VLC, CDT, ALC, MAD, and BCN as the default origin set after the narrow VLC POC is accepted.

#### Scenario: Default origin graph is requested

- **WHEN** broader topology behavior is enabled without an origin override
- **THEN** the system uses VLC, CDT, ALC, MAD, and BCN as the configured origins

### Requirement: Direct route evidence

The system SHALL persist a direct route only with normalized endpoints, carrier identity when known, source provenance, and the scan observation that supplied the evidence.

#### Scenario: Source reports a direct route

- **WHEN** a successful topology scan reports a direct connection from a configured origin to another airport
- **THEN** the system records normalized route evidence linked to the source and scan

#### Scenario: Carrier is not available from source

- **WHEN** a source confirms a direct route but does not identify the operating carrier
- **THEN** the route evidence records carrier as unknown rather than guessing one

### Requirement: Dated availability evidence is separate from route existence

The system SHALL represent a positive observation that a direct route is available on a particular date separately from the route-topology fact itself.

#### Scenario: Source reports a flight date

- **WHEN** the selected source positively reports direct availability for a route on a specific date
- **THEN** the system stores a dated availability observation linked to route, source, and scan provenance

#### Scenario: Availability is absent

- **WHEN** no positive dated observation exists for a requested interval
- **THEN** the system does not infer that the underlying route does not exist

### Requirement: Route identity

The system SHALL use deterministic canonical identity for airports, carriers, and direct routes so repeated observations of the same logical route do not create unrelated duplicate routes.

#### Scenario: Same route is observed again

- **WHEN** another scan observes the same normalized origin and destination regardless of which carrier is observed
- **THEN** the observation attaches to the same logical route identity

### Requirement: Provenance is queryable

The system SHALL allow a persisted route or dated-availability fact to be traced to the source observations and scan runs that support it.

#### Scenario: Route evidence is inspected

- **WHEN** a consumer requests evidence for a stored route
- **THEN** the system returns the supporting source identity and observation timestamps without requiring access to an LLM

### Requirement: Discovery is separate from fares

The system SHALL represent route existence and dated availability independently from fare observations.

#### Scenario: Available route has no fare observation

- **WHEN** topology and dated availability evidence exist but no fare has been collected
- **THEN** the route/date remains queryable without inventing a fare

### Requirement: Geographic neighborhood candidates

The system SHALL provide deterministic geographic-distance candidates for airports and relevant places while keeping geographic distance distinct from actual ground-transport connectivity.

#### Scenario: Nearby airport candidates are requested

- **WHEN** a consumer requests airports within a configured distance of a destination airport or place
- **THEN** the system returns candidates with calculated distance and does not claim public-transport connectivity unless separate ground-routing evidence exists


### Requirement: Local VLC route map

The local POC SHALL show the same known VLC destinations and positive dates as the REST
API on an interactive map, clearly distinguishing observed flight days from absent data.
The map SHALL NOT infer any flight availability from geometry or topology.

#### Scenario: Query an interval with sparse date evidence

- **WHEN** a caller selects an inclusive date interval
- **THEN** a route with matched positive evidence is marked confirmed for the observed dates
- **AND** other catalog routes remain visible as having no confirmed data, not as unavailable
- **AND** destinations without coordinates remain visible in the accompanying list

#### Scenario: Destination selection below the map
- **WHEN** a VLC catalog is available
- **THEN** the page SHALL place a searchable destination list below the map at every viewport width
- **AND** choosing a list entry SHALL show its flight-date status and highlight its line when coordinates are available
- **AND** a failure to load map assets SHALL NOT make the destination list unavailable

### Requirement: Manual VLC Infovuelos date observations
AirScan SHALL accept user-initiated exports of Aena Infovuelos VLC departures as positive
schedule evidence with capture time and provenance, without requesting extra pages itself.
The date horizon SHALL NOT exceed fourteen days from the Valencia-local capture date.

#### Scenario: Paginated or filtered table
- **WHEN** a result is incomplete or filtered
- **THEN** only explicitly observed non-cancelled departure dates SHALL be recorded
- **AND** a missing row SHALL NOT assert “no flights” or delete historical positive observations

#### Scenario: Carrier names on the map
- **WHEN** a route matches the selected dates
- **THEN** the map SHALL show the airline displayed by the date source, separately from route-catalog airlines
- **AND** it SHALL NOT infer the operating carrier, count physical flights from codeshares, or claim seats are available.

### Requirement: Search destination schedules in the existing AirScan interface
Without requiring a map, a user SHALL be able to enter a supported city or airport code
and a date interval. The result SHALL show one group per local date with the observed
airlines, numbers and local departure times where the source exposes them. Existing
date-only observations SHALL stay valid and SHALL NOT be assigned invented times.
Undated results SHALL be shown as unknown. Code-share listings are not physical-flight counts.

#### Scenario: Infovuelos has more than one day container
- **WHEN** a manually rendered table contains multiple day groups
- **THEN** the exporter SHALL read each group with its own heading
- **AND** SHALL NOT inherit a date from another group, skip later groups or claim broader coverage.

### Requirement: Optional on-demand route schedule retrieval
On an explicit local scanner search, AirScan SHALL be able to request a selected VLC
route's upcoming schedule from a configured provider. The provider SHALL be disabled
without explicit local configuration and entitlement. No provider request SHALL be made
by visiting a page, reading an imported catalog, or opening an example link.
The search SHALL keep imported evidence available when live access is disabled, blocked,
incomplete, or fails. Unqueried dates SHALL remain unknown. No fares or seat availability
are requested or implied.

#### Scenario: An upstream request fails midweek
- **WHEN** a provider returns valid observations for some dates and refuses or times out on another
- **THEN** the scanner SHALL retain the already received dates and indicate incomplete retrieval
- **AND** SHALL NOT discard imported rows for unserved dates or substitute “no flights”.

### Requirement: Zero-subscription schedule provider
The local scanner SHALL use the AeroDataBox RapidAPI Basic provider when explicitly configured.
Cirium SHALL NOT be contacted by the scanner. Fetch at most two twelve-hour airport departure
windows per requested day at VLC and derive a route result by filtering the destination.
The same loaded windows SHALL be reusable across destinations. The default SHALL make no
external requests. A persistent local budget SHALL stop provider attempts below the free quota;
provider coverage gaps SHALL remain unknown. The source SHALL be visibly attributed.

#### Scenario: Another destination on the same week
- **WHEN** a second city is searched for a recently loaded VLC interval
- **THEN** the scanner SHALL reuse the same airport windows while fresh
- **AND** SHALL NOT charge the local quota for a cached window.

### Requirement: Aena snapshot import in the local scanner
The scanner SHALL use accepted Aena departure snapshots without AeroDataBox or Cirium calls.
A Mac user SHALL be able to select a manually acquired Infovuelos JSON export in the scanner
and import it without a worker token in the browser or a terminal command. Import SHALL be
explicitly enabled on loopback only, require the same browser origin, validate the original
source/range and normalized rows before writing, and submit under an attributable job and
lease. An invalid, empty, incomplete or repeated export SHALL NOT erase existing evidence.

#### Scenario: An Aena export was loaded with only some result rows
- **WHEN** a valid local export contains fewer rendered than reported rows
- **THEN** the scanner SHALL publish only the validated positive observations and display the imported fraction
- **AND** other dates SHALL remain unknown; the browser SHALL NOT retrieve extra source pages.


### Requirement: Explicit no-file transfer from Aena to the local scanner
The local scanner SHALL support transferring an already-rendered VLC departure snapshot from the official Spanish Infovuelos page without an intermediate file. It SHALL require an explicit browser action and an explicit local import confirmation and SHALL reject messages from unexpected windows or origins.

#### Scenario: Confirm a directly transferred snapshot
- **WHEN** a user runs the AirScan bookmarklet on official Infovuelos with VLC departure results rendered and confirms import in the matching loopback window
- **THEN** AirScan SHALL validate and import the received snapshot via the same local-only endpoint as file upload
- **AND** SHALL NOT place flight data in the URL or fetch Aena in the background

#### Scenario: Reject cross-window transfer
- **WHEN** the payload comes from an unrelated origin or window
- **THEN** no import SHALL be submitted

### Requirement: Compare indicative fare observations in a chosen travel window

AirScan SHALL allow a route/day fare comparison with an explicit date interval or an anchor date with configurable ± days within the loaded horizon. It SHALL retain the carrier source and observed time, rank known EUR minima, and SHALL NOT represent an indicative fare as the price of an individual flight.

#### Scenario: Focused calendar comparison
- **WHEN** the user compares VLC to BIO for 17 December ±3 days
- **THEN** only available fare observations from 14–20 December SHALL be ranked
- **AND** an observation for 26 December or a different airport SHALL NOT appear.
