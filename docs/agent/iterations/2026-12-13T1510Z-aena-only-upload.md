# Aena-only scanner import
- OpenSpec 0.26. The scanner shows accepted Infovuelos observations only. Upload a manually exported JSON directly from the scanner; a missing route date remains unknown.
- Server authenticates the local-mode boundary (explicit flag, loopback Host and exact browser Origin), validates limits/source/date/rows prior to write, then uses a dedicated local principal and the existing job/lease/archive path. No site fetching, hidden worker token or new credentials.
- Evidence: Java/JS/strict OpenSpec, actual staging HTTP proof that a valid upload is immediately searchable, a duplicate isn't submitted twice, and a foreign Origin is denied. Chrome tested visibility of the panel and existing Bilbao week. Function reviewed by local Qwen.
- Scope: local, already authorized exports only, positive-only evidence. Imported data are scoped to the current emulator dataset; reimport the original file if needed after reset. A full automatic Aena feed remains unavailable.
