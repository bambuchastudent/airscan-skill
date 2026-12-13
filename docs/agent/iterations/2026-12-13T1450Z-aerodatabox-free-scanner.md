# Free live airport timetable
- OpenSpec 0.24: actively use AeroDataBox Basic instead of Cirium; existing lightweight POST and saved snapshot fallback maintained.
- Public specification confirms fixed RapidAPI gateway, twelve-hour Tier-2 FIDS windows, departure direction and withLeg fields. Flight normalization uses local scheduled departure time, carrier/no and destination. Qwen authors the JSON parser; the app remains deterministic at runtime.
- For each local date, reuse both departure windows across destinations. A locked persistent ledger reserves attempts before network, fails closed if corrupt, and stops at 360 units in 32 days. Retention is in memory only, with source attribution.
- Do not claim live coverage without a real entitled Basic key; no sign-up, upgrade, or payment performed.
- Verified 9 focused Java tests (3 AeroDataBox/cache/quota, 1 localhost guard, 5 route catalog), scanner DOM and strict OpenSpec. Chrome at a separate local Mac port demonstrated Bilbao snapshot fallback with no API key. Model's first usable source was a focused parse method; corrected against the OpenAPI and compiled/tested rather than accepting model output as evidence.
