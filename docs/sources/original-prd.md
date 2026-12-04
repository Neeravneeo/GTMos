# Product Requirements Document (PRD): AI GTM OS

* **Product Name:** AI GTM OS (Go-to-Market Operating System)
* **Document Status:** Draft v1.0 (Engineering & Product Alignment)
* **Target Business Model:** Hybrid B2B SaaS + Tech-Enabled Done-for-You (DFY) Agency ("Cyborg Pod")
* **Core Philosophy:** *"Founder inputs intent, the Agent Swarm does the heavy lifting, Founder approves."*

---

## 1. Executive Summary & Vision

### 1.1 Problem Statement
B2B companies currently stitch together 5 to 7 fragmented, expensive tools (e.g., Clay for enrichment, Apollo for leads, ChatGPT for copy, Notion for playbooks, HubSpot for CRM, Gong for coaching) and still require manual human labor (interns, SDRs, and managers) to operate them. This results in:
1. **Slow Time-to-Launch:** Taking 1 to 2 weeks to research an ICP, build clean lists, and launch campaigns.
2. **Generic Outreach & Hallucinations:** Pure LLM tools produce generic "AI slop" that ruins domain reputation and fails to follow proven sales frameworks.
3. **Human Ceilings:** A 3-person human pod (1 Supervisor + 2 Interns) caps out at ~40 to 50 personalized touches/day and 10 to 15 meetings/month, with knowledge lost whenever staff turn over.

### 1.2 Product Vision
**AI GTM OS** is an AI-native, multi-agent Go-to-Market Operating System that consolidates strategy, live account research, buying-signal detection, hyper-personalized multi-channel outreach, CRM management, and call coaching into a single autonomous platform.

### 1.3 Dual-Revenue Operating Model
The platform is architected from Day 1 to support two revenue engines using the exact same codebase:
* **Self-Serve / B2B SaaS:** Founders and sales leaders manage their own autonomous GTM pipelines via a 1-click approval workflow.
* **Done-for-You (DFY) "Cyborg Pod" Mode:** Multi-tenant workspaces allowing a lean 3-person internal agency pod (1 Strategist/Supervisor + 2 Operators) to execute complete GTM campaigns for 10 to 15 paying B2B clients simultaneously.

---

## 2. Target User Personas

