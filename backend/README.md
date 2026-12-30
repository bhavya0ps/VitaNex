# Backend

Run commands from the repository root. The local HTTP listener serves the frontend from a file allowlist. Vercel uses the thin adapter in api/relay.js. Both call http/relay.js, which validates input and opens a transaction. db/dev.js selects embedded or external storage. db/cloud.js only uses external pg connections. services/service.js authenticates the actor and dispatches to dashboard, tickets or profile. services/policy.js holds the resource fields and validation helpers.

## API contract

POST /api/relay with Content-Type application/json and Authorization bearer followed by an operator-issued access key. No query string credentials. Use the following JSON bodies with the appropriate identity.

| Purpose | Example |
| --- | --- |
| Dashboard snapshot | `{"action":"read"}` |
| Patient history | `{"action":"history","version":0,"text":"Fictional history"}` |
| Transplant desk counts | `{"action":"stock","version":0,"stock":{"Coordinators":2}}` |
| Patient request | `{"action":"send","to":"SITE_ID","kind":"OPD","text":"","share":false}` |
| Blood request | `{"action":"send","to":"BANK_ID","kind":"A+","units":2,"text":""}` |
| Coordinator contact | `{"action":"send","to":"DESK_ID","kind":"Callback","text":""}` |
| Set simulation priority | `{"action":"update","n":1,"revision":0,"zone":"Yellow"}` |
| Confirm receipt | `{"action":"update","n":1,"revision":1,"status":"Acknowledged"}` |

Use me.time for version, and each job's own revision for updates. Send all fields from me.stock when publishing counts. Only recipients can acknowledge or decline pending jobs, or close acknowledged jobs. Senders can cancel open jobs. Only hospital recipients can set a zone. A snapshot includes me, sites, limited, jobs and activity. Successful requests return HTTP 200. Errors include an error code and requestId matching the response header. Refresh before retrying a rejected edit. After network timeouts check the current state before resubmitting. Never log access keys or request bodies.
