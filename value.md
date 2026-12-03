# Value

**Finding: Kestrel has a real waiting problem, but the records show mainly how the problem is caused, not just how long it takes. The sheet has 120 rows from August 3 to November 27, and the same repair is often entered two or three times. The value this sprint can honestly prove is that a repeat report, a failed visit or an owner delay stays on one job, is visible to the right person, and is never dropped.**

## The problem in Kestrel's own records

Kofi's sheet (`kofi-request-sheet.csv`) shows:

- **120 rows** in total, entered from several channels: 42 email, 30 phone, 28 voicemail and 20 text passed on by Gus.
- **84 rows** have a done date. **36 rows** are still open.
- **57 rows** mention a failed access visit: nobody home, tenant not expecting Gus, or a dog.
- **11 quoted repairs** are over $300. **3** still have no owner decision recorded.

Tasha Morrison is the clearest example. Her sink leak is three rows:

- Row 90, November 9, email: "leak under my bathroom sink, dripping into the cabinet."
- Row 100, November 16, voicemail: "calling again about my sink leak, bucket's filling up."
- Row 113, November 23, email: "sorry to bother you again, still leaking under the sink."

Kofi said he finds duplicates "mostly from memory." Gus's first visit on November 13 found nobody home, and nothing in the sheet shows Tasha knew he was coming.

## The two numbers that disagree

- **Marie** believes most repairs take about 2 days.
- **Kofi's sheet** shows many jobs take weeks, especially where nobody was home or an owner had not replied.

Marie's view is that waits where nobody was home are not Kestrel being slow. Kofi's view is that a job counts as handled when its done date is on the sheet. Both views are useful, so the tool should show the measured wait and separate the reasons for it.

## Owner delay

Patricia Sampson is the owner in the Earl Langille repair. A $520 quote was asked on October 2. Kofi chased on October 9, October 23 and November 13, and Marie had to step in because the tenant was angry. The tenant waited 42 days for a yes.

The value is not that the tool approves money. The value is that the delay is visible, Marie gets a short call brief, and Kofi records the answer on the same job.

## Value tested this week

The target result is:

> Raise test users who finish their task correctly on their own, with you silent, from 0 to 3 of 3, at your Friday demo.

A task counts as done correctly when the tool does what Kestrel's own rules say for that person at that time. A safe block counts as correct. The tool must not:

- let Gus attend without 24 hours' written notice;
- schedule or complete a repair over $300 before owner approval;
- merge reports without Kofi's decision;
- treat a normal repair as an emergency;
- drop a request that has no priority yet.

## Value for each person

### Tenant

- The tenant gets a reference number and the next-business-day deadline.
- If a visit is booked, the tenant can confirm, change or cancel it on the same repair.
- Tasha's stated need is a simple message saying when Gus is coming. The tool supports this with the tenant visit message.

### Kofi

- Each request is entered once, however it arrives.
- Possible repeats are flagged, and he decides whether to merge them.
- He can book the next visit on the existing repair instead of retyping it into another list.

### Gus

- He receives one morning list with time, address, unit and problem.
- Visits without valid notice are held back and do not appear as ready.
- He does not need to log in or update anything in the van.

### Marie

- She sees which owner decisions are outstanding.
- She gets a short call brief with the job, amount, landlord and date asked.
- She does not need to type notes after each call.

## What the tool cannot prove this sprint

- It cannot prove that every repair becomes faster in real life.
- It cannot send real messages, reach real tenants or contact real landlords.
- It cannot replace Kofi's notice paperwork, which is outside this test.
- It cannot capture phone calls and voicemails that are never typed into the queue.
- It cannot prove that Marie's 2-day view or Kofi's sheet is the full truth without a longer period of real use.