| Persona | Primary Pain Point | How They Use AI GTM OS | Primary Success Metric |
| :--- | :--- | :--- | :--- |
| **1. Solo / Technical SaaS Founder** | Great product, no sales team, hates cold outreach, zero time. | Enters product URL, picks a Guru Playbook, spends 15 mins/day clicking **"Approve All,"** and takes booked calls. | Qualified meetings booked per week ($> 10/$week). |
| **2. VP of Sales / RevOps Lead** | SDRs waste 3+ hours/day researching; no time to review 50 call recordings/week. | Uses the 30-second Account Research Engine for rep prep and the AI SDR Manager to auto-score calls and draft follow-ups. | Pipeline per rep and win-rate lift ($+20\%$). |
| **3. DFY Agency Pod (Founder's Office + Operators)** | Traditional agencies hit margin ceilings at 2 clients per Account Manager. | Uses multi-tenant Agency View to orchestrate Agent Swarms across 10 to 15 client workspaces with centralized QA approval queues. | Active paying clients managed per pod ($10$ to $15+$). |

---

## 3. Core Product Philosophy & Scope

### 3.1 Non-Negotiable Product Principles
1. **Single-Prompt Entry:** Onboarding requires only a company website/description and a target market.
2. **Human-in-the-Loop (HITL) Approval:** No outbound email, LinkedIn message, or client proposal goes out without explicit user approval (or an opt-in autopilot rule).
3. **Deterministic Strategy + Probabilistic Execution:** Strict frameworks (OKF) constrain generative AI so copy never violates pricing, ICP, or brand guardrails.
4. **Compounding Memory:** Every reply, objection, and closed call feeds back into the vector memory so campaigns improve automatically every week.

### 3.2 Scope Boundaries (MVP vs. Future)
* **In Scope (V1 - V3):** Onboarding Command Center, Guru OKF Playbook Generator, Scatter-Gather Account Research Engine, Signal-Based Lead Engine, Multi-Channel Demand Gen Copilot + Deliverability Guardrails, AI SDR Manager + 2-Minute Proposal Engine, Unified CRM & Multi-Tenant Agency Dashboard.
* **Out of Scope (Deferred to V4 / Year 2):** Module 1.7 (Two-Sided Demand Generation Freelancer/Agency Marketplace).

---

## 4. Functional Requirements (Module by Module)

### Module 1: Command Center & Single-Prompt Onboarding
* **User Story:** As a founder, I want to type my website URL or a 2-sentence product summary and immediately receive a structured GTM workspace without configuring complex forms.
* **Functional Specs:**
  * **FR-1.1:** Single input box: *"What do you sell, and who do you want to reach?"* (accepts URL, pitch deck PDF, or raw text).
  * **FR-1.2:** Automated website scraper extracts value proposition, pricing tiers, case studies, and brand tone into the workspace's **Shared Memory State**.
  * **FR-1.3:** User selects a **Guru Framework** (e.g., *Alex Hormozi $100\text{M}$ Leads*, *Aaron Ross Predictable Revenue*, *Challenger Sale*, or *Custom*).
* **Acceptance Criteria:** Workspace initializes and displays editable core product facts (Offer, Pricing Guardrails, Proof Points) in $< 20\text{ seconds}$.

---

### Module 2: GTM Playbook Generator & "Guru Engine" (OKF Layer)
* **User Story:** As a user, I want my GTM strategy generated using proven, deterministic sales frameworks rather than generic AI advice.
* **Functional Specs:**
  * **FR-2.1 (OKF Rule Store):** Maintain versioned, structured Open Knowledge Format (OKF) rulebooks encoding elite GTM methodologies:
    * *Hormozi Engine:* Value Equation, Grand Slam Offer structure, Core Four lead channels, Rule of 100 pacing.
    * *Predictable Revenue Engine:* Cold Calling 2.0 referral emails, SDR/AE handoff definitions.
    * *MEDDIC / Discovery Engine:* Qualification scoring rubrics.
  * **FR-2.2 (Playbook Outputs):** Generate and persist structured JSON + human-readable views for:
    1. Ideal Customer Profile (ICP) filters (Industry, Headcount, Revenue, Geo, Tech Stack).
    2. Buyer Personas (Titles, KPIs, Pain Points, Buying Triggers).
    3. Total Addressable Market (TAM) estimate & Top 5 Competitors.
    4. Messaging Matrix, Objection Battlecards, Cold Email Sequences, LinkedIn Sequences, Call Scripts, and a 90-Day GTM Plan.
  * **FR-2.3 (Anti-Hallucination Guardrails):** Enforce hard constraints (e.g., forbidden phrases, exact price boundaries, verified case study citations only) that downstream Copywriter Agents cannot override.
* **Acceptance Criteria:** Complete playbook renders in $< 90\text{ seconds}$; modifying any rule in the Playbook automatically updates the JSON state consumed by Researcher and Copywriter Agents.

---

### Module 3: AI Account Research Engine & Signal-Based Lead Engine (Scatter-Gather)
* **User Story:** As a sales rep or operator, I want to enter any company name and get a 30-second dossier—and continuously receive warm leads triggered by live buying signals.
* **Functional Specs:**
  * **FR-3.1 (30-Second Account Research Engine):** Given a company domain/name, trigger parallel Scatter-Gather workers to fetch and synthesize:
    * Estimated Revenue & Funding History.
    * Active Hiring Signals (e.g., open SDR, VP Sales, or Engineering roles).
    * Tech Stack (CRM, analytics, cloud, marketing tools).
    * Key Decision Makers (verified work email + LinkedIn URL).
    * Recent News / Executive LinkedIn Activity.
    * Inferred Pain Points, Competitors, 3 Outreach Angles, and 1 tailored Icebreaker.
  * **FR-3.2 (Waterfall Enrichment Pipeline):** Query multiple data providers sequentially/in parallel (Provider A $\rightarrow$ Provider B $\rightarrow$ Live Web Verification $\rightarrow$ SMTP/MX email verification) to achieve $\ge 97\%$ email deliverability and zero generic `info@` addresses.
  * **FR-3.3 (Signal-Based Radar):** Scheduled background workers continuously monitor target ICP accounts for 6 core triggers:
    1. Hiring key roles (SDRs, RevOps, Marketing).
    2. Funding rounds / M&A announcements.
    3. Executive job changes (new VP Sales / CMO in first 90 days).
    4. CEO/Founder LinkedIn posts mentioning target pain points.
    5. Office / Geographic expansion.
    6. Tech stack installation or migration.
  * **FR-3.4 (Trojan Horse Asset Generator):** Automatically assemble a branded 1-page PDF/Web Mini-Audit for each qualified prospect (e.g., *"3 GTM Gaps We Spotted at [Prospect Company]"*) to use as a zero-friction wedge offer.
* **Acceptance Criteria:** Single-company research brief completes in $\le 30\text{ seconds}$; batch enrichment supports $\ge 1,000\text{ leads/hour}$ per workspace; invalid/bounced emails are automatically filtered out prior to queueing.

---

### Module 4: AI Demand Gen Copilot, Approval Queue & Deliverability Engine
* **User Story:** As a founder, I want the AI to draft hyper-personalized multi-channel sequences and warm DM replies so I only have to review and click "Approve."
* **Functional Specs:**
  * **FR-4.1 (Autonomous Campaign Drafting):** Copywriter Agent ingests Strategy JSON (Module 2) + Enriched Signal Leads (Module 3) to draft multi-step Email + LinkedIn sequences incorporating the specific trigger event and Trojan Horse link.
  * **FR-4.2 (1-Click Approval Queue — "Founder Bas Approve Kare"):**
    * Batch review UI with side-by-side view of: Prospect Signal, Research Brief, and Drafted Sequence.
    * Actions: `Approve All`, `Approve Selected`, `Edit & Train` (saves user edits to memory), and `Reject with Reason`.
  * **FR-4.3 (Deliverability Infrastructure):**
    * Automated multi-domain / multi-inbox rotation (configurable daily send caps per inbox, e.g., max 30 to 40 emails/day/inbox).
    * Built-in email warmup health monitor (auto-pauses any inbox if bounce rate $> 2\%$ or spam score spikes).
    * **AI Spintax Engine:** Dynamically varies phrasing and sentence structure across every outbound email so no two emails share identical fingerprints.
  * **FR-4.4 (Sub-60-Second Speed-to-Lead & Unified Inbox):**
    * Classifies incoming replies into: `Interested`, `Objection`, `Referral`, `Out of Office`, `Not Interested / Unsubscribe`.
    * Instantly drafts contextual responses (with calendar booking links for `Interested` leads) and pings the user for 1-click send (or auto-books if autopilot is enabled).
  * **FR-4.5 (Inbound & Founder Content Copilot):** Extracts real buyer pain points from call transcripts and drafts daily LinkedIn posts and bi-weekly Lead Magnets aligned with the active campaign.
* **Acceptance Criteria:** Zero messages sent without approval when HITL mode is active; positive replies surfaced with a ready-to-send booking response in $< 60\text{ seconds}$.

---

### Module 5: AI SDR Manager, Call Coach & 2-Minute Proposal Engine (HNSW Vector DB)
* **User Story:** As a sales leader or founder, I want every sales call automatically scored against winning calls, with instant coaching feedback and an auto-drafted custom proposal within 2 minutes of hanging up.
* **Functional Specs:**
  * **FR-5.1 (Call Ingestion & Vectorization):** Integrate with Zoom, Google Meet, and Microsoft Teams to ingest recordings, generate speaker-diarized transcripts, chunk into embeddings, and index in the **HNSW Vector DB**.
  * **FR-5.2 (Automated Call Scoring & Coaching):** Compare each call semantically against top-performing closed-won calls and the selected OKF rubric (e.g., MEDDIC). Output:
    * Discovery Quality Score ($0$ to $100$).
    * Objection Handling Breakdown (specific timestamps where rep missed or succeeded).
    * Missed Questions & Actionable Coaching Tips.
    * Auto-generated follow-up email pushed directly to the rep's drafts.
  * **FR-5.3 (2-Minute Proposal Engine):** Within 120 seconds of call completion, synthesize buyer pain points, timeline, and budget from the transcript against the company's OKF pricing rules to output a customized proposal/summary doc ready for 1-click approval and send.
  * **FR-5.4 (Closed-Loop Learning):** Push winning talk tracks and recurring buyer objections back into the **Shared OS Memory State** so the Strategist and Copywriter Agents automatically refine future cold emails and LinkedIn posts.
* **Acceptance Criteria:** Vector similarity lookup across historical call chunks executes in $< 200\text{ ms}$; coaching scorecard + follow-up draft + proposal draft ready within $120\text{ seconds}$ of recording upload.

---

### Module 6: Unified CRM, Analytics Dashboard & Cyborg Pod Multi-Tenant View
* **User Story:** As a founder or agency director, I want a single command center tracking pipeline, ROI, and multi-client operations without paying for an external CRM.
* **Functional Specs:**
  * **FR-6.1 (Native Autonomous CRM):** Auto-updates lead stages (`Signal Detected` $\rightarrow$ `Queued` $\rightarrow$ `Contacted` $\rightarrow$ `Replied` $\rightarrow$ `Meeting Booked` $\rightarrow$ `Proposal Sent` $\rightarrow$ `Closed Won/Lost`) with zero manual data entry.
  * **FR-6.2 (Live Analytics & Split-Test Engine):** Tracks reply rates, positive reply rates, meeting conversion rates, and revenue attribution across ICP segments and Guru frameworks—automatically recommending budget/volume shifts to top-performing variants.
  * **FR-6.3 (Bi-Directional External CRM Sync):** Optional webhook/API sync with HubSpot and Salesforce for enterprise buyers who must retain legacy CRMs.
  * **FR-6.4 (Cyborg Pod / Agency Multi-Tenant Workspace):**
    * Workspace switcher supporting $15+$ isolated client environments (strict data & vector namespace isolation).
    * Centralized **Supervisor QA Queue** allowing 1 Founder's Office / Strategy Lead to review and approve flagged campaigns across all clients in one feed.
    * Role-Based Access Control (RBAC): `Founder/Admin`, `Agency Director/Supervisor`, `Operator/SDR`, `Client Read-Only/Approver`.

---

## 5. Technical & Multi-Agent System (MAS) Architecture

### 5.1 Agent Swarm Roles & Tool Bindings

| Agent | Responsibility | Primary Data/Retrieval Engine | Output Artifact |
| :--- | :--- | :--- | :--- |
| **Orchestrator Agent ("CEO")** | Intent parsing, task decomposition, workflow state routing, HITL escalation. | Shared OS Memory State (Redis/Postgres + LangGraph) | Task graph & Approval UI payloads |
| **Strategist Agent ("Planner")** | ICP definition, Guru framework mapping, experiment optimization. | **OKF Store** (Structured YAML/JSON Knowledge Base) | Strict Strategy & Guardrail JSON |
| **Researcher Agent ("Miner")** | Live account dossiers, waterfall enrichment, 24/7 signal radar. | **Scatter-Gather Worker Pool** (Async Queues / Parallel APIs) | Verified Lead & Signal JSON |
| **Copywriter Agent ("Voice")** | Cold emails, LinkedIn DMs, Trojan Horse briefs, Spintax, proposals. | OKF Guardrails + HNSW Top-Performer Retrieval | Channel-ready Message Drafts |
| **SDR Manager Agent ("Coach")** | Call scoring, objection extraction, follow-ups, memory updates. | **HNSW Vector DB** (Qdrant / Milvus / pgvector) | Coaching Report + Memory Delta |

### 5.2 Inter-Agent Communication Contract (Anti-Hallucination Schema)
Agents **never** pass unstructured chat prose during core handoffs. All handoffs validate against strict JSON schemas (e.g., Pydantic / Zod) stored in the Shared OS Memory State.

*Example Strategy-to-Researcher Payload:*
```json
{
  "workspace_id": "ws_hr_saas_01",
  "guru_framework": "hormozi_100m_leads",
  "icp_filters": {
    "industries": ["B2B SaaS", "FinTech"],
    "employee_range": [50, 250],
    "geographies": ["US", "UK"],
    "target_titles": ["VP of People", "Head of HR", "COO"]
  },
  "priority_signals": ["hiring_hr_roles", "series_a_b_funding", "new_exec_hire"],
  "guardrails": {
    "min_acv_usd": 12000,
    "max_discount_pct": 15,
    "forbidden_claims": ["guaranteed ROI in 7 days"]
  }
}
```

### 5.3 Data & Retrieval Stack Architecture
1. **Deterministic Layer (OKF + Relational DB):** PostgreSQL for transactional CRM records, RBAC, billing, and versioned OKF Guru Playbooks. Retrieval latency: $< 20\text{ ms}$.
2. **Parallel Discovery Layer (Scatter-Gather):** Distributed worker queues (e.g., Celery / BullMQ / Temporal) executing concurrent API enrichment and headless web scraping with per-provider rate-limit handling and circuit breakers.
3. **Semantic Memory Layer (HNSW Vector DB):** Dedicated multi-tenant vector indexes (partitioned strictly by `workspace_id` + global anonymized benchmark index) storing call transcripts, winning email hooks, and resolved objections. Retrieval latency: $< 200\text{ ms}$ at $10^7+$ vectors.

---

## 6. Non-Functional Requirements (NFRs)

* **Performance & Latency:**
  * OKF structured rule lookup: $< 50\text{ ms}$ ($p95$).
  * HNSW semantic vector search across historical calls/messages: $< 250\text{ ms}$ ($p95$).
  * Single-company AI Account Research brief: $\le 30\text{ seconds}$ ($p95$).
  * Inbound reply classification & draft generation: $< 60\text{ seconds}$ ($p95$).
  * Post-call coaching + 2-Minute Proposal generation: $\le 120\text{ seconds}$ ($p95$).
* **Reliability & Fault Tolerance:**
  * Waterfall enrichment must gracefully degrade if any third-party data vendor times out.
  * Idempotent email sending guarantees zero duplicate emails sent to the same prospect even during worker retries.
* **Security, Privacy & Compliance:**
  * Strict tenant isolation at both relational (Row-Level Security) and vector index (namespace/metadata filtering) layers so Client A's call data never leaks into Client B's prompts.
  * Compliance with GDPR, CAN-SPAM, and CCPA (automated opt-out/suppression lists honored globally within 60 seconds).
  * Encryption at rest (AES-256) and in transit (TLS 1.3) for all OAuth email tokens and call recordings.
* **Unit Economics / Cost Controls:**
  * Model routing: Use fast, low-cost models for classification/extraction/JSON parsing; reserve frontier reasoning models for Guru Playbook synthesis, complex call coaching, and final copy generation.
  * Target compute + enrichment COGS per fully researched and sequenced lead: $\le \$0.15$.

---

## 7. Key Performance Indicators (KPIs)

### 7.1 Product Health Metrics
* **Time to First Approved Campaign:** $< 30\text{ minutes}$ from signup.
* **Draft Approval Rate (Zero-Edit / Minor-Edit):** $\ge 75\%$ of AI-generated drafts approved without full rewrites.
* **Email Deliverability / Inbox Placement Rate:** $\ge 95\%$ primary inbox placement; hard bounce rate $< 2\%$.

### 7.2 Customer & Agency Business Outcomes
* **Positive Reply Rate (Signal-Triggered Outbound):** $5\%$ to $12\%$ (vs. $1\%$ to $2\%$ industry cold baseline).
* **Meetings Booked per Active SaaS Workspace:** $25$ to $50+/$month within 60 days.
* **Cyborg Pod Leverage Ratio:** $\ge 10$ paying DFY clients managed profitably per 3-person internal pod.
* **SaaS Net Revenue Retention (NRR):** $\ge 115\%$ driven by seat/volume expansion.

---

## 8. Phased Implementation Roadmap

### Phase 1: The Wedge MVP (Weeks 1 to 4) — *Intelligence & Strategy*
* **Goal:** Immediate "Aha!" moment for founders + internal tool for DFY Agency "Client Zero."
* **Deliverables:**
  * Single-prompt onboarding & website extractor.
  * **Module 2:** GTM Playbook Generator with 3 launch Guru OKFs (Hormozi, Predictable Revenue, Challenger).
  * **Module 3 (Part A):** 30-Second AI Account Research Engine (Scatter-Gather + Waterfall Enrichment) + 1-page Trojan Horse PDF generator.
  * Basic Approval UI and CSV/JSON export.

### Phase 2: The Execution Engine (Weeks 5 to 10) — *Signals & Autonomous Outreach*
* **Goal:** Connect intelligence directly to pipeline generation; enable the 3-person Cyborg Pod to scale to 10+ clients.
* **Deliverables:**
  * **Module 3 (Part B):** 24/7 Signal-Based Lead Engine (Hiring, Funding, Executive Moves).
  * **Module 4:** AI Demand Gen Copilot, 1-Click Approval Queue, Inbox Rotation, Warmup Guardrails, AI Spintax, and Sub-60s Reply Classifier.
  * **Module 6 (Part A):** Native Lightweight CRM + Multi-Tenant Agency Switcher.

### Phase 3: The Full Operating System (Weeks 11 to 16) — *Coaching & Compounding Memory*
* **Goal:** Close the loop from outreach to revenue with self-improving HNSW memory.
* **Deliverables:**
  * **Module 5:** Zoom/Meet ingestion, HNSW Vector DB indexing, AI SDR Manager Call Coach, and 2-Minute Proposal Engine.
  * Closed-loop feedback pipeline (SDR Manager $\rightarrow$ Shared Memory $\rightarrow$ Strategist/Copywriter auto-tuning).
  * Bi-directional HubSpot/Salesforce sync and full Executive Analytics Dashboard.

### Phase 4: Ecosystem Scale (Year 2 / Future)
* **Deliverables:** Demand Generation Marketplace (Module 1.7), custom user-uploaded OKF Playbooks (creator rev-share), and voice AI SDR capabilities.

---

## 9. Risks & Mitigation Plan

| Risk | Severity | Impact | Mitigation Strategy |
| :--- | :---: | :--- | :--- |
| **B2B Data Decay & Bounces** | High | Burns sender domains and kills trust immediately. | Enforce multi-vendor Waterfall Enrichment + mandatory real-time SMTP verification before any lead enters the send queue. |
| **AI Copy Hallucinations** | High | Embarrassing claims or incorrect pricing sent to prospects. | Strict OKF deterministic guardrails, JSON schema validation, automated fact-checker pass against scraped company facts, and mandatory HITL approval by default. |
| **Email Spam Filtering (Google/Outlook)** | High | Great copy lands in spam; zero meetings booked. | Native secondary domain setup, automatic inbox rotation, strict daily volume caps, AI Spintax, and automated kill-switches on bounce/complaint spikes. |
| **Scraping / LinkedIn Rate Limits** | Medium | Signal engine stalls or user LinkedIn accounts get restricted. | Use compliant data APIs first, distributed residential/cloud workers for public web signals, and safe human-paced limits for LinkedIn actions. |
| **Scope Creep (Building Too Much at Once)** | High | Delays revenue and drains engineering bandwidth. | Enforce strict Phase 1 Wedge discipline; validate every module internally via the DFY Cyborg Pod on paying clients before opening wide self-serve SaaS access. |