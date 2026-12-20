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
as pipeline artifacts. It runs on Microsoft-hosted `ubuntu-latest` by default. Set `agentPoolName` in the
YAML to use a self-hosted pool, for example on a new org with no hosted parallelism.

## Demo notes

- Use **Reset Demo** to restore seeded reservations, party selection, and re-ride tokens.
- Reservations, party selection, and redeemed passes persist in `localStorage`.
- Park time starts at 10:42 AM so a live walkthrough always has a full day ahead.
- This project is not affiliated with The Walt Disney Company.
