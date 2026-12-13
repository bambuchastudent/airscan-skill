# VLC destination selector
- Goal: make the list a reliable alternative to small map points (OpenSpec add-route-topology, task 0.17).
- Change: the searchable list is below the map at all viewport widths. Selecting shows date status and highlights the route. Geometry failure does not block the list.
- Evidence: `node --check .../airscan-map/map.js`, `node scripts/verify-route-map.cjs` with jsdom 26, strict OpenSpec and `git diff --check`. Chromium 131 desktop/mobile-width testing used the offline demo and a fixture-backed HTTP asset-404 scenario. At 390 px and 1366 px, POZ selected the line and changing Dec 17 to Dec 18 showed unknown. Static offline map/list remained visible with JavaScript disabled.
- Scope unchanged: catalog/availability API, source rules, and private raw/snapshot data. No production deployment. Actual Android in-app HTML preview unverified. Next: review the draft, then retest on the actual device.
