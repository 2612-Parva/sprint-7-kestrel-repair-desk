# Feasibility

**Finding: a browser-based Repair Desk can be built for the Friday test. It uses one shared Supabase PostgreSQL database, a private access link and a protected save function. It can enforce Kestrel's written rules with simulated records. It cannot yet send real messages, use real logins, connect to Linda's tenant system or prove who is entering each change.**

## What is built

- A static website (`index.html`, `final.js`, `final.css`) hosted on GitHub Pages.
- A shared Supabase database holding the 120 Kofi sheet records.
- A private Friday link. The access code is inside the link, so testers need no login, password or email code.
- A public read-only link. It can view records but cannot change them.
- Live updates, so a saved change appears for other open screens.
- Export to CSV for backup.
- Bulk import and reset are disabled in the shared version so a visitor cannot erase shared data.

## What the rules engine checks

- Emergency rule: water coming in, no heat, no power or lockout goes to same-day on-call. Other requests need a next-business-day response.
- Priority: a new request with no priority stays visible as "Needs review" and is never dropped.
- Duplicates: a repeat is flagged only when tenant, building, unit and problem type match and the wording looks like a follow-up. Kofi must approve any merge.
- Written notice: a visit needs at least 24 hours' written notice before it can be scheduled or released to Gus.
- Owner approval: a quote over $300 needs a recorded OK before scheduling or completion. Exactly $300 does not need approval.
- Visit results: completed, could not get in, part or quote needed, or not finished. Each one updates the same repair.
- Tenant replies: confirm, change or cancel on the existing visit. A change or cancellation after 8:00 a.m. creates a Gus exception alert.
- Test time: records, metrics, duplicates and approvals respond to the stated date and time.

## Tests completed

- JavaScript syntax check passed.
- Desktop and 390-pixel mobile layouts showed no horizontal overflow.
- The private link loads with 120 rows and edit access.
- The public link loads with 120 rows and no edit controls.
- Shared data was restored to the 120-row baseline after practice changes. Two extra practice rows were removed.
- Gus's 8:00 a.m. list on December 4 shows the two valid visits and holds back the two visits without notice.

## Limits

- **No real messages.** Texts, emails and alerts are previews only.
- **No real identity.** Anyone with the private link can change shared records. This is acceptable only for a simulated Friday test.
- **Rule matching is keyword-based.** Unusual wording may be missed, and a human must still review possible duplicates.
- **Hidden tasks are unknown.** Rishabh may ask for a case the rules did not cover.
- **Practice saves change shared data.** Any test before Friday must be restored afterwards.
- **Linda's tenant data is not connected.** Contact details are not loaded into the shared database.
- **Supabase free tier.** Free projects can pause after a period of inactivity, so the project should be checked on the morning of the demo.

## Feasibility decision

The current build is feasible for a bounded Friday test with simulated records. It is not feasible as a production service until these are built and tested:

1. real login and role-based access;
2. an audit trail showing who changed what;
3. an agreed way to send real messages, with consent and privacy checks;
4. backup, recovery and deletion rules;
5. a tested process for correcting a wrong record.
