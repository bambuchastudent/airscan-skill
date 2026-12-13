# AirScan Work Log

Append-only evidence log. Newest entries may be appended at the bottom. Do not use this file as project memory; durable current facts belong in MEMORY.md.

## 2026-10-03T16:58Z — repository initialization

**Actor/role:** external architect/planner

**OpenSpec change/tasks:** planning/bootstrap preparation; no implementation task completed

**Commits:**
- `f3fca53196a66b72644d53d96c4b7ad53e268cb5` — initialize README

**Intent:**
- establish the AirScan project description before agentic/bootstrap specifications are committed.

**Changed:**
- `README.md`

**Verification actually performed:**
- GitHub repository metadata read successfully.
- Default branch confirmed as `develop` after initialization.
- Commit existence confirmed through GitHub API.

**Not yet verified:**
- Maven/Java/Quarkus runtime: not created yet.
- OpenSpec CLI validation: not run yet.
- Graphify/Serena: not configured yet.
- Alloy/TLC/Dafny: not configured yet.

**Next step:**
- commit AGENTS.md, tooling/formal conventions, project-local memory/evidence structure, and initial OpenSpec changes; then let the implementation orchestrator apply only `bootstrap-agentic-foundation`.


## 2026-10-04T11:30Z — Google-first distributed architecture revision

**Actor/role:** external architect/planner/reviewer

**OpenSpec change/tasks:** architecture/spec preparation; no implementation task completed

**Intent:**
- replace the single-machine persistence assumption with a distributed worker + hosted control-plane design;
- make REST/OpenAPI primary, MCP an adapter, and Firebase Hosting the human UI host;
- keep the hosted footprint Google-first and suitable for hobby-scale near-zero cost.

**Changed:**
- `docs/ARCHITECTURE.md`, README, AGENTS, TOOLING;
- OpenSpec config and existing bootstrap/topology/scan designs;
- new `add-distributed-control-plane` OpenSpec change;
- project memory and iteration handoff.

**External verification/research actually performed:**
- official Cloud Run pricing/free-tier documentation checked;
- official Firestore pricing/free quotas, transaction/contention guidance, and location documentation checked;
- official Firebase Hosting documentation/pricing and Cloud Run integration checked;
- official Cloud Storage/Firebase storage pricing checked;
- official Google Cloud budget documentation checked.

**Deterministic project verification not yet performed:**
- no Java code/build exists yet;
- OpenSpec CLI validation remains a bootstrap implementation task;
- no Google resources were provisioned;
- no Firestore emulator/Cloud Run/Firebase deployment test was run.

**Decisions:**
- Firestore is the preferred central operational/materialized store.
- Cloud Storage is preferred for compressed append-only history to avoid unnecessary Firestore write/index cost.
- SQLite remains worker-local cache/spool/outbox only.
- distributed workers submit through the control plane; no direct authoritative Firestore writes.
- REST/OpenAPI is primary; MCP is a thin adapter.

**Commits:**
- `8c052f5d8849748e2b8bca9cd8fdad2b546152f4` — distributed Google-first runtime docs/rules.
- `dfbb47b9a143e877883faf5ee2d3a2c0a50c004d` — align existing OpenSpec changes.
- `b127fdc8bb3a5f6bd03b9f7a2b1e60c6c997d0e3` — add distributed-control-plane change.

**Next step:**
- implement/review `bootstrap-agentic-foundation` with revised runtime boundaries only; then apply `add-distributed-control-plane`.

## 2026-10-18 — GitHub runner bootstrap and REST skeleton

**Actor:** ChatGPT implementation assistant; **OpenSpec:** bootstrap-agentic-foundation, tasks 1.1–1.4, 4.1–4.4 (IN PROGRESS).

**Observed verification:** GitHub Actions run https://github.com/bambuchastudent/airscan-skill/actions/runs/39113553968 for commit e9653c2: Java-and-contract PASS; OpenSpec PASS; Java Temurin 25.0.4.1, Maven 3.10.0; `openspec validate bootstrap-agentic-foundation --strict` PASS. `mvn verify` SKIPPED (pom.xml absent at that commit).

**Subsequent changes (not yet verified):** Added Java 25 Quarkus 3.27.2 Maven POM, CDI marker/test, REST/OpenAPI extension, bootstrap-only REST resource/test, and .gitignore. Relevant commit range 1def41f..6718f66. The new Maven build and Quarkus tests have NOT been observed passing; CI must be inspected before any task is checked off. No worker protocol, fare search, cloud deployment, or formal smoke checks implemented.

**Next:** inspect Actions runs for latest commit; fix any Maven failures; add explicit worker role only under bootstrap design; implement formal/tool smoke gates and complete review evidence.

## 2026-10-18 — independent audit remediation (incomplete)

Actor: ChatGPT implementation; OpenSpec: bootstrap-agentic-foundation only.
Baseline: d424d400c846f574a729d430f492b932396cd444.
Changed commits: 8eb6204..cdc34bb; Quarkus 3.40.1 LTS, Surefire Java 25 add-opens, HTTP REST/OpenAPI tests, separate worker Maven artifact, Maven 3.9.11 launcher, GitHub CI hardening, iteration/review draft.

Official source checks: Quarkus https://quarkus.io/releases/ recommends 3.40 LTS (3.40.1); https://quarkus.io/blog/quarkus-3-31-released/ identifies full Java 25 support starting 3.31; https://github.com/quarkusio/quarkus/issues/47769 explains JBoss Threads JVM option.

VERIFIED (earlier commit only): Actions run 39113553968, Java Temurin 25.0.4.1, Maven 3.10.0, OpenSpec 1.14.0 strict bootstrap validation.
NOT VERIFIED on new commits: `bash mvnw -B -ntp clean verify`, HTTP status, OpenAPI, worker Maven build, OpenSpec all changes, formatter/static, Graphify, Serena, Alloy, TLC, Dafny, secret scan.
FAILED (audit baseline): background IllegalAccessError/NoClassDefFoundError despite false-green Maven; no new run yet to demonstrate fix.
No task checkboxes checked. CI run URL for new commits: not yet available/observed.
Next: obtain latest run, correct errors, finish missing smoke gates and evidence. Status NEEDS_CHANGES.

## 2026-10-18 — static formatting gate

Actor: ChatGPT implementation; OpenSpec bootstrap-agentic-foundation tasks 1.4 and 4.3 (IN PROGRESS).
Commits: f102968..abe388c. Added pinned Spotless Maven plugin, CI `bash mvnw -B -ntp spotless:check`, and documented bootstrap commands in docs/TOOLING.md.
Verification: NOT VERIFIED — no successful workflow job logs were retrieved for these commits; `java -version` locally showed Java 21 and Maven is unavailable, so no local Java 25 build was claimed. GitHub workflow status cannot be inferred from code changes. Next: inspect CI and fix failures; formal/agent gates remain pending.

## 2026-10-18 — follow-up implementation: formatting and worker execution

Actor: ChatGPT implementation; change bootstrap-agentic-foundation only. Commits e31fbfa..e510254. Reformatted Java source and tests toward Google Java Format conventions; added CI execution of independent worker `main` and a tracked-runtime-artifact/credential filename gate. These are code changes, not successful verification evidence.

VERIFIED: local environment `java -version` returned OpenJDK 21.0.12.1; no Maven executable; external Maven Central inaccessible from this environment. NOT VERIFIED: actual `bash mvnw clean verify` on Java 25, Spotless check, worker entrypoint in CI, security gate, OpenSpec all changes. The GitHub connector exposed no general workflow-run listing and public workflow URL could not be fetched; no current CI run ID or logs were obtained. Graphify/Serena/Alloy/TLC/Dafny remain NOT VERIFIED. Next: obtain CI run evidence and address all remaining bootstrap gates.

## 2026-10-18 — priority remediation: formatter, wrapper, Quarkus

Commits 9607aad..1a59b14. Changed Spotless 2.43.0 -> 2.46.1 and google-java-format 1.25.2 -> 1.28.0; replaced quarkus-junit5 with quarkus-junit; added Surefire late `@{argLine}` with empty fallback and JBoss LogManager system property. Wrapper script now derives Maven version from properties and Git tree mode 100755 was committed at 9f18dd8. CI requires executable mode and invokes `./mvnw`. Java lang.invoke was deliberately not opened without evidence.

VERIFIED: GitHub create_tree/create_commit/update_ref succeeded for mode 100755. NOT VERIFIED: `./mvnw -version`, `./mvnw spotless:check`, Java 25 clean verify, REST/OpenAPI/worker and log cleanliness. No final SHA CI run/log available. Remaining blocker: custom launcher is not stock Apache Maven Wrapper. Do not mark OpenSpec tasks complete.

## 2026-10-18 — fail-closed test report gate

Commit d2bce65196b39fb7280ed1d7ebd1ef84fcacc2de. GitHub Actions now parses Surefire XML after `./mvnw clean verify` and rejects absent, skipped or failing tests; requires at least 3 Quarkus tests and 1 worker test. Background Quarkus/LogManager error signature check was extended. VERIFIED: CI workflow source changed. NOT VERIFIED: CI execution and runtime results; no run ID/log observed. Maven Wrapper is still custom and formal/semantic gates remain pending. No OpenSpec task checkbox updated.

