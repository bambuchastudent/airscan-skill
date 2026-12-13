# VLC local route/date and map prototype

Base: RT-1 `9c73d88a0099c230d4ab5dd816518b8429438485`, whose exact GitHub CI passed.
A fresh Qwen 4 session saw the minimal genuine private excerpt and a recomputed comparison
of the full independent browser mapping with the Java result: exact 87 IATA identities,
32 carrier labels, 128 pairs, no duplicates/rejected rows. Qwen returned PASS for local RT-1.
This is not public distribution of the capture and does not change PR #8's draft state.

## Changes and evidence

- Implemented manual, versioned, separate topology and positive-date batches over the
  existing authenticated worker API and SQLite outbox. The Firestore emulator atomically
  accepts results along with the normalized read payload. The current view picks the latest
  complete topology by capture time; duplicate submissions and positive days do not multiply.
- A clean emulator plus packaged Quarkus process and the Java worker CLI imported the original
  locally saved Aena DOM and one observed Ryanair day. REST returned **87 routes / 128 pairs**,
  exactly matching the independent browser mapping. Inclusive search **17 December 2026**
  returned POZ/Ryanair and **86 unknown**. On **18 December** all 87 were unknown, not unavailable.
- The same app serves an interactive map using local public-domain geography. API-backed DOM
  harness found all 87 destination marks plus VLC; verified day changes, filter, selection,
  and continued visibility of unknown rows. Hosted browser could not reach the localhost
  process; desktop/phone visual sign-off remains open.
- Temurin 25.0.5.1, Maven 3.9.11, Checkstyle, worker 12/12, Firestore emulator integration
  6/6; all 25 selected root tests passed (selection also executed the six IT tests once).
  Existing MCP Mockito test class excluded from the local run after inline self-attach failed
  in this environment; full exact-branch CI still required. OpenSpec strict validation and
  whitespace verification passed. Graphify/Serena not installed locally; dependencies and port
  references inspected directly. No additional formal proof was claimed.
- [Launch and smoke instructions](../../vlc-local-prototype.md). Raw source, normalized live
  result files, SQLite, emulator exports and worker credentials are not committed.

## Remaining acceptance

Independent RT-2/RT-3 review, exact-branch CI, and real-browser map proof. No merger,
cloud deployment, airport expansion, fares, or automated source access.
