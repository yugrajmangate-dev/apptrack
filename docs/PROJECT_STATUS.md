# Project status

Last updated: 2026-12-21

## Done
- Add, edit, delete, filter, search and sort applications; status history; "Due in the next 7 days" box.
- Follow-up date (`followUpOn`): optional, set in the add/edit form and saved by the API.

## Last checks (2026-12-21)
- `npm test` in `server/`: 14 passed, 0 failed.
- `npm run build` in `client/`: succeeded.

## Pending
- Check the follow-up date in the browser: add, reopen, clear, and open an older application.

## Known issues
- A request body over 100 kB and a badly encoded URL (`/api/applications/%ZZ`) return 500 instead of 413 and 400.
- An invalid date shows the raw Mongoose message next to the field.
- The client has no automated tests.

## Possible next steps
- Show the follow-up date in the list; today it is visible only in the form.
- Fix the error responses listed above.
