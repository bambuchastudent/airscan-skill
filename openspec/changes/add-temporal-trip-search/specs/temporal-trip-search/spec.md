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