## 2026-10-18 — Apache Maven Wrapper replacement

Commits 7294a66, 7218a8b, 7b31ad7, cef5c4d. Replaced custom `mvnw` with the upstream Apache Maven Wrapper shell script and added upstream `mvnw.cmd`, sourced from apache/maven-wrapper master at implementation time. Git tree explicitly records mode 100755 for `mvnw`. Maven 3.9.11 distribution remains configured in `.mvn/wrapper/maven-wrapper.properties`.

VERIFIED: GitHub file writes and Git tree mode change succeeded. NOT VERIFIED: runtime `./mvnw -version`, Spotless, Maven/Quarkus/worker tests or GitHub Actions logs. Do not mark bootstrap ready.

## 2026-10-18 — CI execution evidence investigation

Added an explicit CI step for wrapper distribution metadata and `./mvnw -version` at ddd3cb99a9901be8a39be234af29b26ad6fc6eb7. The GitHub connector `fetch_commit_workflow_runs` returned zero runs for 3f840c8, but this endpoint only returns pull-request-triggered runs; therefore this does **not** establish that push CI did not run. GitHub Actions public page could not be fetched in this environment. Local runner has OpenJDK 21.0.12.1, no `mvn`, and cannot resolve github.com; it is unsuitable for canonical Java 25 validation. Consequently no green CI run, runtime PASS, or final SHA evidence is claimed. Remaining work: obtain actual Actions push-run logs through a suitable GitHub Actions interface; remediate failures; only then proceed to formal/semantic evidence.

## 2026-10-18 — PR #1 reproducible CI and formal toolchain evidence

Branch: `ci/bootstrap-audit-gates` (not merged); PR: https://github.com/bambuchastudent/airscan-skill/pull/1.

VERIFIED: GitHub Actions run https://github.com/bambuchastudent/airscan-skill/actions/runs/39121502784 at commit `1360c01134e9ed4c91adaa8d41c0607fbe36e480` completed with five successful jobs: `java-and-contract`, `openspec`, `alloy-bootstrap`, `tlc-bootstrap`, `dafny-bootstrap`. The Java job includes Maven Wrapper, Spotless, Checkstyle, Java 25/Quarkus HTTP and worker tests. Formal smokes are deliberately tiny toolchain examples, not proofs of AirScan product invariants. Dafny verifies a pure bootstrap decision function and builds Java via `dafny build --target:java`.

NOT VERIFIED: Graphify installed version, graph creation, impact lookup; Serena activation, symbol references and status lookup. Neither tool is exposed through the available connected execution interfaces. These checks require actual external tool sessions with recorded output, not inferred results. Also pending: explicit runtime smoke of generated Dafny Java, and final evidence snapshot tied to final PR SHA after all gates are resolved. Status: NEEDS_CHANGES; not ready for external review.

## 2026-10-18 — Kotlin cache, Dafny runtime, Serena integration (PR #1)

