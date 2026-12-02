# Phase 02.2 reservations
- [ ] Phase 02.2: inspect and verify reservation database overlap, transitions, tenant isolation and atomic fulfillment.
- [ ] Phase 02.2: reuse shared reservation hooks, session dialog, customer search and notification provider for operational context.
- [ ] Phase 02.2: evaluate lightweight waiting list without introducing a second booking model.
- [ ] Phase 02.2: run regression tests and automatic validation, verify safe screen flows and report risks; stop here.
- Scope: keep pending/confirmed/cancelled/completed; fulfill only through shared session start; show approaching bookings and busy/maintenance context. Device-free waiting list requires a separate model and is excluded under the conditional requirement.

# SEO fixes
- [x] Replace placeholder with a public NexaCafe overview while preserving staff access.
- [x] Align homepage search and social metadata.
- [x] Verify visitor/staff routing and mark completed findings fixed.

# Phase 02.1 transaction integrity checkpoint
- [x] Confirm Phase 02.0 prerequisite and inspect existing safeguards.
- [x] Correct only verified transaction gaps and add focused regression tests.
- [x] Verify proportional refunds against unused hours and stock with rollback-only tests.
- [x] Protect POS and package retries using persistent request keys and atomic server deduplication.
- [x] Prove and correct the closed-shift lock.
- [x] Run focused database regressions and application checks; report limitations without starting another phase.

## Checkpoint verification
- Existing protections: server-side pricing/tenant checks, transactional stock and balance ledgers, receipt snapshots, row-locked settlement/refund actions, reservation overlap serialization.
- Corrections already applied: persistent POS/package request keys with atomic deduplication; proportional refunds use unused package minutes; closed-shift edits are rejected regardless of the security-definer execution role.
- Verification: 63/63 application tests pass, including two new POS-hook tests for ambiguous-failure retries and simultaneous clicks. Automatic typecheck/production build reports `build OK`.
- Database regressions: replay returns the same receipt, changed payload rejected, failed stock deduction rolls back receipts and request records, proportional stock/unused-hours refunds and full voids preserve ledgers, repeated refund rejected, shift cash server-computed and closed shift immutable. All reached the intentional PASS exception, rolling back every fixture.
- This continuation changed only `src/hooks/usePOS.test.tsx` and this checklist; no new migration. The applied corrections remain in `0008_sale_retry_and_refund_integrity.sql` and existing request-key code.
- Limitations: signed-in POS, loyalty, receipts and shifts load without runtime errors, but a full sale/refund through the screens was not executed because production test writes are forbidden. Live simultaneous database sessions were not exercised. No next phase started.