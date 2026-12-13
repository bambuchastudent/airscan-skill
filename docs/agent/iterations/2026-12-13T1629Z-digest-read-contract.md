# AirScan: digest read contract and merge gate

- Verified the running local read-only page and schedule endpoint. BIO Dec 17: six observations across four departure times, 93 ms. IBZ Dec 16: 49 ms. BIO Dec 27: UNCOVERED / UNKNOWN.
- Local Qwen reviewed the read contract. The documentation separates observed schedules, topology, and cached indicative fares; partial/unknown data is never stated as confirmed absence. Qwen's broad claim that an absent route always means UNCOVERED was not carried over: an unknown destination may return HTTP 404.
- GitHub CI for `fee9f81` failed at Spotless and did not execute the main Java verification job. Applied repository formatting to the four identified files and verified Spotless locally. Full CI at the new head is still required before merge. No backend restart was needed for formatting or documentation.
