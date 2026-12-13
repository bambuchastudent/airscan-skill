## ADDED Requirements

### Requirement: Search comparable feasible chains over dated flights

AirScan SHALL build return and onward itineraries only from sourced dated legs with known departure and arrival times, and SHALL expose nondominated time, fare and number-of-legs trade-offs within the selected data horizon.

#### Scenario: An open-ended outbound search can return home

- **WHEN** a user leaves Valencia, allows any destination, and selects return
- **THEN** the search SHALL consider all covered airports in the selected horizon and return only chains ending at the required home airport after a feasible stay.

#### Scenario: Onward leg uses an observed service

- **WHEN** an arrival at an airport and a later same-airport departure have the configured connection time
- **THEN** the search MAY include the chain and SHALL mark independent tickets as unprotected.

#### Scenario: Coverage or price is unknown

- **WHEN** the return origin/day lacks source coverage or the arrival time is unavailable
- **THEN** the planner SHALL NOT fabricate a return or viable connection.
- **AND** an unknown price SHALL NOT contribute zero to a ranking of known total prices.


### Requirement: Trigger the return search from a qualifying low outbound price

AirScan SHALL immediately plan a matching return search when a usable outbound price is at or below the selected threshold, and SHALL compare the full trip total with the remaining budget without treating unknown prices as zero.

#### Scenario: An expensive return must not spoil the cheap outbound

- **WHEN** a qualifying outbound from Valencia costs 23 EUR and no primary return fits the remaining trip budget
- **THEN** the planner SHALL keep the outbound pinned while trying eligible return dates and user-allowed alternate airports
- **AND** if none fits, report that no affordable return was found, without implying the round trip costs 23 EUR.

#### Scenario: A calendar-only fare triggers research, not confirmation

- **WHEN** the outbound price is a route/date calendar minimum rather than an identifiable flight offer
- **THEN** return research MAY begin but AirScan SHALL label both the outbound estimate and any inferred sum as indicative.

### Requirement: Recommend a spontaneous trip from a saved home origin

AirScan SHALL allow a person to choose one home city or airport at onboarding, keep it until they change it, and disclose which directions have recent price evidence. For open-ended searches it SHALL not require a destination in advance. It SHALL aim to refresh the discovery price index within 24 hours; stale or uncovered directions SHALL be labeled and excluded from claims of full or live coverage.

#### Scenario: An open-ended two-day escape

- **WHEN** a person with Valencia selected asks for two days away and does not specify a destination
- **THEN** the digest SHALL rank covered destinations by feasible time at destination and comparable total trip cost, and show a useful trade-off rather than a list of unverified prices.
- **AND** if only Bilbao is fully checked, it SHALL identify the result as best among checked options, not best from Valencia overall.

#### Scenario: Price check without passenger or payment changes

- **WHEN** a round-trip candidate is shortlisted
- **THEN** exact same-flight prices SHALL be checked for both directions and presented with their time and party assumptions; an unverified calendar minimum SHALL NOT be labeled as a confirmed flight price.
- **AND** the supplied link SHALL take the person to the airline's search so they can decide and purchase themselves; AirScan and the model SHALL NOT select a flight, hold inventory, book, or pay on their behalf.