- `14a85c0de5ff1444247aabbde2222c96dbbf4eb4`: Kotlin `.main.kts` Graphify shared-cache coordinator replaces Python orchestration. CI [39123970145](https://github.com/bambuchastudent/airscan-skill/actions/runs/39123970145) PASS (7 jobs).
- `d2bc2b9c8293ca616f2a0f9a12f50b17d14bff56`: added Dafny Java runtime execution. CI [39124094544](https://github.com/bambuchastudent/airscan-skill/actions/runs/39124094544) PASS (7 jobs); Dafny logs show 2 verified, 0 errors, and `dafny run --target:java` succeeded.
- `58b6d2843578720aca0183bc013819dadb86df34`: added Serena MCP Java semantic gate. CI [39124415407](https://github.com/bambuchastudent/airscan-skill/actions/runs/39124415407) FAILED due to conflicting `mcp<2` constraint (Serena requires MCP 2.2.0).
- `4ce5fe781d2f378c142df85d3f52b91b6e0afd37`: removed MCP constraint. CI [39124470305](https://github.com/bambuchastudent/airscan-skill/actions/runs/39124470305) has 7 PASS and Serena FAIL because unsupported `--headless` option prevented MCP startup.
- `8a6a27200829eabca539133631325200b687a018`: removed unsupported Serena flag; new CI evidence pending. No semantic Serena PASS claimed.
- `07b888417504f2b6c1906da346143a523fc6e86f`: reconciled OpenSpec task checkboxes with verified CI and explicit pending tasks.

**Current gate:** NEEDS_CHANGES. Do not merge PR #1 until Serena and final SHA evidence are green, then update memory, iteration and review report.

## 2026-10-18 — Serena passed and CI cache enabled

Commit `733714ab675ac744bf5ec1fb46c76dffb0bbd44f`, run https://github.com/bambuchastudent/airscan-skill/actions/runs/39124935556: all 8 jobs PASS, including real Serena MCP symbol/reference lookup. Maven, npm/pip, Kotlin, TLC, Alloy and Dafny caches enabled; concurrent obsolete runs cancelled. Remaining: documentation consistency, final SHA CI and independent review. Serena installed from unpinned upstream Git main; Graphify cache rebuilds all nodes on source changes. No merge.

## 2026-10-18 — external independent review accepted

User provided an independent auditor PASS report for reviewed HEAD `b0c7a82ab5909ac485fa21db0b03aeb45e8751c3`, with zero BLOCKER/MAJOR findings, one MINOR Node.js 20 deprecation, and INFO Graphify/Serena cache limitations. Attributed summary saved in `docs/agent/reviews/independent-bootstrap-review-2026-10-18.md`; OpenSpec 4.5 checked. Implementer did not conduct independent audit. Subsequent documentation commits need fresh CI; PR not merged.

## 2026-10-18 — second-review Graphify and documentation remediation (pending CI)

Second independent review found unsupported `graphifyy==0.1.14` and contradictory current-state documents. Graphify upgraded to exact `graphifyy==0.9.92` (PyPI release 2026-10-16), install `python -m pip install 'graphifyy==0.9.92'`. Invocation: `kotlin scripts/graphify-shared-cache.main.kts --root . --cache-dir /tmp/airscan-shared-graph --output graphify-evidence`; Python extraction `from graphify.extract import extract; extract(files, root=root, parallel=False)`. Symbol query checks `BootstrapResource` and `BootstrapMarker`; relationship query requires an extracted `calls` edge from `BootstrapResource.status` to `BootstrapMarker.status` with evidence at `graphify-evidence/relationship.json`. CI asserts first cache_hit=false, second=true, changed Java source=false. This is a full-graph rebuild, not per-file incremental. **These are configured assertions, not yet observed PASS.** Tooling/MEMORY/tasks rewritten to show one current state. Baseline CI [39126204822](https://github.com/bambuchastudent/airscan-skill/actions/runs/39126204822) was 8/8 PASS before upgrade. New final CI and independent re-review still required. Supply-chain hardening of mutable action tags and formal-tool download checksums deferred.

## 2026-10-18 — Graphify remediation verified, final technical review and evidence closeout

- **Reviewed implementation HEAD:** `ca8daf41ba7efe62b6287f19d9f4f2ca0bdfa0dd`; baseline `d424d400c846f574a729d430f492b932396cd444`.
- **CI:** [39126546579](https://github.com/bambuchastudent/airscan-skill/actions/runs/39126546579), **8/8 PASS**: `java-and-contract`, `openspec`, `tlc-bootstrap`, `alloy-bootstrap`, `dafny-bootstrap`, `java-symbol-smoke`, `graphify-java`, `serena-java`.
- **Graphify VERIFIED:** exact pin `graphifyy==0.9.92`; install `python -m pip install 'graphifyy==0.9.92'`; graph command `kotlin scripts/graphify-shared-cache.main.kts --root . --cache-dir /tmp/airscan-shared-graph --output graphify-evidence`. Java symbol query located `BootstrapResource` and `BootstrapMarker`; graph 27 nodes/47 edges. Relationship query found `BootstrapResource.status() --calls--> BootstrapMarker.status()`, source `BootstrapResource.java:L17`, AST origin, INFERRED confidence 0.85. Cold `cache_hit=false`, warm `cache_hit=true`, changed Java source `cache_hit=false`. Full graph rebuild on source change is accepted; no per-file incremental claim.
- **Serena VERIFIED:** MCP semantic symbol and reference queries, upstream immutable commit `d9e4c796fae0207ba6848d1df4b331122a5567b5`.
- **Other accepted gates:** Java 25/Quarkus 3.40.1/Maven 3.9.11, HTTP/OpenAPI, worker boundary, Spotless/Checkstyle, OpenSpec 1.14.0 strict checks (all four active changes), Alloy 6.2.0, TLC 1.8.0, Dafny 4.11.0 Java build/run, scope and tracked-artifact gates.
- **Final independent reviewer position:** implementation technically acceptable and architecture/roadmap conformant; `NEEDS_CHANGES` was solely for missing final evidence metadata and canonical review. Canonical review now recorded in `docs/reviews/bootstrap-agentic-foundation/2026-10-18T-final-review.md`; current-state documents and iteration summary reconciled.
- **Remaining gate:** green CI on the documentation-only closeout HEAD, then metadata-only independent review. Do not merge or begin downstream OpenSpec work. Follow-up hardening (GitHub action SHA pins, formal-tool checksums) is nonblocking.


## 2026-10-18 — bootstrap final PASS, merge, and OpenSpec archive cleanup

**Actor:** external architect/reviewer + post-merge cleanup; **OpenSpec:** `bootstrap-agentic-foundation` completion lifecycle.

- Final metadata-only independent review returned **PASS / READY** for closeout HEAD `351c6835e003a3e5863d3632d77dd92566a25b45`.
- Closeout GitHub Actions run `39127216895`: **8/8 PASS**.
- PR #1 merged into `develop` as `a2e527c153f403ca47aabcec70a9460f75499909`.
- Bootstrap implementation remains the independently accepted baseline from `ca8daf41ba7efe62b6287f19d9f4f2ca0bdfa0dd` / CI `39126546579`.
- Post-merge cleanup updates current-state documentation and archives the completed OpenSpec change under `openspec/changes/archive/2026-10-18-bootstrap-agentic-foundation/`.
- No runtime/product behavior is changed by this cleanup.
- Next active change: `add-distributed-control-plane`. Do not begin `add-route-topology` or `add-durable-scan-retention` until the control-plane change passes its own external review.

## 2026-10-18T14:46Z — distributed-control-plane Iteration 1 runtime/API/MCP boundary

**Actor:** ChatGPT implementation orchestrator (external independent review still required).
**Change:** `add-distributed-control-plane`; targets 1.1, 1.2, 1.3, 5.2; 3.3 design portion and 5.3 iteration verification only.
**Base:** `56c35812360d392a436b3e8f2df51bcd296948d5` (`develop`).
**Reviewed code HEAD:** `0dc8b112f62593d49ee77242e62affa5fb155f25`.
**Branch/PR:** `feat/add-distributed-control-plane-iteration-1`, PR #3 (draft, not merged).
**Implementation commits:** `f9a42095b0089a20cb752a60cb5b0e2fd200dcfe`,
`9cfc4ee17e8b750ce832c620f4f3f430373b038a`,
`0dc8b112f62593d49ee77242e62affa5fb155f25`.

**Intent/diff:** Root Quarkus gets `CapabilitiesService`/`CapabilitiesSnapshot`,
`GET /api/v1/capabilities` with served OpenAPI, and an MCP-shaped in-process
tool-dispatch adapter over the identical application service. Real sentinel-mock
parity contract tests verify the HTTP and MCP paths invoke the service. Kept
plain-Java worker build/runtime independent, with no shared Maven module.
Added `quarkus-rest-jackson` and test-only `quarkus-junit5-mockito`.
Extended Graphify/Serena checks to inspect both new call paths; wrote Option A
scoped local worker token vs Option B Cloud Run Job OIDC design and threat model.
No worker protocol or storage was implemented.

**Pre-change verification (same base commit):** GitHub Actions
[39128494433](https://github.com/bambuchastudent/airscan-skill/actions/runs/39128494433)
8/8 PASS, including strict archived/active OpenSpec, Graphify 0.9.92 and pinned Serena.
Graphify reported the existing `BootstrapResource.status -> BootstrapMarker.status`
call; Serena returned the corresponding semantic reference.

**Candidate verification at code HEAD `0dc8b112...`:** GitHub Actions
[39137373107](https://github.com/bambuchastudent/airscan-skill/actions/runs/39137373107)
**8/8 PASS**, observed completed, exact checks:

- `./mvnw -B -ntp spotless:check` — **PASS**.
- `./mvnw -B -ntp checkstyle:check` — **PASS**.
- `./mvnw -B -ntp clean verify` — **PASS**; 7 Quarkus/JUnit tests, 0 failures/errors/skips, including real HTTP/OpenAPI and mocked REST/MCP parity.
- `./mvnw -B -ntp -f worker/pom.xml clean verify` — **PASS**; 1 worker test, 0 failures/errors/skips; separate worker entrypoint execution PASS.
- `openspec validate --archived --strict` — **PASS**.
- `openspec validate --changes --strict` — **PASS**.
- `kotlin scripts/graphify-shared-cache.main.kts --root . --cache-dir /tmp/airscan-shared-graph --output graphify-evidence` (cold/warm/mutated source) — **PASS**; Graphify `graphifyy==0.9.92`, cache `false/true/false`. Extracted separate `calls` edges `CapabilitiesResource.current -> CapabilitiesService.current` (resource line 23) and `McpCapabilitiesAdapter.callTool -> CapabilitiesService.current` (adapter line 42). AST inference confidence 0.85; not a compiler-level proof.
- `kotlin scripts/serena-semantic-smoke.main.kts` — **PASS**; pinned Serena `d9e4c796fae0207ba6848d1df4b331122a5567b5`, semantic `find_symbol` and `find_referencing_symbols` confirming both application-service references.
- `python3 scripts/java-symbol-smoke.py --root . --output java-symbol-evidence` — **PASS**.
- `java -jar /tmp/alloy.jar exec -c '*' -o /tmp/alloy-results formal/bootstrap/BootstrapGate.als` — **PASS**; existing bounded bootstrap gate, Alloy 6.2.0.
- `java -cp /tmp/tla2tools.jar tlc2.TLC -config formal/bootstrap/BootstrapGate.cfg formal/bootstrap/BootstrapGate.tla` — **PASS**; existing finite bootstrap model, TLC 1.8.0.
- `dafny verify formal/bootstrap/BootstrapGate.dfy`, `dafny build --target:java ...`, `dafny run --target:java ...` — **PASS**; unchanged bootstrap proof gate, Dafny 4.11.0.
- Git tracked-secret/runtime-artifact shell check (`git ls-files | grep -Ei ...`) — **PASS** (no forbidden tracked files).
- `./mvnw -B -ntp -f worker/pom.xml dependency:tree` — **PASS**.

**Failure/remediation:** First candidate `f9a42095...` CI
[39137095805](https://github.com/bambuchastudent/airscan-skill/actions/runs/39137095805)
hit **FAILED** Spotless on a long OpenAPI test assertion and was superseded/cancelled;
`9cfc4ee1...` fixed the exact formatting finding and CI
[39137172791](https://github.com/bambuchastudent/airscan-skill/actions/runs/39137172791)
finished **8/8 PASS**. Then `0dc8b112...` added direct Graphify/Serena
impact verification and passed 8/8. These are separate runs, not cumulative claims.

**Versions observed:** Java Temurin 25.0.4.1; Maven Wrapper 3.9.11;
Quarkus 3.40.1; OpenSpec 1.14.0; Graphify 0.9.92; Serena pinned
`d9e4c796...`; Alloy 6.2.0; TLC 1.8.0; Dafny 4.11.0.
CI runners supply Java 25 and dependencies; local assistant container has Java 21
and no GitHub network/DNS, so local Maven/OpenSpec/Graphify/Serena command execution
was **NOT VERIFIED**. All PASS results above come from named GitHub Actions runs.

**Scope exclusions/limitations:** no Firestore, SQLite, Cloud Storage,
lease, heartbeat, ingestion, retry, worker credentials/auth implementation, deployed
MCP transport, hosting, scheduling, travel route/fare logic or new state-machine
invariant. Bootstrap formal-model PASS does not verify future distributed protocol.
No Google cloud authentication behavior tested. This entry documents code HEAD,
not a claim that this documentation closeout commit has already passed CI.

**Next:** review narrow Iteration 1 PR independently. Do not merge/mark
change complete/archive or begin Iteration 2 before that review.

## 2026-10-18T15:52Z — distributed-control-plane Iteration 2 persistence

**Actor:** ChatGPT implementation orchestrator; independent external review not yet performed.
**Change/tasks:** `add-distributed-control-plane` 2.1–2.3; 5.3 iteration evidence partial.
**Precondition:** user-attested independent Iteration 1 PASS; PR #3 was found unmerged, made ready and merged at `4e82c92b8c6cd1f4716207c4ac18c4ef189c404e`. Base `develop` verified at that SHA; dedicated branch `feat/add-distributed-control-plane-iteration-2` and draft PR #4.
**Verified code SHA:** `59012715f26c0957366b6d6b22f108632f480a84`.
**Verified CI:** [39142302544](https://github.com/bambuchastudent/airscan-skill/actions/runs/39142302544) — **9/9 PASS**.

**Changed at code SHA:** `CentralOperationalStore` port + `CentralRecordService` UUID synthetic record identity, Firestore SDK adapter and **mandatory emulator integration test**. Worker-only SQLite schema v1/WAL/FULL sync/5000ms busy timeout outbox, stable batch id and restart/retry/acceptance JUnit test. `ObservationArchive` port, SHA-256 and gzip content-addressed local immutable archive test adapter with source/batch/key/size/compression provenance. `pom.xml`, `worker/pom.xml`, `.gitignore` and `.github/workflows/bootstrap-runner.yml` updated. No worker HTTP/identity verifier, route/fare, cloud deployment or GCS production adapter.

**Exact observed commands/checks at verified code SHA `59012715...`:**

- `./mvnw -B -ntp spotless:check` — **PASS**.
- `./mvnw -B -ntp checkstyle:check` — **PASS**.
- `./mvnw -B -ntp clean verify` — **PASS**, 9 root JUnit tests, 0 failed/error/skipped; includes real REST/OpenAPI, MCP parity, central in-memory fake and archive immutability tests.
- `./mvnw -B -ntp -f worker/pom.xml clean verify` — **PASS**, 2 worker JUnit tests, 0 failed/error/skipped; close/reopen and accepted-state durability exercised.
- `./mvnw -B -ntp -f worker/pom.xml dependency:tree -DoutputFile=worker-dependencies.txt` plus grep for `google-cloud-firestore|google-cloud-storage|firebase-admin` — **PASS**, none present. Worker executable smoke PASS.
- `gcloud emulators firestore start --database-mode=firestore-native --host-port=127.0.0.1:8085` — **PASS**, actual process reached socket readiness in separate CI job; Cloud SDK pinned `550.0.0` with `cloud-firestore-emulator` component. `FIRESTORE_EMULATOR_HOST=127.0.0.1:8085`, synthetic `AIRSCAN_TEST_PROJECT_ID=airscan-emulator-it`; no Google credentials.
- `./mvnw -B -ntp -Pfirestore-emulator verify` — **PASS**, 9 root unit tests + exactly 1 **mandatory** Failsafe `FirestoreCentralOperationalStoreIT`, 0 failures/errors/skips. Real emulator write/read, close, new client/read PASSED. Failsafe report existence and no-skips asserted in CI.
- `openspec validate --archived --strict` — **PASS**; `openspec validate --changes --strict` — **PASS**.
- `kotlin scripts/graphify-shared-cache.main.kts --root . --cache-dir /tmp/airscan-shared-graph --output graphify-evidence` — **PASS** (Graphify `0.9.92`); baseline extracted REST/MCP shared-service calls. Explicit persistence symbol/edge checks added in documentation closeout; their execution requires final CI.
- `kotlin scripts/serena-semantic-smoke.main.kts` — **PASS**, immutable Serena `d9e4c796fae0207ba6848d1df4b331122a5567b5`; baseline semantic symbols/references. Explicit persistence reference checks added in closeout; verify on final CI.
- Java symbol smoke, existing Alloy 6.2.0, TLC 1.8.0, Dafny 4.11.0 gates — **PASS**; no new lease/snapshot model was introduced.
- Tracked secret/runtime file check (`git ls-files | grep -Ei ...`) — **PASS**.

**Failures/remediation (must not report as passes):**
- `8002bc39...` / CI [39141914181](https://github.com/bambuchastudent/airscan-skill/actions/runs/39141914181): Spotless **FAILED** (3 formatting findings) and superseded run cancelled.
- `5d98778d...` / CI [39141997607](https://github.com/bambuchastudent/airscan-skill/actions/runs/39141997607): superseded/cancelled.
- `a56514a5...` / CI [39142124509](https://github.com/bambuchastudent/airscan-skill/actions/runs/39142124509): main regression **PASS**, emulator **FAILED** because `FirestoreOptions.getService()` cached an already-closed client. Fixed by constructing fresh options before reopening.
- `59012715...` / CI `39142302544` **9/9 PASS**, emulator integration test genuinely executed and passed.

**Versions:** Java 25 Temurin, Maven Wrapper 3.9.11, Quarkus 3.40.1, Google Firestore Java client 3.49.0, SQLite JDBC 3.53.4.0, gcloud CLI 550.0.0, OpenSpec 1.14.0, Graphify 0.9.92 and pinned Serena, Alloy 6.2.0, TLC 1.8.0, Dafny 4.11.0.

**Limits:** Firestore emulator is in-memory and does not prove production transaction/index behavior; local archive is *not* Cloud Storage GCS SDK adapter. Worker SQLite only stores synthetic batches: no HTTP, lease, heartbeat or central ingestion. No cloud credentials were used. Local assistant container Java 21 cannot run Java 25 Maven suite or fetch GitHub due unavailable DNS; all PASS evidence is from linked GitHub CI.

**Current closeout:** this WORKLOG entry, durable MEMORY, marked OpenSpec 2.1–2.3 and iteration report are part of the documentation-only code review closeout; green CI for this **new** commit must be observed before independent review.
**Next:** independent external review of Iteration 2 only; do not merge PR #4 or start Iteration 3 without reviewer PASS.

## 2026-10-18T17:20Z — Iteration 2 archive atomic-publication MAJOR remediation

**Actor:** implementation orchestrator. **Change:** `add-distributed-control-plane`, task 2.3 (already checked, reviewed correction), not worker protocol. **External review input:** PR #4 at `d1bdaee60137d1fc367c1e573c845d92fc396711` accepted all persistence boundaries except **MAJOR** incomplete final archive object on a process/host crash during direct `CREATE_NEW` write.

**Implementation range:** `77501c7bb8d0e4b84046da34c59a6410f3efe682` (atomic staging), `8593ca7f6fd9a0efdd22990ee726ceb24576c5f6` (tests), `2551ac26030fd26ddef782075294013727881610` (imports), `c4f25ff57e7425febb725b5c04385c9c1476f812` (Spotless exact corrections).

**Files:** `src/main/java/dev/airscan/adapter/archive/LocalGzipObservationArchive.java`, `src/test/java/dev/airscan/adapter/archive/LocalGzipObservationArchiveTest.java`; design, WORKLOG, MEMORY and the existing Iteration 2 report updated in separate evidence-closeout commit.

**Publication:** unique same-directory `Files.createTempFile(..., ".tmp")`, complete gzip `FileChannel.write` loop + `force(true)`; atomic create-only `Files.createLink(destination, staging)` and unconditional best-effort-on-Java-execution staging cleanup via `finally`. Java documents that `Files.move(..., ATOMIC_MOVE)` can overwrite an existing destination depending on provider, so `createLink` is used instead: never replace; fail closed when hard linking unsupported. Existing destination is decompressed and byte-compared with expected source, corrupt/truncated file fails without overwrite; simultaneous writers of identical payload return identical reference. Power-loss directory durability is not claimed, but a visible final entry never represents an incomplete staged gzip. Unrecoverable abrupt kill may orphan staging only, never authoritative final object.

**Test changes:** existing archive test additionally checks SHA-256 and no staging files; new corrupt-existing gzip test verifies throw, byte-for-byte no overwrite and cleanup on failed publication; new four-concurrent-writer test verifies same immutable reference, correct bytes and no staging files. Three archive tests total.

**CI execution at implementation SHA `c4f25ff57e7425febb725b5c04385c9c1476f812`:**
[39148837864](https://github.com/bambuchastudent/airscan-skill/actions/runs/39148837864)
**9/9 PASS** (all jobs terminal).
- `./mvnw -B -ntp spotless:check` — PASS.
- `./mvnw -B -ntp checkstyle:check` — PASS.
- `./mvnw -B -ntp clean verify` — PASS; 11 root tests, 3 archive-specific, 0 failures/errors/skips; real Iteration 1 REST/OpenAPI/MCP regression PASS.
- `./mvnw -B -ntp -f worker/pom.xml clean verify` — PASS; 2 worker tests, worker process smoke PASS, no SQLite change.
- `./mvnw -B -ntp -f worker/pom.xml dependency:tree -DoutputFile=worker-dependencies.txt` plus no Google Firestore/Storage/Firebase SDK grep — PASS.
- `gcloud emulators firestore start --database-mode=firestore-native --host-port=127.0.0.1:8085` — PASS; gcloud SDK 550.0.0 / emulator 1.20.2.
- `./mvnw -B -ntp -Pfirestore-emulator verify` — PASS, mandatory 1 emulator Failsafe IT and 11 root regression tests, 0 failures/errors/skips, no credentials.
- `openspec validate --archived --strict` — PASS.
- `openspec validate --changes --strict` — PASS.
- `kotlin scripts/graphify-shared-cache.main.kts --root . --cache-dir /tmp/airscan-shared-graph --output graphify-evidence` — PASS, Graphify 0.9.92 persistence symbols/relationships preserved.
- `kotlin scripts/serena-semantic-smoke.main.kts` — PASS, pinned Serena `d9e4c796fae0207ba6848d1df4b331122a5567b5`, persistence symbol/reference checks.
- `python3 scripts/java-symbol-smoke.py --root . --output java-symbol-evidence`, existing Alloy 6.2.0, TLC 1.8.0 and Dafny 4.11.0 gates — PASS, no new state-machine invariant.
- Tracked-secret/runtime-artifact scan — PASS.

**Failed/superseded evidence:** PR-branch CI `39148684334` (`77501c7b...`) and `39148736465` (`8593ca7f...`) cancelled by newer pushes; `39148762379` (`2551ac26...`) failed Java Spotless (2 formatting findings; remaining jobs superseded/cancelled). `c4f25ff5...` fixed the exact findings and passed CI `39148837864`. Do not conflate cancelled with PASS.

**Explicit nonchanges/followups:** No `IN_FLIGHT` outbox state, strict FIFO queue ID, worker HTTP ingestion, auth, Firestore schema or deployment. SQLite Java 25 native-access warning remains nonblocking; monitor instead of changing JVM flags. Future externally supplied archive metadata is untrusted and must be corroborated against authoritative control-plane records. Final documentation-only closeout requires new CI; no external final PASS/merge/Iteration 3 claimed.
## 2026-10-22T23:50Z — add-distributed-control-plane local authenticated POC

**Actor:** ChatGPT implementation orchestrator. **Change:** `add-distributed-control-plane`; tasks 3.1, 3.2, 3.3, 5.1, 5.2 and iteration-level 5.3. **Base:** reviewed Iteration 2 PR #4 HEAD `d0e6fa642b9873cbe9f5520b12e1e514a96f12f4`, final CI `39149174508` 9/9 PASS. The user supplied an independent **PASS**; recorded the reviewer verdict on PR #4 and merged it at `7b693d97d15c0f8642ca2c08ce6ece36bfaa4d18`. Created dedicated `feat/add-distributed-control-plane-local-poc` and draft PR #5. No deployment, topology or travel behavior.

**Verified POC implementation/spec SHA:** `7c3432846bee57b1cb29277519001c03f95475e5`. **Verified CI:** [39873870605](https://github.com/bambuchastudent/airscan-skill/actions/runs/39873870605), **9/9 PASS**. **Documentation closeout** is a subsequent commit and must receive its own green CI before external POC review.

**Implementation and responsibility:** `WorkerProtocolService` + `WorkerProtocolStore` pure application boundary; server-assigned `jobId` and `leaseId`, typed `WorkerPrincipal` from `WorkerIdentityVerifier`, worker outbox-stable `batchId`; `LocalTokenWorkerIdentityVerifier` backed by ephemeral randomly generated CI token file; `FirestoreWorkerProtocolStore` transactional state; `ObservationArchive` immutable local gzip; `WorkerProtocolResource` versioned REST; `SyntheticAcceptedResource` narrow read. `WorkerPocClient` uses JDK HTTP in the independent worker artifact; POC IT compiles worker source as root **test source only** to use real HTTP client and SQLite outbox without crossing production artifact boundaries. No Google credentials. No worker Firestore SDK.

**Verified CI commands/results on SHA `7c343284...`:**
- `./mvnw -B -ntp spotless:check` — PASS (pinned Spotless 2.46.1 / google-java-format 1.28.0).
- `./mvnw -B -ntp checkstyle:check` — PASS.
- `./mvnw -B -ntp clean verify` — PASS; **11 root Surefire tests**, 0 failure/error/skip, including unchanged REST/OpenAPI and MCP parity.
- `./mvnw -B -ntp -f worker/pom.xml clean verify` — PASS; **2 worker Surefire tests**, 0 failure/error/skip; standalone bootstrap entrypoint PASS.
- `./mvnw -B -ntp -f worker/pom.xml dependency:tree -DoutputFile=worker-dependencies.txt` and forbidden `google-cloud-firestore|google-cloud-storage|firebase-admin` grep — PASS, no Google SDK in worker.
- `gcloud emulators firestore start --database-mode=firestore-native --host-port=127.0.0.1:8085` — PASS with gcloud 550.0.0 / Firestore emulator 1.20.2, local synthetic project only. Ephemeral 192-bit worker tokens generated in a file with `umask 077` (environment carries only file path).
- `./mvnw -B -ntp -Pfirestore-emulator verify` — PASS; **5 mandatory emulator Failsafe tests** (4 `WorkerPocIT` + 1 prior central store), 0 failures/errors/skips. CI asserts count >=5 and absence of skips; includes real HTTP worker client, lost acknowledgement, SQLite reopen, same `batchId` resend, authoritative Firestore acceptance, immutable archive and REST query.
- Firestore emulator concurrent lease test: two worker principals race on a single job, exactly one HTTP 200/one 409. Expiry recovery uses controlled Instants, no sleeps. Wrong principal heartbeat and result 403, missing/wrong token 401. Two concurrent identical result HTTP submissions converge on one immutable accepted receipt; changed-content same ID gets 409. Failure `SOURCE_TRANSPORT`/`WORKER_INTERNAL` returns READY without successful publication.
- `openspec validate --archived --strict` — PASS; `openspec validate --changes --strict` — PASS, OpenSpec 1.14.0.
- `kotlin scripts/graphify-shared-cache.main.kts --root . --cache-dir /tmp/airscan-shared-graph --output graphify-evidence` — PASS; pinned Graphify 0.9.92 Java AST confirms baseline REST/MCP, persistence and new protocol/worker/client relationships.
- `kotlin scripts/serena-semantic-smoke.main.kts` — PASS; pinned Serena `d9e4c796fae0207ba6848d1df4b331122a5567b5` verifies new `WorkerProtocolService/submit` reference from `WorkerProtocolResource` and persistence symbols.
- Java symbol smoke, unchanged Alloy 6.2.0, TLC 1.8.0, Dafny 4.11.0 gates — PASS; **bootstrap formal gates only**, not protocol proof. No new TLA+ model, justified in OpenSpec design. Tracked secret/runtime artifact grep — PASS.

**Failure/supersession history:** initial candidate `fa1be08...` CI `39872059536` FAILED Spotless (new Java formatting). Superseded commits/runs `39872292335`, `39872389156`, `39872496925`, `39872703391`, `39872837655` were cancelled (not PASS). Candidate `3d91a1b...` CI `39872881893` FAILED due CI worker test-results assertion inadvertently requiring 5 worker tests when only 2 expected; the separate emulator test job itself passed. Corrected assertions to require 2 worker tests and 5 emulator IT, committed as `32abb1be...`. Latest POC code/spec `7c34328...` CI `39873870605` **9/9 PASS**.

**Constraints / risks:** all worker mutating endpoints fail closed without configured emulator+token fixture, no production ADC/Cloud Run, token rotation/OIDC or public endpoint auth hardening. The accepted synthetic read endpoint is intentionally unauthenticated within isolated emulator and must not be internet-exposed without review. Archive and Firestore cannot atomically commit together; an interrupted pre-commit attempt can leave an orphan immutable archive but not a duplicate logical central acceptance. An external requester-supplied archive reference is not authoritative. Runtime correctness contains no LLM. SQLite remains PENDING→ACCEPTED (no IN_FLIGHT, no sequence). Java 25 sqlite-jdbc native-load warning remains a nonblocking follow-up.

**Local reproduction:** `docs/LOCAL_POC.md`; full handoff `docs/agent/iterations/2026-10-22T2350Z-add-distributed-control-plane-poc.md`. **Next:** independent review of draft PR #5 only; do not merge or begin cloud deployment/route topology automatically.

## 2026-10-23 — PR #5 worker dependency isolation fail-closed evidence remediation

**Reviewed base:** `c6be76b201ef89fee4d4709d7cd1a182ae65a6b8`. **Reviewed CI:** `39874333647` (9/9 PASS in the aggregate, but worker SDK isolation assertion **false-green**). Independent external review accepted local synthetic POC technical semantics and identified one **MAJOR evidence defect**; this remediation is **workflow/evidence only**. No application, worker, Firestore, SQLite, OpenSpec contract, archive, auth, deployment or route/provider code modified.

**Root cause reproduced from original CI log:** `./mvnw -B -ntp -f worker/pom.xml dependency:tree -DoutputFile=worker-dependencies.txt` wrote `/home/runner/work/airscan-skill/airscan-skill/worker/worker-dependencies.txt`; a subsequent `grep ... worker-dependencies.txt` from repo root failed `grep: worker-dependencies.txt: No such file or directory`. Because grep ran in a shell `if` condition, its error status 2 counted as a false absence of forbidden packages and did **not** fail the job. Thus the old 9/9 green CI does NOT verify worker Google SDK isolation.

**Remediation:** Keep Maven output argument unchanged, assert `test -s worker/worker-dependencies.txt` and `test -r worker/worker-dependencies.txt` under `set -euo pipefail`; emit an explicit presence/non-empty log line; display `cat worker/worker-dependencies.txt` as auditable dependency-tree evidence; use `grep -Ei 'google-cloud-firestore|google-cloud-storage|firebase-admin' worker/worker-dependencies.txt` with an explicit failure on matches; print a success line only after those checks. Missing/empty/unreadable file fails **before** conditional grep. No new dependencies.

**Evidence status at change authoring:** Await new exact-HEAD 9/9 CI to replace the false-green isolation evidence; all baseline functional POC tests remain unchanged. Preserve historical original CI and its defect; do not rewrite evidence. PR #5 remains draft/unmerged and must await final independent metadata/evidence review.
### 2026-10-23 — verified worker SDK isolation evidence on workflow remediation SHA

**Actual remediation SHA:** `3c7ddcd469d114e5a40164e2ee5451ee5bd942b1`. **Exact-HEAD CI:** [39880697503](https://github.com/bambuchastudent/airscan-skill/actions/runs/39880697503) **9/9 completed SUCCESS** (java-and-contract, firestore-emulator, openspec, graphify-java, serena-java, java-symbol-smoke, alloy-bootstrap, tlc-bootstrap, dafny-bootstrap). This replaces the previous **false-green worker-dependency assertion evidence** from CI `39874333647`; the old run otherwise retained valid protocol and emulator evidence.

**CI command + output:** `./mvnw -B -ntp -f worker/pom.xml dependency:tree -DoutputFile=worker-dependencies.txt` → Maven writes `.../worker/worker-dependencies.txt` and reports BUILD SUCCESS. `test -s worker/worker-dependencies.txt` → PASS. `test -r worker/worker-dependencies.txt` → PASS. Log: `Worker dependency tree exists and is non-empty: worker/worker-dependencies.txt`. `cat worker/worker-dependencies.txt` outputs actual project dependencies (`jackson-databind 2.20.0`, `sqlite-jdbc 3.53.4.0`, JUnit 5.12.2 test dependencies); the full transitive tree is available in the job log. `grep -Ei 'google-cloud-firestore|google-cloud-storage|firebase-admin' worker/worker-dependencies.txt` returned no matches; log: `Worker central Google SDK isolation: PASS`. No `No such file or directory` error occurs in this job. Missing/empty/unreadable evidence fails before conditional grep, so the prior false-green route is closed.

**Regression evidence:** `./mvnw -B -ntp spotless:check` PASS; `./mvnw -B -ntp checkstyle:check` PASS; `./mvnw -B -ntp clean verify` PASS (**11/11** regular root tests, 0 fail/error/skip); `./mvnw -B -ntp -f worker/pom.xml clean verify` PASS (**2/2** worker tests, 0 fail/error/skip); `./mvnw -B -ntp -Pfirestore-emulator verify` PASS (**5/5** Firestore emulator IT, 0 fail/error/skip, including 4 `WorkerPocIT` cases); OpenSpec archived+changes `--strict`, Graphify Java relationship assertions, pinned Serena symbols/references, Java symbol, Alloy, TLC, Dafny, tracked-secret/runtime-artifact gate PASS. All tests run by CI on the exact SHA above. Worker dependencies changed: **NO**. Protocol/E2E semantics changed: **NO**.

**Review disposition:** External reviewer has accepted the local POC implementation; final independent metadata/evidence review remains. PR #5 draft/unmerged; no deployment, cloud task, providers, routes or topology work.

## 2026-10-23 — independent final POC acceptance (external review)

**Verdict supplied by independent reviewer:** **PASS / LOCAL POC COMPLETE** — **BLOCKER 0 · MAJOR 0 · LOCAL POC ACCEPTED**. The reviewer independently inspected PR #5 at exact HEAD `239ef9e5adcdc846299b6010a9696aa12a623933` and GitHub Actions run [39881017972](https://github.com/bambuchastudent/airscan-skill/actions/runs/39881017972), **9/9 PASS**. They confirmed that the only changes after previous external review were CI workflow and evidence files; no protocol semantics changed. They checked **11/11** root tests, **2/2** worker tests, **5/5** real Firestore emulator integration tests, all zero failed/errored/skipped; real `worker/worker-dependencies.txt` exists and is readable/non-empty, `test -s` and `test -r` PASS, explicit `Worker central Google SDK isolation: PASS` exists, and the old missing-file false-green log has been eliminated in the final run.

**Accepted POC invariant chain:** independent Java worker HTTP client → authenticated `WorkerPrincipal` → transactional exclusive lease → durable SQLite `PENDING` batch and restart → HTTP submission → authoritative Firestore idempotency → immutable SHA-256 gzip archive provenance → deliberately lost response → same-batch retry → one authoritative accepted result → REST query. Concurrent lease and identical submission tests, conflicting content rejection, wrong-principal rejection and expiry recovery independently verified. No flight providers, route topology, fares/ranking, snapshot/retention or Google deployment were implemented.

**Disposition/action authorized by final review:** record final independent PASS; transition draft PR #5 to ready; merge PR #5 following exact-HEAD green CI; obtain **actual new `develop` HEAD** after merge, not an assumed SHA. `add-distributed-control-plane` remains **open** because OpenSpec tasks **4.1–4.5** for deployed POC/config/security/hosting/cost are not complete. Next major milestone is a **separate deployed synthetic POC** with Cloud Run, production Firestore, GCS archive, OIDC/ingress and Firebase Hosting; only after independently verified deployed POC begin `add-route-topology`. No deployment is performed by this acceptance closeout.

**Evidence convention:** this entry records an independently supplied review verdict; it does not assert a new standalone reviewer account approved via the GitHub Reviews API. A documentation-only acceptance commit requires its own exact-HEAD CI prior to merging. PR conversation will also retain the final acceptance and merger trace.

## 2026-10-25T15:50Z — VLC airport-wide RT-1 contracts and source feasibility (candidate)

- Actor: ChatGPT external architect acting as bounded RT-1 implementation assistant; OpenSpec `add-route-topology` 0.1–0.5 only.
- Exact `develop` base: `301d979f66b765651303337876fe8998a2b2ca99`, merged PR #7; prior baseline `7067b1b...` superseded. Planning push CI `40207677493`: 9/9 PASS (not RT-1 verification).
- Dedicated branch: `feat/vlc-aena-topology-rt1`, draft PR #8. Candidate commits: `3c2113e3` (domain/provider contracts) and `02dcf176` (offline Aena-derived excerpt normalizer and date query validation). Subsequent documentation commit and CI to be verified separately.
- Added pure Java route pair/source/scan/evidence/date records, split topology/date provider interfaces and typed outcome/coverage. Canonical key excludes carrier; corrected INV-ROUTE-002 statement and OpenSpec scenario. Added date-range validation and isolated worker-side *sanitized excerpt* normalizer with omission diagnostics, not a live Aena adapter.
- Live research (2026-10-25): https://www.aena.es/en/valencia/airlines-destinations/airport-destinations.html publicly reports 84 routes/37 airlines at inspection, with multi-carrier examples; published counts are volatile. Aena's legal terms at https://www.aena.es/es/aviso-legal.html restrict reproduction/exploitation; permitted automated use has NOT been established. The web tool resolved rendered text but not original DOM; attempted container `curl -I -L` failed with DNS resolution, so no Java HTTP feasibility proof. No request bypass or hidden API used. Details and failure/coverage design in docs/research and docs/contracts.
- Verification attempted: source web inspection PASS for displayed facts; `java -version` in available container reported 21, not required 25; Maven/OpenSpec/Graphify/Serena/Firestore Emulator cannot run in this container due missing runtime/tools and blocked GitHub DNS. Baseline CI `40207677493` PASS relates only to merged planning code. PR-specific CI must be inspected before marking any task complete. RT-1 work is NOT yet READY.
- No persistent route ingestion, live HTML adapter, date adapter, production cloud services, fares, snapshot/retention state machine or RT-2/RT-3 implementation.
- Next: verify PR #8 exact-HEAD CI; resolve true Aena HTML/access legality; independent RT-1 review only; do not begin RT-2 automatically.

## 2026-10-25T15:58Z — PR #8 exact-code CI verification (RT-1 incomplete)
- Exact verified implementation HEAD: `57c75bc4854a41656b2a4364b66dfb083d9ad5ae`. GitHub Actions https://github.com/bambuchastudent/airscan-skill/actions/runs/40209220626 — **9/9 PASS** (java-and-contract, firestore-emulator, openspec, graphify-java, serena-java, java-symbol-smoke, alloy-bootstrap, tlc-bootstrap, dafny-bootstrap).
- `./mvnw -B -ntp spotless:check`: PASS; `./mvnw -B -ntp checkstyle:check`: PASS; root `./mvnw -B -ntp clean verify`: **19/19 PASS**; worker `./mvnw -B -ntp -f worker/pom.xml clean verify`: **4/4 PASS** (including Aena sanitized excerpt parser); emulator `./mvnw -B -ntp -Pfirestore-emulator verify`: **5/5 PASS**, all failures/errors/skips 0. These counts come directly from the CI job logs, not assumed from prior POC results.
- `openspec validate --archived --strict` and `openspec validate --changes --strict`: PASS in CI; Graphify/Serena CI jobs PASS on the exact code SHA, but the current scripts assert the pre-existing POC references, **not route-specific Graphify edge or Serena navigation coverage**. Existing Alloy/TLC/Dafny bootstrap tests PASS but do **not** verify new route invariants.
- Worker isolation gate prints non-empty/readable `worker/worker-dependencies.txt` and `Worker central Google SDK isolation: PASS`. No worker control-plane protocol code was modified.
- Earlier PR #8 CI `40208674486` failed Java formatting; intermediary `40208915481` / `40209005700` were cancelled by subsequent pushes. Final verified code CI `40209220626` is the valid evidence; history preserved.
- OpenSpec RT-1 0.1 and 0.2: completed/verified; 0.5: query design, inclusive date parser, offline JSON sample tests and source options, completed/verified. **0.3 remains open** for authorized acquisition and true source structure verification; **0.4 remains open** because the tested sanitized fixture is manually reconstructed from display facts, not actual captured Aena HTML. Marking the latter complete would misrepresent source compatibility.
- Next: independent review of this implementation and source-legal blocker; do not start RT-2 or RT-3.

## 2026-10-25T16:24Z — independent RT-1 source-blocker remediation (not accepted)
- Actor: bounded implementation assistant; existing draft PR #8, branch `feat/vlc-aena-topology-rt1`, previously reviewed HEAD `1b5336f906be607bbfc7b5464ebe5186d46ad52b`. Read reviewer comment https://github.com/bambuchastudent/airscan-skill/pull/8#issuecomment-6400021207 **before changes**.
- Scope: only OpenSpec 0.3/0.4 source feasibility and fixture/reconciliation diagnostics. 0.1/0.2/0.5 remain accepted/unmodified; OpenSpec 0.3 and 0.4 remain **unchecked**.
- Source check: publicly rendered Aena catalog still reports 84 destinations / 37 carriers (nonpermanent observation). Official Aena legal notice §8 requires prior written authorization for reproduction/exploitation. Container `curl -sSLI --connect-timeout 7 --max-time 13 https://www.aena.es/en/valencia/airlines-destinations/airport-destinations.html` -> `curl: (6) Could not resolve host: www.aena.es`, so HTTP status, redirects, original HTML/DOM, JavaScript/cookies and Java 25 worker access **not** verified. No Aena authentication/bot controls circumvented.
- Alternatives: inspected SEGITTUR Dataestur published OpenAPI `AENA_DESTINOS_DL` (documented XLSX monthly traffic, not verified current advertised destinations or redistribution right), Amadeus Airport Routes documented bearer API (city-vs-airport IATA and unverified VLC coverage), OpenFlights ODbL historical routes (updates stopped 2014). Source selection is still Aena candidate; **no approved fallback**. Detailed URLs and decision matrix in `docs/research/aena-vlc-rt1.md`.
- Offline helper change commit `1e9ec42f3aa63c29c7fa30b269969a80d67d409b`: track recognized candidate, duplicate and rejected rows, with explicit `candidateRowsReconciled()` and `coverageIsKnown()`; tests cover 6 = 5 + 1 + 0 and malformed 3 = 1 + 0 + 2. This grammar remains a *synthetic text excerpt*, not a real Aena HTML parser. Thus **0.4 cannot pass**; no genuine source fixture committed.
- Verification: new exact-HEAD full CI underway; log/report must distinguish historical code CI `40209473762` at reviewed SHA from new remediation CI. Container Java `21.0.12`, project requires Java 25; direct local Maven/OpenSpec/Emulator cannot be claimed. Await new GitHub CI rather than inferring PASS.
- Source architecture decision requested: secure written Aena use/export permission incl minimal structural test fixture, or explicitly approve and validate a current permitted airport-wide alternative with airport-IATA identities. If not attainable, hold work as `NEEDS_SOURCE_DECISION`; no RT-2/RT-3 or PR merge.


## 2026-10-25T16:29Z — remediation code exact-SHA verification and source gate
- Code remediation SHA `1e9ec42f3aa63c29c7fa30b269969a80d67d409b`, GitHub CI https://github.com/bambuchastudent/airscan-skill/actions/runs/40211572694 **9/9 PASS**: java-and-contract, firestore-emulator, openspec, graphify-java, serena-java, java-symbol-smoke, alloy-bootstrap, tlc-bootstrap, dafny-bootstrap.
- CI logs: `./mvnw -B -ntp spotless:check` PASS; `./mvnw -B -ntp checkstyle:check` PASS; `./mvnw -B -ntp clean verify` PASS (**19/19 root**); `./mvnw -B -ntp -f worker/pom.xml clean verify` PASS (**4/4 worker**); `./mvnw -B -ntp -Pfirestore-emulator verify` PASS (**5/5 IT**), zero errors/failures/skips. Two synthetic excerpt parser tests are included in worker 4/4. Correct worker dependency file present and nonempty/readable, `Worker central Google SDK isolation: PASS`. Strict archived/changes OpenSpec, Graphify/Serena baseline smoke PASS. Bootstrap Alloy/TLC/Dafny PASS, not route proofs.
- Subsequent documentation-only closeout commit requires its own exact-HEAD CI before describing that HEAD as verified. OpenSpec 0.1, 0.2, 0.5 [x]; 0.3, 0.4 [ ]. Public readability is not Aena automated-use permission. **NEEDS_SOURCE_DECISION**; draft PR, do not merge or begin RT-2/RT-3.


## 2026-10-26T13:25Z — PR #8 manual one-shot Aena import after owner decision
- Read architect decision https://github.com/bambuchastudent/airscan-skill/pull/8#issuecomment-6400275771 **before edits**. It replaces unattended-crawler authorization prerequisites with human-operated browser save/DOM export; do not interpret as unconditional reproduction/redistribution rights.
- Same branch and PR #8, base remains `301d979f66b765651303337876fe8998a2b2ca99`. Accepted OpenSpec 0.1, 0.2, 0.5 domain, provider and query semantics **not changed**.
- Added `worker/src/main/java/dev/airscan/worker/aena/AenaDomCatalogParser.java` and `AenaCatalogImportCli.java`; jsoup 1.23.2 worker direct dependency, root test-scoped dependency (root tests compile worker sources). No network, auth, lease, outbox, protocol, Firestore, fares or cloud changes.
- Java CLI validates local user-saved HTML; recognizes destination tables or headed card lists, rightmost IATA, source-listed carriers or UNKNOWN, duplicates and missing identities, compared to source-published count. Normalized deterministic sorted routes, source URL/ID, source file SHA-256, capture timestamp and diagnostics. Writes immutable versioned JSON; `latest.json` replaced by atomic filesystem rename **only when reconciled, count-matching complete**. Partial report recorded separately and leaves latest intact.
- `scripts/export-aena-dom.js` downloads current rendered `<main>` from the user's own browser, no fetch. `docs/aena-manual-import.md` has executable Maven command and local-only capture steps. `worker/src/test/resources/aena/vlc-browser-table-structural-example.html` is a **constructed** semantic HTML fixture, not genuine Aena markup; cannot pass 0.4 without user-captured real DOM evidence and a legally minimal source-native fixture. Real Aena live page 2026-10-26 displayed 81 destinations, 37 airlines; previous 84 demonstrates count volatility. Direct container request to Aena still fails DNS.
- CI runs and exact SHA verification to be appended after final code and evidence changes; do not claim all gates passed merely because baseline CI did.
- Gate: 0.3 public/manual workflow proposed but unproven against real browser DOM; 0.4 genuine structural fixture unverified. Both **unchecked**. Source decision itself resolved (manual), but structural evidence remains a blocker. Never mark READY solely from synthetic fixture tests.


## 2026-10-26T13:30Z — manual DOM CLI verification at exact code/docs SHA
- GitHub exact-code+OpenSpec+documentation SHA `e2b1ed9f6265dbbf16241c24052526a415e8d76f`, CI https://github.com/bambuchastudent/airscan-skill/actions/runs/40330470134 — **9/9 PASS**, verified from actual GitHub job list and logs. `java-and-contract`, `firestore-emulator`, `openspec`, `graphify-java`, `serena-java`, `java-symbol-smoke`, `alloy-bootstrap`, `tlc-bootstrap`, `dafny-bootstrap` all green.
- `./mvnw -B -ntp spotless:check`: PASS; `./mvnw -B -ntp checkstyle:check`: PASS; `./mvnw -B -ntp clean verify`: **19/19 PASS**; `./mvnw -B -ntp -f worker/pom.xml clean verify`: **10/10 PASS** (6 `AenaDomCatalogParserTest`, 2 prior `AenaSanitizedExcerptParserTest`, 2 worker baseline); `./mvnw -B -ntp -Pfirestore-emulator verify`: **5/5 PASS** (4 protocol, 1 central-store IT); all zero failed/errored/skipped. Existing `worker/worker-dependencies.txt` presence/readability and `Worker central Google SDK isolation: PASS` verified in CI.
- Strict OpenSpec archived+active validations PASS. Graphify/Serena jobs PASS existing smoke, not a route DOM selector/adapter proof. Baseline Alloy/TLC/Dafny jobs PASS, **not new route-domain proofs**. The failed earlier CI `40329353326` was a test fixture index typo `UNKNOWN` for FKB route, fixed in subsequent commit; intermediate CI `40329822418` PASS.
- The new tests use a **synthetic HTML representation**, not a captured copy of the actual Aena DOM. Neither 10 green worker tests nor the source-advertised count of 81 confirms that the current Aena page's true DOM elements are selected. `0.3` and `0.4` intentionally **unchecked**. Manual capture steps and Aena legal limitations are in `docs/aena-manual-import.md`. Source extraction/reproduction rights remain bounded to user's local manual operation, no redistribution claim.
- Status: `NEEDS_REAL_AENA_DOM_EVIDENCE`. Request independent reviewer assess implementation plus remaining source fixture gate. Keep draft, no RT-2 or RT-3.


## 2026-12-13T12:26Z — RT-1 live semantic table verification (Dot / local Qwen assistance)

- Scope: add-route-topology 0.3/0.4, PR #8 baseline `7274200`; worker parser and regression tests only. Source is a browser-rendered local capture, never a new network acquisition path. See [iteration evidence](iterations/2026-12-13T1226Z-aena-rendered-semantic-table.md).
- Verified baseline 0 and `PARTIAL`; new Java 25 CLI yields 87 and `COMPLETE`; exact reconciliation with an independent browser mapping: 87 airports, 32 labels, 128 pairs, no rejects or duplicates. Worker compile plus 12/12 JUnit PASS. OpenSpec 1.14.0 strict and diff whitespace checks PASS. Maven environment DNS failed; no local full CI run. Graphify/Serena not installed in this workspace; exact symbol references checked. No formal transition/model changed.
- Full DOM, source-native excerpt and browser mapping stay private and untracked. Public automated tests use independently authored markup. Independent acceptance and CI pending; do not merge or start RT-2/RT-3.


## 2026-12-13 — RT-1 separate Qwen review

- Reviewed exact `cf72455295d521fe571e086b358dcf3bd9a0fb56` for OpenSpec 0.3/0.4 using local Qwen 4 in a fresh conversation, supplying the Java/test diff and measured evidence only. Qwen returned READY_WITH_FOLLOWUPS. [Review report](../reviews/add-route-topology/2026-12-13-qwen-rt1-review.md).
- Verified the legacy-row allegation against its explicit guard and discarded it. Carrier selector matches the captured layout; the finding is a drift risk, not an observed loss. Raw private capture/excerpt not provided to the model; it did not repeat local tests. No production code, formal proofs, checkboxes, merge state or release gates changed.

## 2026-12-13 — RT-2/RT-3 local prototype + RT-4 map

- Added manual topology/positive-date payloads and local REST plus map under OpenSpec add-route-topology. See [iteration evidence](iterations/2026-12-13T1250Z-vlc-route-date-map.md).
- Verified packaged JDK 25 worker → authenticated HTTP → Firestore emulator → API: exact Aena 87/128; POZ 17 December positive, all routes unknown on 18 December. Verified all coordinate joins and date/filter interactions with a DOM harness. Local emulator 6/6, worker 12/12, selected root 25/25, Checkstyle and OpenSpec strict pass. Legacy MCP Mockito self-attach and hosted browser access to local app were unavailable; no claims of independent full acceptance or deploy.

### 2026-12-13T1300Z — Dot, destination selector (OpenSpec 0.17)
- Move destination search and list below the SVG, preserve date semantics and show the selected status. Separate geometry loading from the catalog.
- PASS: OpenSpec strict, Node syntax, diff whitespace, synthetic DOM selector with failed geometry, saved HTTP response DOM with 87 routes and Dec 17/18 checks. Chromium 131 at 390/1366 px verified POZ selection, route highlight, date-status update, no horizontal overflow; map asset 404 preserved search/selection. Offline attachment still rendered a static map and 87 directions with JavaScript disabled.
- UI-only change; no invariant or formal-model changes. Graphify/Serena not installed on this executor; checked REST resource and all affected HTML/JS/CSS references directly. No real Android ChatGPT verification, merge, or public deployment. RT-2/RT-3 independent Qwen review remains separate.

### 2026-12-13T1344Z — Dot + local Qwen, manual Infovuelos (0.18/0.19)
- Verified actual VLC departures result, advertised 274 for Dec 13–14; 20 then 40 desktop rows after one manual expansion. Imported 39 route/date/listed-carrier observations; 38 on 23 destinations matched topology, CAI was not in the snapshot. No rows from Dec 14 were loaded into this sample; this means unknown.
- Added rendered-DOM-only exporter, authenticated worker batch, Valencia-local date bounds, carrier/source display and scheduled-only filter. Aircraft counts and operating carriers are not inferred.
- PASS: strict OpenSpec, synthetic DOM schedule/selector tests, 4 VlcCatalog + 12 worker tests, and live Mac Chrome backed by an isolated Firestore emulator and authentic private observations. Synthetic fixture is independently constructed, not copied from Aena.
- Qwen tasks: parser structure and independent rules review, then exporter review. Adopted 24 h staleness and explicit skipped/collapsed/unloaded reports; day/carrier dedup is intentional for an existence query, not a flight-count claim. Graphify and Serena pre-checks attempted; their Python launcher environments could not import graphify/mcp. Scoped symbol cross-reference and tests used instead. No invariant change, cloud deployment, merge or raw source publication.

### 2026-12-13T1351Z — Dot + local Qwen, scanner and multi-day export (0.20/0.21)
- Live multi-day Bilbao result revealed independent .listado containers; first iteration exported only the first. Fixed traversal, reset date per container, added paired departure time and marketed flight number and an independent search view on the same backend. The universal map remains available without city lock-in.
- PASS: strict OpenSpec, synthetic two-container exporter, map and scanner JS tests; Java route suite 5/5, prior Qwen-triggered worker build/tests 12/12. Mac staging Firestore/worker loaded the private 42-row 8-day export; date-filtered BIO REST returned 37 source listings on all seven selected days, four source-listed labels, unrelated AMS range UNKNOWN. Headless Chrome exercised Bilbao via the same form handler, showing 7/7 dates. No raw timetable committed.
- Qwen invoked the bounded verifier for the prior import slice and separately reviewed this scanner diff. Its concern about group mixing/BIQ did not reproduce: REST is destination-filtered, Bilbao resolves to BIO, proven by the actual Chrome/API check. No formal acceptance or merge; failed Wrapper CI is a separate issue.

### 2026-12-13T1404Z — Dot + local Qwen, optional Cirium Sky (0.22/0.23)
- Published OpenAPI verified: direct route departures by IATA/date, raw Authorization token, JSON scheduledFlights and appended/inline references. Route/airport access is Contract-only.
- Opt-in loopback endpoint, explicit scanner submit, seven dates, single concurrent search, 14 calls/minute, fixed origin/no redirects, bounded response and preserved local snapshots. No real credentials or paid activation; 0.23 remains open.
- Qwen reviewed host/origin, limits and failure semantics. Added numeric port validation and distinct messages for checked-empty versus unchecked dates. Missing Origin is allowed for local CLI under loopback bind; a foreign browser Origin and external Host are denied. Partial days are retained. The documented 48-character token alphabet check verifies syntax only, not entitlement.
- PASS: OpenSpec strict, scanner DOM including degraded/partial behavior, 10 focused Java tests (5 preexisting route tests + 5 provider/local guard tests), using only a local fake provider. Graphify Python API mismatch and Serena connection close blocked those optional navigators; used scoped source/reference inspection. No formal model changes.

### 2026-12-13T1454Z — Qwen + Dot: free live source (0.24/0.25)
- Confirmed RapidAPI Basic advertises zero monthly price, 400 API units hard limit, 12-hour FIDS windows. Tier 2 per vendor OpenAPI. One week uses at most 28 units; cached windows serve other destinations with no requests. Persistent reserve-before-request ledger caps attempts at 180 per rolling 32 days; tests verify restart and corrupt-ledger behavior. No vendor data is persisted.
- Local Qwen authored the focused AeroDataBoxRows parse method. Dot corrected lookup of number at the row root, documented cargo and status fields, malformed/unknown and empty distinctions, and the half-open boundary before integrating that method into the worker-independent scanner adapter.
- PASS: OpenSpec strict, scanner DOM with partial fallback/no request on open, nine Java tests including two destination filters with only two window calls, and packaged AirScan on a private Mac test port. Chrome showed all seven previously imported Bilbao days with AeroDataBox visibly not connected. Valid external key/coverage not yet checked. No purchase/account registration, Git write by Qwen, raw timetable, token, or cloud deployment.

### 2026-12-13T1510Z — Dot + local Qwen, Aena-only browser import (0.26)
- User selected Aena over external APIs. Disabled provider POSTs and kept the same city/date search. Added explicit loopback upload, original source/date checks, archived normalized records, and exact-byte dedup under the local importer principal.
- Local Qwen reviewed approval, ordering and hashing. Its origin concern did not reproduce: the helper enforces loopback Host plus exact Origin and the import forbids absent Origin; verified by tests and an actual HTTP 403. Logical equivalence and multi-instance dedup are deliberately out of scope. The 14-day rule is about the captured interval, not proof of freshness.
- PASS: strict OpenSpec, scanner and exporter DOM checks, 9 focused Java tests, staging emulator HTTP upload and search, original Bilbao exact repeat returned ALREADY_IMPORTED, synthetic sample accepted only on separate staging, and Chrome showed both existing Bilbao dates and the import panel. No external traffic or account activity.

- 2026-12-13: [Aena direct bookmarklet](iterations/2026-12-13T1522Z-aena-direct-transfer.md): local Qwen handshake; Chrome and loopback API staging passed with synthetic DOM.

- 2026-12-13: [All destinations for 16 Dec](iterations/2026-12-13T1552Z-aena-day-reconciliation.md) and [horizon, date view, and fare adapter](iterations/2026-12-13T1600Z-aena-horizon-and-fares.md). Added the independent temporal-trip OpenSpec for onward and return planning.

- 2026-12-13: [Map route and endpoint interactions](iterations/2026-12-13T1624Z-aena-map-interactions.md), live check including response ordering.
