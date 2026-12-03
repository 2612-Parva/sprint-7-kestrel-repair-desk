# Kestrel Repair Desk

A demonstration repair-tracking website for Kestrel Property Management, built from simulated records and the walkthrough feedback.

The app uses a shared Supabase database, so a request entered on one device appears in Kofi's queue on another. Messages, emails and owner contacts are simulations only.

## What is in this repo

There is no `src` folder. The app is a few top-level files:

- `index.html`: the page that loads the app.
- `final.js`: the app logic, rules and shared-database connection.
- `final.css`: the styles.
- `kofi-request-sheet.csv`: the simulated source records (120 rows).
- `value.md`, `feasibility.md`, `usability.md`, `viability.md`: the four research notes.
- `one-page-impact-note.md`: who runs the tool, cost, approvals needed and limits.
- `README.md`: this guide.

## How to open it

### Option 1: Open the live website

Public, read-only link:

https://2612-parva.github.io/sprint-7-kestrel-repair-desk/

Anyone with this link can look at the records but cannot change them.

Private link: the builder supplies a separate link with an access code added to the end. That link allows changes to the shared test records. Do not post it publicly and do not add the code to this repo.

### Option 2: Run it on your computer

You need Python installed.

1. Open PowerShell in this project folder.
2. Run `python -m http.server 4173`.
3. Open `http://127.0.0.1:4173/` in Chrome or Edge.
4. Keep the PowerShell window open while you use the site. Press `Ctrl+C` to stop it.

To use the editing mode locally, add the `?access=...` part from the private link to the address.

## Before you change anything

- Saving a change in the private mode updates the shared database.
- After practice changes, restore the records to the 120-row baseline before a live test.
- Do not add tenant contact details, real landlord emails or the access code to this repo.

## Demo scope

- Uses simulated records and invented practice rows only.
- Does not send real SMS or email.
- Does not contact tenants, landlords or companies.
- Is not a production system, and it is not legal advice.
