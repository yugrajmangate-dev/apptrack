# Notes

Technical decisions and lessons learned, newest first.

## 2026-12-21: Follow-up date
- **A new editable field must also be added to `EDITABLE`** in `server/src/services/applicationService.js`.
  If it is only in the model, `pickEditable` drops it without an error: the API replies 201 or 200, but
  nothing is stored.
- `followUpOn` is optional and defaults to `null`. Older records do not have it and need no migration;
  the form shows an empty date for them.
- There is no rule about date order: a follow-up date before the applied date is accepted.
