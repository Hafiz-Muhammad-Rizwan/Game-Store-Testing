# GameVault Next.js UI Automation Framework

This guide explains how to run the GameVault site and its UI automation, where each part lives, and how the framework fits together. It is written as a project walkthrough for setup, maintenance, and a viva presentation.

## 1. What this project does

GameVault is a game-store frontend built with Next.js. An Express API supports accounts, products, and purchases, and can use a local MySQL database. The automation layer uses Playwright for browser testing, `playwright-bdd` for Gherkin scenarios, Page Objects to organize browser actions, and Allure for reports.

The browser tests use API mocks for account, admin, and checkout flows so those examples can be tested without creating real accounts or purchases. The search-data test demonstrates loading its examples from a selected source.

## 2. Folder map

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router pages and shared UI. Each route folder contains a small `page.jsx` that renders a shared component. |
| `app/components/Site.jsx` | Shared client-side store, account/recovery, cart, product, and admin UI. |
| `app/globals.css` | Shared visual styles. |
| `public/` | Store images, icons, and other static browser assets. |
| `server.js` | Express API server and MySQL-backed application endpoints. |
| `database/Testing.sql` | SQL script that creates the `Testing` database, schema, and sample rows. |
| `tests/` | Playwright browser tests and BDD features/steps. |
| `tests/pages/` | Page Objects: reusable selectors and actions for each UI area. |
| `tests/models/` | Plain test-data objects such as accounts and games; these are not UI pages or database models. |
| `tests/features/` | Human-readable Gherkin scenarios and Scenario Outlines. |
| `tests/steps/` | JavaScript implementations of Gherkin Given/When/Then steps. |
| `src/test-data/` | Data-source adapters for JSON, Excel, MySQL, and Redis. |
| `test-data/` | Default JSON data used by search tests. |
| `scripts/affected-tests.js` | Maps changed files to the smallest relevant test suites for CI. |
| `scripts/fix-pages-assets.js` | Fixes static asset URLs for a GitHub Pages repository subpath after export. |
| `.github/workflows/tests.yml` | Pull-request/push test workflow and main-branch Pages deployment. |
| `.env` | Local secrets and settings. It is ignored by Git; do not commit it. |
| `.env.example` | Safe configuration template with no local password. |
| `.next-playwright/` | Separate ignored Next.js dev cache used by Playwright so browser runs do not conflict with production builds in `.next/`. |

### Main routes

| URL | Page |
| --- | --- |
| `/` | Store home and search |
| `/products` | Product collection |
| `/game/1` through `/game/8` | Static game detail examples |
| `/cart` | Shopping cart and checkout UI |
| `/about` | About page |
| `/login`, `/signup` | Account pages |
| `/forgot-password`, `/verify-otp`, `/reset-password` | Recovery flow |
| `/admin` and `/admin/...` | Product and user administration pages |

## 3. Setup and run locally

Install Node.js 20 or newer and MySQL if you want to exercise the local API/database. From the project directory:

```powershell
npm install
npx playwright install
```

The repository already has `.env` locally. If setting up a clean checkout, copy the template once and fill in local values:

```powershell
Copy-Item .env.example .env
```

Do not replace an existing `.env`; it may contain your local credentials. Start both Next.js and the API:

```powershell
npm run dev
```

Next.js listens on port `3000`; Express listens on port `4000`. To start just one service, use `npm run web` or `npm run api` in separate terminals. Open `http://127.0.0.1:3000` for the site.

### MySQL setup

Set the local database values in `.env` (`DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD` to your local password, `DB_NAME=Testing`). Then run the project schema in MySQL Workbench or the MySQL command line:

```powershell
mysql -h 127.0.0.1 -u root -p < database/Testing.sql
```

Enter the password at the prompt. The script creates the database and example tables/data. It does not create your MySQL server or user; MySQL must be installed and running first. Verify the API connection by starting `npm run api` and checking its startup output. The browser tests do not require MySQL because their API routes are mocked.

