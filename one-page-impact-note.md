# Kestrel Repair Desk: one-page impact note

## Decision requested

The Repair Desk is a test-only prototype. It uses **simulated records** built from Kofi's request sheet, plus invented practice rows. It is for the Friday test with three Kestrel users.

Marie is asked to approve or reject the conditions below before the tool is connected to any real Kestrel record, tenant, landlord or message. Approval of this note is not approval to connect anything.

## Who keeps it running

### Current test

- **Builder:** keeps the website code, the private link and the shared database for the Friday test.
- **Code home:** GitHub repository owned by **2612-Parva**, hosted on GitHub Pages.
- **Shared database:** Supabase project under the **parvapatel2612** account, on the free plan.

### Proposed real use

- **Marie:** owns the business rules, owner approvals and spending decisions.
- **Kofi:** operates the repair queue, duplicate decisions and visit bookings.
- **Gus:** receives one morning text and does not operate the system.
- **Linda:** approves any tenant data and her privacy rules. Her login must not be used.
- **Technical maintainer:** **not yet named.** Kestrel must name one person before any real use. That person owns code changes, backups, the account and recovery.

## What it costs each month

- **Current test:** **$0 per month.** GitHub Pages and the Supabase free plan are used. No card is entered.
- **Real use:** **not priced.** A paid database or messaging service may be needed. Any paid plan requires Marie's approval, and paid plans are out of scope for this sprint.
- **Staff time:** not priced. Kofi’s time to check duplicates and Gus’s time to read texts must be measured before a pilot.

## What must be approved before it connects to Kestrel's real records

Do not connect real records until Marie has approved all of these:

1. **Records allowed:** which sheet fields may be stored. Tenant contact details stay out of the shared database unless Linda approves them.
2. **Tenant data:** Linda's written privacy policy and retention rules. Her policy was requested but has not been provided.
3. **Access:** a real login for each person, with no shared passwords. The current private link is not acceptable for real records.
4. **Messages:** how texts and emails are sent to tenants and Gus, and tenant consent to receive them. The tool currently sends nothing.
5. **Owner approvals:** the rule that repairs over $300 wait for a recorded OK, and who contacts landlords.
6. **Hosting and database:** the provider, where data is stored, and who owns the account.
7. **Backup and deletion:** how records are backed up, corrected and deleted.
8. **Named maintainer:** a person who accepts the role in writing.
9. **Monthly cost:** the exact price, approved by Marie before payment.

## What it can't fix

- It cannot prove that repairs become faster in real life. It only tests the rules with simulated records.
- It cannot capture phone calls or voicemails that nobody types into the queue.
- It cannot send real messages yet. Texts and alerts are previews.
- It cannot make landlords approve quotes or make Marie’s calls.
- It cannot replace Kofi's notice paperwork or the required 24 hours' written notice.
- It cannot detect every duplicate. Matching uses rules and wording, so Kofi must still review possible repeats.
- It cannot recover a request that never reached the form, the sheet or the queue.
- It cannot stop the shared link being used by anyone who has it. This is acceptable only for the simulated Friday test.
- It cannot guarantee that Friday's hidden test tasks are covered by the rules.

## Conditions before a real pilot

Do not use real Kestrel data until the nine approvals above are complete and the Friday result has been reviewed.
