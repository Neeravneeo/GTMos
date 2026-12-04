# Working on GTM OS

- Start with [the implementation plan](docs/06-IMPLEMENTATION-PLAN.md) and [the prototype README](app/README.md). Read the linked specification for the workstream you pick up.
- Use a separate branch for each active slice and base it on current `main`. Put the workstream ID, touched areas, and verification results in the pull request. Coordinate changes to `worker/index.ts`, `src/main.tsx`, and migration numbering with other active contributors.
- Use `app/` for source, migrations, and tests. Run `npm run typecheck`, `npm test`, and `npm run build` there. Run `npm run test:e2e` for browser workflow changes. Update the plan with the evidence and any remaining gate.
- Use synthetic contacts and test mailboxes during verification. Keep secrets and local D1 state out of Git. Keep the local demo loopback-only and require a new review after any edit to approved content or timing.