## 4. Running tests and seeing browsers

```powershell
npm run test:e2e                 # Playwright UI suite in configured browser projects
npm run test:bdd                 # Generate and run the Gherkin scenarios
npm test                         # Both suites
npm run test:smoke               # Scenarios tagged @smoke
npm run test:report:generate     # Create the Allure HTML report
npm run test:report              # Generate and open the Allure report
```

Browser projects are Chromium, Firefox, WebKit, and a mobile Chrome viewport. Playwright runs headless by default, so no browser window appears. Headless browsers are usual for CI because they need no desktop and are more reliable in automation. The test server uses a separate `.next-playwright/` cache to avoid clashes with a production build in `.next/`. UI expectations wait up to 15 seconds to accommodate slower engines and development startup. The default is one worker because this project’s Next.js dev server is CPU-limited; increase `PLAYWRIGHT_WORKERS` only when the machine has enough resources. To watch the Chromium tests in a visible window:

```powershell
npm run test:e2e:headed
```

To watch the full set of projects (multiple visible windows; slower and more resource intensive):

```powershell
npx playwright test --headed --workers=1
```

Close the visible browser only after the run completes. `PLAYWRIGHT_WORKERS` controls local parallelism; for example, set `$env:PLAYWRIGHT_WORKERS='2'` in PowerShell to run with two workers.

### Why a run may report 92 tests

Playwright counts each test once per project. This repository currently has 23 Playwright test definitions across the store, account, and admin specs. Four configured projects produce `23 × 4 = 92` browser test cases. These are not 92 pages or 92 different flows. Gherkin tests are generated/run separately by `npm run test:bdd`. Run only one browser with:

```powershell
npx playwright test --project=chromium
```

## 5. Test design: Page Objects and Models

The Page Object Model (POM) puts UI locators and common browser actions in classes under `tests/pages/`. A test describes the behavior; its page object knows how to interact with the page. Current page objects are `AccountPage`, `StorePage`, `CartPage`, and `AdminPage`.

The `tests/models/` classes are test-data models, not another UI automation pattern. `AccountModel` and `GameModel` keep test values in one predictable shape. For example, `AccountModel.admin()` creates the account data used by the login test, while `AccountPage.fillLogin()` performs the UI interaction. Keeping those responsibilities separate avoids mixing data setup with selectors.

Example:

```js
const account = AccountModel.admin();
const loginPage = new AccountPage(page);
await loginPage.open();
await loginPage.fillLogin(account.email, account.password);
await loginPage.submitLogin();
```

When a selector changes, update the corresponding page object once. Keep assertions in the test when they describe the behavior being verified; page objects may expose locator helpers for repeated checks.

## 6. Gherkin and data-driven examples

Feature files live in `tests/features/`. Gherkin uses `Given` for context, `When` for an action, and `Then` for the expected outcome. `tests/features/store.feature` includes a Scenario Outline. Its two rows run the same search behavior for two different term/game pairs. Step implementations live in `tests/steps/store.steps.js` and use `StorePage`.

Run `npm run test:bdd`; `playwright-bdd` generates executable tests under `.features-gen/` (ignored by Git), then Playwright runs them. Edit the feature and steps, not generated files.

## 7. Switching test-data sources

`src/test-data/index.js` reads `TEST_DATA_SOURCE` from `.env` and selects the matching adapter. JSON is the default. The search test calls `loadTestData()` and then uses each returned row; it does not need changes when the provider changes, as long as the row fields remain `searchTerm` and `expectedGame`.

| Setting | Adapter | Required configuration |
| --- | --- | --- |
| `TEST_DATA_SOURCE=json` | Reads the JSON file | `TEST_DATA_JSON` (default `./test-data/store-search.json`) |
| `TEST_DATA_SOURCE=excel` | Reads a worksheet; first row is headers | `TEST_DATA_EXCEL`, `TEST_DATA_SHEET`; columns `searchTerm`, `expectedGame` |
| `TEST_DATA_SOURCE=mysql` | Runs a read-only query in MySQL | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, optionally `TEST_DATA_QUERY` |
| `TEST_DATA_SOURCE=redis` | Reads JSON from a Redis key | `REDIS_URL`, `TEST_DATA_REDIS_KEY` |

