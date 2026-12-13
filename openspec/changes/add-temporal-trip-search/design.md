## Context

The current scanner has departure observations originating at VLC. A route in a catalog does not establish a real dated leg or an arrival time. A route/day fare is only an indicative comparison, not a quote for a specified aircraft movement.

## Goals / Non-Goals

- Explore any known destinations across a chosen window, and show a small Pareto set under explicit comparison metrics.
- Keep search deterministic, expose why a route is feasible, and distinguish missing source coverage from impossible itineraries.
- Do not use booking systems, assume co-terminal transfers, or treat separate tickets as protected connections.

## Decisions

1. Build a time-expanded acyclic graph. Vertices are normalized airport service events with UTC timestamps, while the UI presents each airport’s local time. Each dated service is a scheduled edge with provenance and optional exact price. Connect events only forward in time.
2. Use label-setting / topological dynamic programming with nondominated labels. Compare complete, like-for-like candidates by comparable total fare, elapsed trip time and leg count. Keep partially priced itineraries in a separate ranking; never count a missing fare as zero.
3. Include itinerary mode, visited-destination or required-stay progress, and connection type in the state. Only compare equivalent states. Maximum waiting eligibility may invalidate naive dominance by arrival time: use event-specific labels, or include the relevant waiting/stay state in the equivalence class.
4. Round-trip requires a return to the requested home airport with at least one valid intermediate stay. Onward search may end in another airport; open-ended “куда-нибудь” has no fixed destination or geography. Times, named optional limits and the available data horizon still bound the search.
5. Native same-airport connection buffers are explicit. Separate-ticket connections are flagged, never called guaranteed, and may use a longer configurable buffer. An airport change is not a connection unless a separate timed transfer edge is verified.
6. Group codeshares only with verified operating-flight identity; otherwise surface their published numbers without multiplying leg capacity or inventing an operating flight.

## Price-triggered round-trip search

For each acceptable outbound quote, instantiate a return query immediately with the destination as departure airport, user stay bounds, and a remaining trip budget. Keep the cheap outward leg fixed while exploring return dates and explicitly accepted alternate airports. Rank the total journey price only when both sides have comparable prices; otherwise show a candidate and the missing price. If no return fits, show “no return found within this budget” and relax only the expensive leg in a clearly labeled alternative. No cheap threshold is guessed: the user may set an absolute outbound ceiling, and a future historical baseline must be explicit, fresh and separate from user budget. This is a query policy, not a notification or purchase authorization.

## Risks / Trade-offs

- A Pareto front can grow exponentially. Bound the interactive display, with a resumable workload and an explicit truncation indicator; never equate a best-so-far result with proven global optimality.
- Unknown arrival or reverse schedule coverage means we cannot establish connection feasibility. The departure-only Aena data does not suffice.
- Low-cost independent legs are not inventory guarantees. Compare current exact prices only when the flight offer agrees on date, airports, operating group and departure time.

## Spontaneous getaway

At onboarding choose a home city once; resolve it into covered airports, keep the user's selected origin until changed, and use Valencia for the current personal prototype. “Where can I get away for a couple of days?” queries the home-origin cache, with a default one-night trip unless the user specifies two nights or another duration. Rank only checked full trips, returning the best stay within any budget and a cheaper, shorter alternative. Show price freshness and coverage instead of making a global-best claim. A road distance or a direct route in topology is only a research lead.

Two levels of price freshness: origin-wide indicative prices no older than 24 hours for discovery, then exact airline offers checked before the digest is presented. A per-flight observation includes marketing number, flight date, airports, local times with offsets, currency, one-adult fare scope, provenance, check time and a link that opens the search results, not a booking. The first private pilot stores exact Vueling views separately from Aena's daily schedule snapshot, uses a 90-minute evidence timeout, and doesn't pretend that the eight observed fares are origin-wide coverage. Qwen may summarize only the checked candidate IDs/fields; calculation and comparison are deterministic. No purchase, seat selection or move to checkout belongs to the agent.

## Price coverage and map exploration

Use the dated departure inventory as the denominator, not the number of rows a price provider happened to return. Quote coverage is per origin, destination and dated service, with carrier-specific evidence and a maximum observation age of 24 hours. An exact priced offer expires from trip ranking after 90 minutes independently of price discovery. A negative result from one provider does not erase another provider's offer. Site intake is owner-only and validates identity, dates, currency and direction before storage.

The initial page shows complete trips (total airfare and elapsed stay). The optional price map shows airport points by default, formats one selected route line, and uses stable pixel-sized labels with collisions omitted. On a given day, green is through €40, amber >€40–€90, red >€90 and gray has no usable checked price. Prices are one-way observation minima, not the round-trip total shown on the trip cards. The next on-demand connector must send a vetted request for an exact route/day/party and report a terminal result without implying a booking or allowing expired price evidence to qualify.
