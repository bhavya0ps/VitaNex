# Relay Pro | Local first, Vercel second

Private simulation with fictional data only. No clinical use, emergency dispatch, verified identity, blood compatibility, organ allocation or hospital integration. The web app works without Python, Docker, a VPS or a cloud account. This is a new database. No previous SQLite records are imported.

## Windows quick start

Install Node.js 24, extract the ZIP, open PowerShell in the RelayPro folder with package.json and run

    npm.cmd ci
    npm.cmd run db -- demo
    npm.cmd run dev

Or use the included Start-Local.ps1 from a PowerShell session that permits local scripts. On macOS/Linux use npm in place of npm.cmd. Internet access is needed to install packages. Open http://127.0.0.1:4180. Use the final 48-character field from a demo account line to sign in. Store the printed keys privately. Run the demo command only once. On subsequent starts just run npm.cmd run dev. Stop with Ctrl+C. Stop the local server before database management operations. The embedded PostgreSQL directory .relay belongs to one process. Keep DATABASE_URL unset for local use.

## Try the complete flow

1. Use different browser tabs for Mira and Riverbend Medical. Save a fictional history, select the hospital, check sharing and send an Emergency simulation. Default coordinates are in Delhi. GPS is optional and coordinates stay in the browser for distance calculations.
2. At Riverbend, acknowledge and assign a colour. Watch Mira's tab for the response. Close and try OPD with history sharing disabled. The stored snapshot on the previous ticket persists. Dev is a separate patient account.
3. Publish staff, ICU, bed and equipment counts. Updates expire from the recent filter after 15 minutes. Directory matches use straight-line distance. Demo sites have no contact links. Test dialling and external Maps only with controlled test contacts.
4. Request A+ from Rose Blood Centre or a callback from Lake Transplant Desk. Sign in at the other desk and acknowledge. This records a request, without reservations or supply guarantees.
5. Open Model lab even before signing in. Switch the evaluation sample and inspect errors. For training see model/README.md.

## Account operations

Use a separate test phone and coordinates for each fictional site. Substitute values for uppercase placeholders.

    node backend/manage.js add patient "Visitor"
    node backend/manage.js add hospital "Test desk" LAT LON PHONE
    node backend/manage.js add blood "Test centre" LAT LON PHONE
    node backend/manage.js add transplant "Test coordinator" LAT LON PHONE
    node backend/manage.js rotate ACCOUNT_ID

Account IDs are printed before names. The rotate command invalidates the previous key. Do not share keys or commit the .relay folder. Sign out on shared devices.

## Vercel private preview

1. Create a private repository with this directory at its root. Keep .gitignore. Use an isolated empty PostgreSQL database for each environment. Use a provider connection URL with verified TLS, a pooled endpoint compatible with transactions for runtime, and a schema owner connection for initialization. Never use the test credentials in CI for an external database.
2. From your computer, set DATABASE_URL temporarily in PowerShell and initialize the empty preview database. This creates separate keys from local development. The command below reads the connection URL without recording it in command history.

       $env:DATABASE_URL = Read-Host "Preview database connection URL"
       try { node backend/manage.js demo } finally { Remove-Item Env:DATABASE_URL }

   To initialize without fictional accounts run node backend/manage.js init instead. Provision accounts separately against that database. Keep credentials out of screenshots and logs.
3. Import the repository in Vercel using Other, Node 24, npm run build and frontend as the output directory. Set DATABASE_URL as a server-only environment variable for the intended environment. Use a runtime database role with table read/write and sequence permissions, no schema ownership. Keep deployment access restricted. No keys go into the frontend. The function at api/relay.js uses pg, never local storage. The model bundle is offline and only its aggregate JSON report is displayed.
4. Deploy a private preview. Sign in twice using the preview keys, submit and acknowledge a fictional request, reload and check persistence. Check function errors and database connection counts. Roll back application changes through deployment history. Back up the database separately and rehearse restoration before schema changes. No hosted deployment has been performed.

## Verification

    npm test
    npm run browser

Run sequentially with 4289 free. The browser test uses packaged Chromium on Linux. On Windows set $env:CHROME to a local chrome.exe path. For the PostgreSQL concurrency test set DATABASE_URL to an empty disposable database named relay_ci and run node tests/pg-test.js. It seeds that database and leaves test rows. The included GitHub Actions workflow runs these checks on Linux plus model reload checks.

## Architecture and operating limits

The responsive client calls a single same-origin JSON endpoint. Local mode uses PGlite with the same schema and service as PostgreSQL. State changes lock the actor and affected ticket, compare revisions, and append activity in one transaction. The cloud pool permits three connections per warm instance. Budget for simultaneous instances at the provider. Jobs are scoped by sender or recipient. Emergency simulations precede OPD, followed by supply requests. Within each group the illustrative order is red, unreviewed, yellow, green and then ticket number.

Current limits include five-second foreground polling, the first 500 eligible directory entries, all active tickets and the latest 30 finished tickets per account. The directory warns when truncated. Very large active queues can exceed response limits. Keys are long-lived, stored in tab storage and hashed in the database. The activity list covers changes, not every read. There is no automatic deletion of shared histories.

Before scaling, implement spatial search and paginated queues, durable event delivery with retry and escalation, distributed abuse controls, staff SSO and MFA, session expiry, consent revocation, access auditing, data retention, encryption and key management, verified facility feeds, failover and restore drills. Load test the expected traffic and connection limits with realistic queue sizes. Clinical, privacy and security sign-off remain necessary. No claims of production capacity or clinical accuracy are made.

## Where to make changes

| Folder | Responsibility |
| --- | --- |
| frontend | Static browser application. app.js owns session state and refresh. client.js wraps HTTP calls. queue.js renders tickets and activity. directory.js handles resource filters and submissions. lab.js displays aggregate results. ui.js contains shared view helpers. |
| backend | HTTP contract, request IDs, business services, database adapters, schema and account provisioning. See backend/README.md. |
| api | Vercel function entry point only. |
| model | Standalone offline Python project with source, saved ensemble, validation and report publishing. |
| tests | Local API, PostgreSQL concurrency and browser workflows. |
| .github/workflows | Automated checks for pull requests and pushes. |

The frontend directory is public. Keep credentials, private documents and model weights outside it. Add new static asset paths to the allowlist in backend/local.js. Deploy the repository root so that Vercel also sees api and backend.
