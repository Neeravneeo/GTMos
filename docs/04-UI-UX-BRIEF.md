---
title: GTM OS — UI/UX Design Brief
status: draft
created: 2026-12-04
sources:
  - 01-PRD.md
  - 03-APP-FLOW.md
  - design/oryzo-reference.md
  - design/oryzo-tokens.source.json
---

# GTM OS — UI/UX Design Brief

## Direction

The first pilot serves B2B agencies and service businesses. Use synthetic service offers and company prospects in design examples, clearly marked as examples. Prioritize research, review, follow-up, and discovery-call outcomes. Keep UI terminology broad enough for other companies and individual users; do not turn the application into an agency client-delivery portal.

Use the user's [ORYZO reference](https://oryzo.ai/) and supplied [style guide](design/oryzo-reference.md) as the visual foundation. GTM OS should feel calm, deliberate, and precise while supporting dense daily work. Warm darkness, cream typography, sparse accents, pill controls, and thin dividers are the defining traits.

The reference is a product showcase. Adopt its visual language while designing operational tables, drafts, and approval flows for GTM work. Preserve the original [token export](design/oryzo-tokens.source.json); application adaptations below are proposed design decisions.

## Color tokens

| Semantic token | Value | Use |
|---|---|---|
| `canvas` | `#100904` | Main background |
| `surface` | `#382416` | Selected controls and selected elevated panels |
| `foreground` | `#ffedd7` | Primary text and high-contrast control borders |
| `border-subtle` | `#40372e` | Nonessential dividers and panel edges |
| `structure-muted` | `#6c5f51` | Decorative structure, never essential small text without contrast check |
| `accent-editorial` | `#dc5000` | Sparse editorial accents; not default CTA fill |
| `focus` | `#ffedd7` | Visible focus outline with offset |

Proposed secondary text: cream at a tested opacity on its actual background. Never assume an opacity passes contrast. Error, warning, success, and pending states use explicit text plus icons; start with cream and clear wording instead of adding an unapproved rainbow status palette.

The supplied surface token `#40372` is invalid. Implement `#40372e`, consistent with the main border token. Pure black and white are not ordinary canvas/text tokens. Do not introduce gradients, glow, or decorative shadows.

## Typography and spacing

| Role | Proposed application treatment |
|---|---|
| Font | Inter, then system sans; Halyard only if licensed and provided |
| Display / marketing | 41–51px, weight 500, uppercase; tight leading only where unclipped |
| Page heading | 24–32px, weight 500 |
| Section heading | 18–24px, weight 500 |
| Body / message editor | 16px, weight 400, line-height 1.5–1.6, sentence case |
| Table and controls | 14–16px, weight 400/500, comfortable line-height |
| Metadata | 12–14px; never 8px for essential content |

Use uppercase for short navigation/section labels; preserve human-readable case in drafts, evidence, forms, and error messages. No negative tracking by default. The extracted line-height `4` at 15px is not an application body default.

Spacing rhythm: 8, 12, 18, 24, 32, 48, 68px. Panel padding 24px; editor columns 18–24px gap. Cards 12px radius; filled pills 36px; outlined pills 22.5px. Forms may retain square fields but need visibly bounded hit areas. Do not round every nested container.

## Layout and information hierarchy

Desktop shell: approximately 232px sidebar, 64px header, and flexible main canvas. At 1280px and wider, approval detail uses evidence/message/schedule columns. Between 768px and 1279px, stack schedule below editor and collapse navigation. Below 768px, use a drawer and single-column screens. These are proposed breakpoints, validated by content rather than device names.

The operational dashboard opens with work requiring attention, not decorative KPI tiles:

1. Approval queue and blocked sending conditions.
2. Today's scheduled email and LinkedIn tasks.
3. Replies requiring action.
4. Compact outcome summary with dates and denominators.

Full-viewport cinematic layouts belong on the marketing page, not inside approval queues. Keep company context and active sender visible while reviewing external messages. Avoid agency branding that makes a customer's message appear to come from GTM OS.

## Component rules

| Component | Specification |
|---|---|
| Primary action | Bark fill, cream text, pill shape, concise label; one dominant action per decision panel |
| Secondary action | Cream outline, transparent fill; distinguish disabled and pending states with text |
| Destructive action | Explicit verb and confirmation stating impact; do not rely on red alone |
| Form field | Persistent label, helper/error below, visible focus, 44px practical touch target |
| Table | Sticky header where useful, clear row boundaries, accessible sorting and selection, no hidden action-only hover controls |
| Evidence panel | Source title/link, retrieved date, excerpt, fact/inference badge, unknown fields visible |
| Message editor | Plain-text final preview, version indicator, undo, saved/unsaved status, inline unsupported-claim warnings |
| Approval card | Sender/recipient identity, final content, dates/timezone, approval authority, and explicit action |
| Timeline | Chronological events with actor and source; distinguish AI suggestion, human decision, and provider event |
| Schedule control | Date, time, IANA timezone, UTC preview, daylight-saving ambiguity resolution |
| Toast | Supplemental success feedback only; persistent failures remain beside affected work |
| Empty state | Explain absence and offer one relevant action; never fabricated charts or demo leads mixed with real data |
| Loading state | Skeleton for known structure, status text for long jobs, cancel where safe |

Approval language must be literal: “Approve and schedule 3 messages” rather than “Launch magic.” Buttons such as “Copy approved message” and “Mark sent manually” must not imply provider delivery.

## Accessibility and interaction

Target WCAG 2.2 AA as a design objective, with measured contrast, keyboard navigation, correct labels, and screen-reader status announcements. Test normal text at 4.5:1, large text at 3:1, and essential nontext controls at 3:1. Decorative dividers can be lower contrast; they cannot be the only boundary for a control.

Dialogs trap and restore focus. Menus work with keyboard. Bulk selections state counts and affected records. Color never conveys approval or suppression alone. Tables have responsive list alternatives; only data grids may scroll horizontally. Respect reduced motion. Use 120–180ms state transitions; no scroll hijacking, automatic camera motion, or mandatory 3D rendering in the app.

On mobile, review remains available without hiding recipients or schedules. Disable accidental swipe-to-send patterns. Show an explicit final action. The UI must remain usable at 200% zoom and with long company names and multilingual message content.

## Visual acceptance

The dashboard's confirmed business measures are time saved, qualified replies, and booked meetings. Show the comparison period, cohort size, and underlying denominator. Distinguish unknown, zero, and negative improvement. Keep these measures below urgent approval/reply tasks. Avoid decorative progress rings, invented benchmarks, or implying that more emails automatically means better performance.

- Warm cream/walnut identity is visible without copying ORYZO's wordmark, coaster, or marketing copy.
- An operator can identify workspace, sender, recipient, approval state, and next action without opening separate screens.
- Empty, loading, blocked, failed, stale, and uncertain states have designed treatments.
- No message becomes scheduled merely because the user closes a modal or selects a row.
- Main application fonts, controls, and evidence remain readable on a laptop and narrow mobile screen.
- Token lint rejects malformed hex colors; contrast checks run on actual rendered colors.

Review the first overview, lead-detail, and approval screens with the founder before expanding the component set. No UI mockup or frontend implementation has yet been produced.
