# Disney FastPass VIP · Demo Portal

Unofficial interview demo of a Platinum VIP FastPass portal. All park data is mocked and stored in the browser.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## End-to-end tests (Playwright)

Smoke tests in `e2e/` cover the main flows: book, cancel, reschedule, redeem, itinerary, and Reset Demo.
Playwright starts the Vite dev server itself (`webServer` in `playwright.config.ts`, port 4173), and each
test runs in a fresh browser context, so it always starts from the seeded demo state.

```bash
npm ci
npx playwright install --with-deps chromium   # first run only
npm run test:e2e                              # headless run
npm run test:e2e:ui                           # interactive UI mode
npm run test:e2e:report                       # open the last HTML report
```

Outputs:

- `reports/junit/results.xml`: JUnit XML (published to Azure DevOps Test Results, which qTest Pulse consumes)
- `reports/html/`: Playwright HTML report
- `test-results/`: traces, screenshots, and videos for failed tests

Selectors use stable `data-testid` attributes (for example `attraction-card-<id>`, `pass-card-<id>`,
`reservation-confirm`, `window-option`). Prefer adding a `data-testid` over selecting by styling classes.

## CI (Azure DevOps)

`azure-pipelines.yml` runs `npm ci` → lint → build → Playwright, publishes JUnit results to the run's
**Tests** tab, and uploads the HTML report (`playwright-html-report`) and JUnit XML (`playwright-junit`)
as pipeline artifacts. The web jobs run on Microsoft-hosted `ubuntu-latest`. The `legacyPoolName`
variable (`Default`) names the self-hosted pool for the **Legacy** stage. That stage runs the pywinauto suite
in [`legacy-tests/`](legacy-tests/README.md) against the legacy VIP Database desktop app on Jay's interactive
Windows agent, in parallel with the web tests, and doesn't gate deploy.

### qTest results

After the Playwright and legacy test runs, the pipeline calls [`scripts/qtest_publish.py`](scripts/qtest_publish.py),
which turns a JUnit file into qTest automated test logs (`POST /api/v3/projects/{id}/auto-test-logs`). qTest
matches each result to a test case by its **Automation Content** field, `<classname>#<name>` (for example
`smoke.spec.ts#FastPass VIP smoke › book a VIP pass @smoke`), and creates a test case under `--module` when
none matches. Runs land in test cycle `QTEST_TEST_CYCLE_ID` (CL-1, "Azure Pipelines CI (automated)"), in one
sub-cycle per module. The script needs the secret pipeline variable `QTEST_API_TOKEN` and skips cleanly
without it; `QTEST_URL` and `QTEST_PROJECT_ID` are set in the YAML. To try it locally:

```bash
QTEST_URL=https://sademo.qtestnet.com QTEST_PROJECT_ID=158502 QTEST_API_TOKEN=... \
  python3 scripts/qtest_publish.py --junit reports/junit/results.xml --test-cycle 8801320 \
  --module "Playwright FastPass VIP Portal (web smoke)"
```

Add `--dry-run` to print the payload without posting it.

### Deploy (Azure Static Web Apps)

After tests pass on `main` (not for PRs), the **Deploy** stage publishes the built `dist/` to Azure Static
Web Apps with `AzureStaticWebApp@0` (`skip_app_build: true`; the pipeline already built the app). PR builds
deploy to a preview environment named `pr<PR number>` (set `enablePrPreview` to `'false'` to turn this off).
Both read the secret variable `AZURE_STATIC_WEB_APPS_API_TOKEN` (a pipeline variable, or a variable group
linked in the YAML). SPA fallback routing lives in `public/staticwebapp.config.json`, which Vite copies into
`dist/`.

To check routing locally: `npm run build && npx @azure/static-web-apps-cli start dist`.

## Demo notes

- Use **Reset Demo** to restore seeded reservations, party selection, and re-ride tokens.
- Reservations, party selection, and redeemed passes persist in `localStorage`.
- Park time starts at 10:42 AM so a live walkthrough always has a full day ahead.
- This project is not affiliated with The Walt Disney Company.
