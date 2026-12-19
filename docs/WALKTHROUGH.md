# How AppTrack works (read this before the interview)

Follow one request from click to database and back: changing a status from "Applied" to "Interview".

1. **`client/src/components/ApplicationList.jsx`**: the status `<select>` calls `onStatus(a, "Interview")`.
2. **`client/src/App.jsx`**: `onStatus` runs `run(() => api.update(a._id, { status }))`. `run` catches errors into the red banner, then `load()` fetches the list and summary again so counts stay right.
3. **`client/src/api.js`**: `call()` sends `PATCH /api/applications/<id>` with JSON. If the response is not OK it throws `ApiError` with the server's `error` and `fields`. A network failure becomes "Cannot reach the server".
4. **Vite proxy** (`client/vite.config.js`): in development `/api` is forwarded to `localhost:4000`, so there is no CORS problem in the browser.
5. **`server/src/app.js`**: `express.json()` parses the body (max 100 kB), then the router.
6. **`server/src/routes/applications.js`**: `PATCH /:id` → `controller.update`. `/summary` is declared before `/:id`, otherwise Express would treat "summary" as an id.
7. **`server/src/controllers/applicationController.js`**: calls `service.update(id, body)` and returns JSON. No try/catch: Express 5 sends errors from async handlers to the error middleware itself.
8. **`server/src/services/applicationService.js`**:
   - `assertId` → 400 if the id is not a valid ObjectId (instead of a crash).
   - `findById` → 404 if missing.
   - `pickEditable` keeps only allowed fields, so a client cannot overwrite `history`, `_id` or timestamps.
   - `app.save()` runs validation.
9. **`server/src/models/Application.js`**:
   - Schema rules: required company/role, link must start with http(s), status must be one of 5, length limits.
   - `pre('validate')`: deadline cannot be before applied date.
   - `pre('save')`: runs only after validation passed; if the status changed (or the record is new) it pushes `{ status, at }` to `history`.
10. **`server/src/middleware/errors.js`**: any thrown error becomes `{ error, fields? }`:
    - `HttpError` → its own status.
    - Mongoose `ValidationError` → 400 with one message per field (the form shows them under each input).
    - `CastError` (e.g. a date like "abc") → 400.
    - Bad JSON → 400.
    - Anything else → 500 with a generic message; the real error is only logged.

## Other pieces
- **List, filter, search, sort** (`service.list`): builds a Mongo filter; the search text is escaped before going into a RegExp, so `C++` is treated as plain text. Sorting uses an aggregation that adds `noDeadline` (0/1) so items without a deadline go last.
- **Summary** (`service.summary`): `$group` by status for counts (every status starts at 0), plus open applications (Saved/Applied) with a deadline between now and 7 days from now.
- **Form** (`ApplicationForm.jsx`): one form for add and edit. Quick local check for company and role, then the server checks everything again; server field errors are shown under the matching inputs. Empty dates are sent as `null`.
- **Delete**: two clicks ("Delete" then "Confirm delete") instead of a browser popup.
- **Debounced search** (`App.jsx`): waits 250 ms after typing before asking the server.
- **Config** (`server/src/config.js`): reads `.env` once. `.env` is git-ignored; `.env.example` shows the keys.

## Questions you may be asked
- *Why a service layer?* Controllers stay thin and the rules can be tested and reused without HTTP.
- *Why record history in a save hook?* So it is written only for valid changes, in one place, whether the change comes from create or update.
- *Why aggregation for sort?* MongoDB sorts nulls first ascending; the extra field moves them last.
- *How do tests avoid touching real data?* `mongodb-memory-server` starts a temporary MongoDB for the test run; `createApp()` builds the app without listening on a port, and Supertest calls it directly.
- *What would you add next?* Login (per-user data), pagination, email reminders before deadlines, CSV import from an existing spreadsheet.
