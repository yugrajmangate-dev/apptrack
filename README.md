# AppTrack

A small MERN app to track internship and job applications: where you applied, the current status, deadlines coming up, and how each application moved from "Applied" to "Interview" to "Offer".

**Problem.** When you apply to many places at once, deadlines and follow-ups live in a spreadsheet, mails and memory. Things get missed. AppTrack keeps every application in one list, shows what is due in the next 7 days, and records each status change with its date.

![AppTrack dashboard](docs/screenshots/dashboard.jpg)

## Features
- Add, edit and delete applications (company, role, job link, status, applied date, deadline, follow-up date, notes).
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
14 API tests run against a throwaway in-memory MongoDB: create, validation errors (missing fields, bad link, unknown status, deadline before applied date), follow-up date (save, change, clear), protected fields, status history, filter/search/sort, special characters in search, bad ids and 404s, malformed JSON, delete, summary, health.

Manually tested in the browser: add with errors shown per field, fix and save, status change and history, search, filter by status, two-step delete.

## Bugs found and fixed during testing
- **Applications without a deadline were sorted to the top** of the "deadline first" list, because MongoDB sorts empty values first. The list now adds a `noDeadline` flag and sorts on it first.
- **An invalid status was reported twice** (once for the field and once inside history), because history was written before validation. Status history is now recorded in a `save` hook, which runs only after validation passes.
- **Table row lines broke under the action buttons**, because the cell itself was a flex box. The buttons now sit in a wrapper inside the cell.

## AI development experience (Code0)
I used CodeZero (Code0's VS Code extension) on three connected tasks after the first version was built and tested.

| # | What I asked | How it helped | What I checked myself | Result |
|---|---|---|---|---|
| 1 | Explain `server/src/middleware/errors.js` | Walked through `HttpError`, `notFound` and `errorHandler`, and which error becomes which status. It then sent three bad requests to the app to test the claims. | Read the table against the code. | It found real gaps: a body over 100 kB and a badly encoded URL (`/api/applications/%ZZ`) return 500 instead of 413/400. Listed under known issues in `docs/PROJECT_STATUS.md`. |
| 2 | Add a `followUpOn` date to the model and form | Made a written plan first (files, risks, how to verify) and waited for my approval before editing. It caught that the field must also go into `EDITABLE` in the service, or the API silently drops it. | Approved the plan, chose to build on `main`, reviewed the diff (model, service whitelist, form). | Optional "Follow up on" date in the add/edit form; older records need no migration. |
| 3 | Write a test for it | Wrote the test **before** the feature, so it first failed for the right reason (date dropped, read back as `undefined`). | Ran it before and after the change. | Test saves, changes and clears the date and reads it back with GET each time. 14/14 tests pass; client build passes. |

What I would do differently: CodeZero committed each task with its own author line, so I squashed them into one commit under my account. Next time I would set that up before running tasks.

## Known limitations
- Single user, no login: anyone who can reach the API can change the data.
- No pagination; fine for hundreds of applications, not for tens of thousands.
- Dates are stored as calendar days; time zones are not handled separately.
- No reminders by email or notification yet; the "due soon" box is shown only in the app.

## License
MIT
