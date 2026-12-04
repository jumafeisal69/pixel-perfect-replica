# BiasharaPro completion and production checklist

## Status
A working Cloud-backed foundation is implemented. **Do not describe this build as production-ready.** Existing business data was preserved. The designated account has Super Admin access.

## Verified
- 9 Vitest tests passed: routing, financial profit and balance checks, subscription grace/expiry and upload limits.
- 13 rollback-only database checks passed: registration, tax, credit deposits, stock changes, balanced journals, customer/supplier payments, returns, expiry preservation, cross-tenant references and unauthorized approval.
- 9 rollback-only renewal/privilege checks passed: anonymous denial, private internal journal/provisioning helpers, pending submission does not activate access, verified renewal restores access, data preservation, duration extension and duplicate approval prevention.
- Product creation and editing read back through the signed-in UI; verification product removed afterward.
- Signed-in business screens and designated Super Admin plan screen loaded without runtime errors.
- Public pricing read live plans; homepage image rendered; signed-out protected access redirected to sign-in.
- Native Excel export downloaded and its workbook structure verified.
- Desktop/mobile homepage, mobile sign-in/product dialog and signed-in dashboard checked; no horizontal overflow.
- Latest automatic application build passed.

## Security findings
Anonymous execution grants were removed from privileged database functions. Internal journal posting and initial admin provisioning are not callable by authenticated business users. Remaining database advisor notices concern intentional authenticated security-definer workflows; each requires authorization in the handler. This is not a complete independent penetration test.

## Not yet verified
- Two distinct real-user RLS sessions, employee invitation delivery and role changes end-to-end. Temporary test-account creation was declined.
- Email confirmation/reset delivery and Google/Lovable provider round trips.
- Complete UI checkout-to-receipt flow with disposable financial records; backend transaction logic was tested using rollback-only checks.
- Real manual payment provider verification, receipt PDF output, product image upload, custom roles and branch transfers end-to-end.
- Full production-scale pagination, storage quota enforcement, draft purchase orders, quotations and complete customer statements remain unfinished.
- Production deployment, custom domain certificate and backup inventory have not been verified.

## Required external decisions
1. Starter is TZS 10,000 monthly, used as the default after the user supplied 10,000 and skipped plan clarification. Growth TZS 65,000 and Business TZS 150,000 remain provisional and unconfirmed.
2. Supply verified merchant/bank instructions through the Admin Settings screen. Never provide private payment credentials in chat.
3. Configure payment providers only after obtaining their real credentials via Project Settings → Secrets; no automated gateway is connected.
4. Approve release only after the outstanding verification and missing scope are completed.

## Domain and HTTPS
Connect an owned domain in Project Settings → Domains or the Publish dialog. Use the exact A and TXT values shown by Lovable; those values are project-specific and have not been generated here. The root and www commonly require their own A record and verification TXT record. Verify domain status and HTTPS after connection and publication. Do not invent the IP or verification token.

## Backup and recovery
Lovable Cloud documents one daily database snapshot and roughly 14 days of retention, database schema/data only, no point-in-time recovery. Actual snapshot timestamps and availability must be checked in More → Database → Manage → Backups; this build did not inspect that inventory. Storage files are excluded from snapshots and database exports.

Before any restore: export the current database from More → Database → Manage → Settings → Export project data, separately download storage files, record the chosen UTC snapshot, and account for loss of all writes after it. Restore reverts schema and data in place and temporarily interrupts service. After restoration, validate the app against the restored schema and resolve mismatches with additive migrations. Never claim a restore is reversible. Use a separate recovery destination for a non-production rehearsal.

## Publishing
Code and server functions go live only on Publish → Publish changes; database changes already apply to the connected backend. No live app URL or custom domain has been verified for this release.
