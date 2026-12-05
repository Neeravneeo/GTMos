# P2 — Leads, CSV import, and research

[Task index and PR checklist](README.md)

Start workspace-backed work after P1. Pure parser tests and fixtures can start earlier.

- [ ] **P2.1 — Lead model and offer facts.** Extend workspace-scoped accounts, contacts, lead detail, offer facts, and campaign target criteria. Preserve records from the prototype. Define normalized identifiers and which fields can be edited.
- [ ] **P2.2 — CSV preview and import.** Define supported headers and limits. Return row-level validation and duplicate decisions in preview. Apply confirmed rows with consistent results on retry and clear per-row outcomes. Test malformed input, mixed valid/invalid rows, duplicates, concurrency, and workspace isolation.
- [ ] **P2.3 — Research source intake.** Save source URLs, retrieval status and timestamps, and evidence linked to extractable facts. Enforce public destinations and revalidate redirects. Bound request time and content size. Return partial results and explicit unknowns.
- [ ] **P2.4 — AI extraction.** Add a typed adapter after P0.4 passes. Validate outputs and require supporting evidence for any saved claim. Treat page text as untrusted input, reserve quotas before calls, and return understandable provider or quota errors.

**Handoff:** Give Desktop Codex the lead detail, import preview/apply, and research status contracts. Antigravity verifies deduplication, isolation, and unsupported claims stay unknown.

### Lead detail and offer facts

Within an authorized workspace, GET `accounts` lists accounts and GET `leads/{id}` returns the lead with account ID, job title and notes. PATCH that lead with job_title and/or notes. Existing names, companies and contact endpoints retain their original values. Company matching trims whitespace and ignores ASCII case inside the workspace. Contact indexes use trimmed, lowercased email and LinkedIn values. Legacy duplicate contacts keep separate IDs.

GET `offer-facts` returns the latest version or version zero with empty facts. Owners and admins can PUT a full replacement with the observed version. A stale edit returns 409. Optional fields include service_offer, buyer_problem, delivery_scope, portfolio_urls, target_company_criteria, buyer_roles, geographies, exclusions and desired_next_step. Each proof point requires claim, HTTPS source_url and confirmed=true. Every successful update appends a version.
### CSV API

POST `/api/workspaces/{workspace}/imports/preview` with `{"csv":"name,company,email\nExample,Agency,example@example.com"}`. Supply 1–100 data rows, up to 16,000 UTF-8 bytes. Headers are case-insensitive and unique. Require name and company and at least one of email and linkedin. Quoted fields, escaped quotes, a UTF-8 BOM and CRLF are accepted. Invalid headers or malformed quoting return 400. The response includes a preview ID and ordered row outcomes (ready, invalid or duplicate). Within-file duplicates match a prior valid row on trimmed, case-insensitive email or LinkedIn URL. Workspace matches use the same fields. Preview does not create leads.

Confirm by posting JSON `{}` to `/api/workspaces/{workspace}/imports/{id}/apply` within one hour using the same actor. Applying rechecks workspace duplicates inside the write transaction and returns created, duplicate or invalid per row. Retrying an applied preview returns the stored result. Unknown and foreign imports return 404. Expired pending previews return 410.

### Research intake API

POST `/api/workspaces/{workspace}/leads/{lead}/research` with a JSON object containing `urls`, an array of one to three HTTPS URLs. Each item has a five-second deadline, a 64 KiB response limit including headers, and up to three redirects. The Worker resolves IPv4 addresses, requires a public destination at each hop, and connects to the checked address using TLS for the original hostname. Sites that require unsupported transfer encodings, IPv6, or unavailable network routes can return unknown.

A 201 response contains the batch status (retrieved, partial, or unknown) and ordered sources. Each retrieved source ID identifies evidence for that lead with its requested URL, final URL, check time, and up to 2,000 characters of text. Unknown sources carry a reason and a null excerpt. GET on the same route lists persisted results. Extracted claims are a separate P2.4 contract.
