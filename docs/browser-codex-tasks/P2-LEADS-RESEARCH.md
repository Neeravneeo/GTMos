# P2 — Leads, CSV import, and research

[Task index and PR checklist](README.md)

Start workspace-backed work after P1. Pure parser tests and fixtures can start earlier.

- [ ] **P2.1 — Lead model and offer facts.** Extend workspace-scoped accounts, contacts, lead detail, offer facts, and campaign target criteria. Preserve records from the prototype. Define normalized identifiers and which fields can be edited.
- [ ] **P2.2 — CSV preview and import.** Define supported headers and limits. Return row-level validation and duplicate decisions in preview. Apply confirmed rows with consistent results on retry and clear per-row outcomes. Test malformed input, mixed valid/invalid rows, duplicates, concurrency, and workspace isolation.
- [ ] **P2.3 — Research source intake.** Save source URLs, retrieval status and timestamps, and evidence linked to extractable facts. Enforce public destinations and revalidate redirects. Bound request time and content size. Return partial results and explicit unknowns.
- [ ] **P2.4 — AI extraction.** Add a typed adapter after P0.4 passes. Validate outputs and require supporting evidence for any saved claim. Treat page text as untrusted input, reserve quotas before calls, and return understandable provider or quota errors.

**Handoff:** Give Desktop Codex the lead detail, import preview/apply, and research status contracts. Antigravity verifies deduplication, isolation, and unsupported claims stay unknown.
