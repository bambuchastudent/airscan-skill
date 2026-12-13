# Optional live schedule retrieval
- Goal: a user-triggered schedule lookup in the existing scanner. OpenSpec 0.22 covers the implementation; 0.23 requires a real licensed request.
- Contract: standard Cirium Sky route departure endpoint and response schema; request is local-control-plane only, no scheduled crawler or fare API.
- Verified at the transport boundary with a localhost stub: disabled no requests, inclusive week/date range and Valencian timezone, authorization format, stops excluded, partial rows retained after HTTP 403, bad payload/429 are not no-flights, per-minute cap, and cross-origin guard. Scanner DOM checks bookmarked search makes no paid request and an explicit partial request retains imported rows.
- Remaining: real token entitlement, confirmed licensed live result, and CI. Existing manual imports function with no token. No account opened, key stored or remote API exercised.
- Verified packaged application on isolated Mac loopback: disabled settings and POST status, foreign browser Origin HTTP 403, foreign Host HTTP 400, and existing Bilbao records on all seven days in headless Chrome.
