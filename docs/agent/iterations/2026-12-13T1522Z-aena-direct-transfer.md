# Aena direct transfer (VLC)
- Local Qwen4 authored the inter-window handshake. Corrected its source URL and row field checks, cross-origin window access, and loopback preview ports before integration; Java import validation and CORS are unchanged.
- OpenSpec 0.27: explicit bookmarklet execution; only rendered positives transferred in memory; explicit local confirm; file fallback. 0.28 remains open: no real-site bookmarklet execution yet.
- Node scanner, Infovuelos exporter and two-window transfer tests passed. Strict OpenSpec and the isolated Java 25 Maven package passed. Isolated Chromium exercised the actual packaged bookmarklet URL with a synthetic official-origin DOM and a real local staging Firestore import; verified the row was absent before confirmation.
- Existing port 8080 and its dataset were left alone. Preview uses 19280/19289, rebuilt from genuine baseline data after the synthetic integration check.
