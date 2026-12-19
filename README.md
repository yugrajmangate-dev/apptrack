# AppTrack

A small MERN app to track internship and job applications: where you applied, the current status, deadlines coming up, and how each application moved from "Applied" to "Interview" to "Offer".

**Problem.** When you apply to many places at once, deadlines and follow-ups live in a spreadsheet, mails and memory. Things get missed. AppTrack keeps every application in one list, shows what is due in the next 7 days, and records each status change with its date.

![AppTrack dashboard](docs/screenshots/dashboard.jpg)

## Features
- Add, edit and delete applications (company, role, job link, status, applied date, deadline, notes).
- Change the status straight from the list; every change is saved in the application's history with a date.
- Counts per status; click a count to filter the list.
- "Due in the next 7 days" box for applications still open (Saved or Applied).
- Search by company or role; sort by deadline (no-deadline items last), newest, or company.
- Validation on both sides: required fields, link format, allowed statuses, and a deadline cannot be before the applied date. Server errors are shown next to the right field.
- Deadlines within 3 days are highlighted; passed deadlines are marked.

## Tech
| Layer | Used |
|---|---|
| Frontend | React 19, Vite |
| Backend | Node.js, Express 5 |
| Database | MongoDB 7 with Mongoose |
| Tests | Node's built-in test runner, Supertest, mongodb-memory-server |

## Architecture
```
client/ (React)                     server/ (Express)                         MongoDB
App.jsx ── api.js ──fetch /api──▶  routes ─▶ controllers ─▶ services ─▶ models ─▶ applications
                                        ▲                                  
                                        └── errors.js: every error → { error, fields }
```
- **routes** map URLs to controller functions.
- **controllers** read the request and send the response; no business rules.
- **services** hold the rules: which fields a client may change, filtering, sorting, the 7-day summary.
- **models** define the schema and validation; a `save` hook records status history after validation passes.
- **errors.js** turns validation errors, bad ids, bad JSON and unknown routes into one JSON shape, so the UI handles errors in one way.

A longer walkthrough of each file is in [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md).

## API
| Method | Path | What it does |
|---|---|---|
| GET | `/api/applications?status=&q=&sort=deadline\|newest\|company` | List with filter, search, sort |
| GET | `/api/applications/summary` | Counts per status + due in 7 days |
| GET | `/api/applications/:id` | One application |
| POST | `/api/applications` | Create (201) |
| PATCH | `/api/applications/:id` | Update; a status change adds to history |
| DELETE | `/api/applications/:id` | Delete (204) |
| GET | `/api/health` | Server and database status |

Errors: `400` with `{ "error": "...", "fields": { "link": "Link must start with http:// or https://" } }`, `404` for missing records or routes, `500` with a generic message (details only in the server log).

## Setup
Needs Node.js 20+ and either Docker or a local MongoDB.

```bash
git clone https://github.com/yugrajmangate-dev/apptrack.git
cd apptrack

# Run MongoDB (Docker)
docker run -d --name apptrack-mongo -p 27017:27017 mongo:7

# API
cd server
cp .env.example .env      # defaults work with the Docker command above
npm install
npm run dev               # http://localhost:4000

# Frontend (second terminal)
cd client
npm install
npm run dev               # http://localhost:5173, calls the API through Vite's proxy
```

## Tests
```bash
cd server
npm test
```
13 API tests run against a throwaway in-memory MongoDB: create, validation errors (missing fields, bad link, unknown status, deadline before applied date), protected fields, status history, filter/search/sort, special characters in search, bad ids and 404s, malformed JSON, delete, summary, health.

Manually tested in the browser: add with errors shown per field, fix and save, status change and history, search, filter by status, two-step delete.

## Bugs found and fixed during testing
- **Applications without a deadline were sorted to the top** of the "deadline first" list, because MongoDB sorts empty values first. The list now adds a `noDeadline` flag and sorts on it first.
- **An invalid status was reported twice** (once for the field and once inside history), because history was written before validation. Status history is now recorded in a `save` hook, which runs only after validation passes.
- **Table row lines broke under the action buttons**, because the cell itself was a flex box. The buttons now sit in a wrapper inside the cell.

## AI development experience (Code0)
<!-- TODO (Yugraj): fill this in from your own Code0 sessions in VS Code. 3–5 tasks, each with:
     what you asked Code0, how it helped, what you checked yourself, and the result. -->

## Known limitations
- Single user, no login: anyone who can reach the API can change the data.
- No pagination; fine for hundreds of applications, not for tens of thousands.
- Dates are stored as calendar days; time zones are not handled separately.
- No reminders by email or notification yet; the "due soon" box is shown only in the app.

## License
MIT
