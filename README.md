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
