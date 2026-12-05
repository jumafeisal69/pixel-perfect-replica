# BiasharaPro build roadmap

## Completed implementation
- [x] Public website, sign-in, registration, password recovery and business onboarding
- [x] Tenant database foundation, private images, products, services, categories and barcodes
- [x] Dashboard, POS, credit sales, returns, inventory adjustments, transfers and history
- [x] Customers, suppliers, received purchases, payments and expenses
- [x] Double-entry journals, financial summaries, period reports, receipts, PDF printing and native Excel export
- [x] Standard/custom staff roles, invitations, branches, profile settings and business switching
- [x] Super Admin businesses, plans, payments, durations, support, announcements and activity
- [x] Backend expiry restrictions, manual payment submissions and verified renewal
- [x] Notifications, proof-file restrictions, authorization hardening and regression checks
- [x] Initial Super Admin provisioned for jumafeisal69@gmail.com
- [x] Manifest-only home-screen installation with branded icons and a secure dashboard launch
- [x] Phone-and-password registration, SMS confirmation/resend screens and existing email sign-in (4 rule tests passed; mobile UI checked with simulated SMS response)

## Release blockers and remaining scope
- [ ] Enable/configure phone sign-in with an SMS service and verify registration on a real phone (SMS setup answer pending; real delivery not verified)
- [x] Apply TZS 10,000 monthly to Starter (default after plan clarification was skipped)
- [ ] Confirm Growth/Business provisional prices and verified merchant details (remaining prices unconfirmed; payment-details question open)
- [ ] Two-account end-to-end RLS and employee invitation checks (temporary test account declined)
- [ ] Email confirmation, recovery delivery and social provider round-trip checks (need real email/provider interaction)
- [ ] Full end-to-end checkout and receipt walkthrough with a disposable business (avoid adding accounting test rows to the real business)
- [ ] Purchase-order drafts, quotations, full customer statements, production-scale pagination and total storage-quota enforcement (not yet implemented; release scope remains incomplete)
- [ ] Publish and verify live deployment (not production-ready until remaining checks pass)
- [ ] Domain ownership, DNS/HTTPS verification and live payment gateways (external configuration required)
- [ ] Verify available backup inventory and test recovery (user Backups page and separate recovery destination required)
