# Viability

**Finding: the Friday test is viable at $0 per month because it uses free hosting, a free database, simulated records and no card. It is not yet viable as a live Kestrel service. Real use needs Marie's approval, a secure login, a named owner for the data, Linda's permission for any tenant data, and a decision on who pays for hosting and support.**

## Current cost

- GitHub Pages hosting: $0 per month.
- Supabase project on the free plan: $0 per month, with no card entered.
- Browser and no installed software for users: $0.
- Test data: simulated records from Kofi's sheet and invented practice rows only.

Marie has no budget for software and does not want to share private management agreements. The current build does not require either.

## Who owns what

- **Marie:** owner of the business decisions, owner approvals and spending.
- **Kofi:** operator of the queue, duplicate decisions and visit bookings.
- **Gus:** receives the morning list and does not operate the system.
- **Linda:** owns the master tenant database and privacy rules. Her login must not be used by the tool.
- **Rishabh:** runs the Friday test as three users. He is not a production administrator.

Nobody is named as the production technical maintainer yet. This must be decided before any real use.

## Privacy and data

- The Friday test uses simulated records and practice rows only.
- Tenant contact details from Linda's export should stay out of the shared database until Linda and Marie approve it.
- Written privacy policy and retention rules are still needed. Linda's written policy was requested but has not been provided.
- Anyone with the private link can change shared records. This is acceptable only for the simulated Friday test.

## Free-plan risks

- Supabase free projects can pause after a period of inactivity. Check the project on the morning of the demo.
- The public key in the website is expected for this design, but real use needs row-level security reviewed by someone qualified.
- GitHub Pages availability is outside Kestrel's control. Keep a note of the exact link.
- Free plans have limits on database size and usage that have not been checked against real volume.

## Option comparison

### Option 1: Do nothing

Cost is $0. Requests keep arriving by phone, email, voicemail and text, and Kofi keeps typing them into a sheet. Duplicates stay hidden, owner delays stay hard to chase, and Tasha's kind of wait continues.

### Option 2: Change how the team works

Use a standard intake form for Kofi, a morning text template for Gus and a monthly owner-delay review. Cost is mostly staff time, and no software is required. It is low-risk, but it still depends on memory for duplicates.

### Option 3: Buy an existing product

A commercial property or maintenance tool may provide logins, messaging and audit trails. The sprint did not check any product, and paid plans or cards are out of scope for this sprint. A real purchase needs Marie's approval and a separate comparison.

### Option 4: Build the current tool

The current build costs $0 and matches Kestrel's written rules. It is easy to change and shows the workflow clearly. However, it lacks real login, audit trails, live messaging and a production support owner.

## Recommended decision

Use the current build only for the Friday test with simulated records. Do not connect real tenant data, real messages or real landlord contacts.

If the test succeeds, Marie should decide whether to run a small pilot. The pilot should start only after:

1. Marie approves the rules and owner-approval process;
2. Linda approves any tenant data and privacy policy;
3. a named person owns the production data and fixes wrong records;
4. secure login and an audit trail are built and tested;
5. Kestrel agrees how Gus receives messages without using an app;
6. the monthly cost is confirmed before anything is paid.
