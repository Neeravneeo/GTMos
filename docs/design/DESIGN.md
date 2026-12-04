# GTM OS design direction

Confirmed by the user on 2026-12-04. Reference: https://oryzo.ai/.

## Source files

- [Supplied style reference](oryzo-reference.md)
- [Original extracted tokens](oryzo-tokens.source.json)

Preserve these sources unchanged. They describe the reference site, not mandatory application behavior.

## Confirmed visual foundation

Use warm-dark editorial styling: walnut canvas #100904, cream text #ffedd7, bark surfaces #382416, cork borders #40372e, restrained ember #dc5000. Preserve pill actions, subtle dividers, uppercase display headings, and deliberate spacing.

## Proposed application adaptations

Apply the visual foundation to an operational GTM application with readable tables, forms, approval queues, and inboxes. Reserve full-viewport storytelling for marketing pages. Use sentence case for messages and long content, 14–16px operational text, visible focus states, and sufficient contrast. Use Inter unless a licensed Halyard font is supplied. Avoid using reference branding, product imagery, or marketing copy as GTM OS assets.

The source contains an invalid five-digit color #40372; use the consistent valid border token #40372e in implementation. The extracted 15px typography line height of 4 is a source measurement, not a default for application text. Validate token values before implementation.

These application adaptations are proposals for the UI/UX brief, not additional confirmed user requirements.