To change source, edit the `TEST_DATA_SOURCE` line in `.env`, set that source’s connection/path variables, then run the data-source test. For MySQL, run `database/Testing.sql` first. The adapter only accepts `SELECT` queries. Each provider must return an array of records with the same `searchTerm` and `expectedGame` properties. ExcelJS reads an `.xlsx` workbook; Redis values should contain a JSON array.

## 8. Reports and failure debugging

Playwright saves traces, screenshots, and video for failures under `test-results/`. The configured Allure reporter writes raw results to `allure-results/`. Generate the visual report with:

```powershell
npm run test:report:generate
```

The generated report is under `allure-report/` and is ignored by Git. For a Playwright trace from a failing test:

```powershell
npx playwright show-trace test-results/<failure-folder>/trace.zip
```

Check the first exception, route mock, and page snapshot in `error-context.md`. A browser run may show more failures when many workers compete for a slow dev server; use the default two workers or set one worker to diagnose. A test report is evidence about the exact code/run that produced it, so rerun after fixing tests before presenting fresh results.

## 9. GitHub Actions and GitHub Pages

`.github/workflows/tests.yml` runs for pull requests and pushes to `main`/`master`. Its Playwright job pins `ubuntu-24.04`; `ubuntu-latest` now resolves to Ubuntu 26.04, which is not supported by this installed Playwright build. `scripts/affected-tests.js` maps changed paths to store, account, admin, smoke, or all suites. For example, a CSS-only change should select smoke checks; a shared component, API, test-data adapter, database, or test configuration change should select the full suite. Update the mapping when adding a new independent page area. CI installs Chromium headlessly and uploads test artifacts even if a test fails.

After successful tests on a push to `main` or `master`, the workflow builds the Next.js static export and deploys `out/` to GitHub Pages. In repository settings, choose **Settings → Pages → Build and deployment → GitHub Actions**. The Pages build uses the repository name as its base path and applies `scripts/fix-pages-assets.js` so scripts load correctly from a project URL.

GitHub Pages serves static files; it cannot run Express or MySQL. The catalog can load its sample data there, but accounts, admin actions, and checkout require the API hosted elsewhere. Add the repository Actions variable `GAMESTORE_API_URL` with the public API URL, and configure `FRONTEND_ORIGIN` on the API host to allow the Pages origin. Keep passwords, tokens, and private API keys in local `.env` or GitHub secrets; never add them to source or a committed workflow file.

Use feature branches and pull requests. Review the changed-file test scope and CI artifacts before merging. Keep issues focused on a reproducible bug, requested feature, or documentation change.

## 10. Useful viva summary

- **Why Next.js?** It provides file-based routes, shared React components, and an export mode for static hosting.
- **Why Playwright?** It drives real browser engines, supports auto-waiting assertions, traces, screenshots, and parallel projects.
- **Why POM?** It puts selectors/actions in page-specific classes, reducing duplication and making UI changes easier to maintain.
- **Why models?** They hold well-shaped example data separately from browser interactions.
- **Why BDD?** Gherkin makes example behavior readable to both technical and non-technical reviewers; Scenario Outlines reuse a flow with multiple data rows.
- **How is data selected?** `TEST_DATA_SOURCE` chooses the adapter; the test consumes the adapter’s common record shape.
- **Why CI suite selection?** A changed-file map avoids running unrelated domains for focused changes while shared code triggers broader coverage.
- **Why do browsers not appear?** Playwright defaults to headless mode; `npm run test:e2e:headed` opens Chromium visibly.
- **What does 92 mean?** It is 23 spec definitions multiplied by four browser projects, not 92 separate website pages.
- **What can Pages host?** The static Next.js output. A live Express/MySQL API must be deployed separately.
