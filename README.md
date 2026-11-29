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
| `database/Testing.sql` | SQL script that creates application tables and sample rows in the database selected in your MySQL client. |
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

Set the local database values in `.env` (`DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, your local `DB_PASSWORD`, `DB_NAME=Testing`). The SQL file creates tables in whichever database/schema you select when running it. Create the local schema and apply the tables:

```powershell
mysql -h 127.0.0.1 -u root -p -e "CREATE DATABASE IF NOT EXISTS Testing"
Get-Content database/Testing.sql | mysql -h 127.0.0.1 -u root -p Testing
```

Enter the password at each prompt. The script creates the example tables and data inside the selected schema; it does not create your MySQL server or user. For the hosted account, use `DB_HOST=sql12.freesqldatabase.com`, port `3306`, and the provider-issued `DB_NAME` and `DB_USER` (`sql12841680` for both). Select that provider database in phpMyAdmin before running `database/Testing.sql`. MySQL calls a schema and a database the same thing: `Testing` can be your local schema or a Workbench connection label, but the provider-issued database is `sql12841680`. Do not set `DB_NAME=Testing` on that host unless the provider actually created a database with that name. Verify the API connection by starting `npm run api`; the API process needs a running/reachable MySQL server.

The hosted credentials are stored only in the ignored local `.env` for local runs. In GitHub, create repository Actions secrets named `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `TEST_DATA_SOURCE`, `TEST_DATA_JSON`, `TEST_DATA_EXCEL`, `TEST_DATA_SHEET`, `TEST_DATA_QUERY`, `TEST_DATA_REDIS_KEY`, and `REDIS_URL` as needed. The workflow passes these secrets to the test process; it does not write them into a committed `.env`. Set `TEST_DATA_SOURCE` to `json` for the bundled JSON cases, or to `mysql` only after the `TestSearchCases` table exists in the configured provider database. Secret values are optional for providers that are not in use; an unset source defaults to JSON.

## 4. Running tests and seeing browsers

```powershell
npm run test:e2e                 # Playwright UI suite in configured browser projects
npm run test:bdd                 # Generate and run the Gherkin scenarios
npm run test:bdd:headed           # Show the Gherkin Chromium run locally
npm test                         # Both suites
npm run test:smoke               # Scenarios tagged @smoke
npm run test:report:generate     # Create the Allure HTML report
npm run test:report              # Generate and open the Allure report
```

Browser projects are Chromium, Firefox, WebKit, and a mobile Chrome viewport. Playwright runs headless by default, so no browser window appears. Headless browsers are usual for CI because they need no desktop and are more reliable in automation. The test server uses a separate `.next-playwright/` cache to avoid clashes with a production build in `.next/`. UI expectations wait up to 15 seconds to accommodate slower engines and development startup. The default is one worker because this project’s Next.js dev server is CPU-limited; increase `PLAYWRIGHT_WORKERS` only when the machine has enough resources. To watch the Chromium tests in a visible window:

```powershell
npm run test:e2e:headed
```

GitHub-hosted Actions runs browsers headlessly. It uploads the Allure HTML report, raw Allure results, failure traces, and screenshots in the `ui-test-results` artifact. The artifact is downloadable from the Actions run summary for 14 days; CI does not save report files into the source repository.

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

`src/test-data/index.js` reads `TEST_DATA_SOURCE` from the process environment (GitHub Actions secrets in CI, `.env` locally) and selects the matching adapter. JSON is the default. This setting selects only the data-driven search test’s input rows; it does not switch every part of the application to JSON. The search test calls `loadTestData()` and then uses each returned row; it does not need changes when the provider changes, as long as the row fields remain `searchTerm` and `expectedGame`.

| Setting | Adapter | Required configuration |
| --- | --- | --- |
| `TEST_DATA_SOURCE=json` | Reads the JSON file | `TEST_DATA_JSON` (default `./test-data/store-search.json`) |
| `TEST_DATA_SOURCE=excel` | Reads a worksheet; first row is headers | `TEST_DATA_EXCEL`, `TEST_DATA_SHEET`; columns `searchTerm`, `expectedGame` |
| `TEST_DATA_SOURCE=mysql` | Runs a read-only query in MySQL | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, optionally `TEST_DATA_QUERY` |
| `TEST_DATA_SOURCE=redis` | Reads JSON from a Redis key | `REDIS_URL`, `TEST_DATA_REDIS_KEY` |

To change source locally, edit `TEST_DATA_SOURCE` in `.env`; in CI, change the `TEST_DATA_SOURCE` repository secret. Set that source’s connection/path settings, then run the data-source test. For MySQL, select the configured database and run `database/Testing.sql` first. The adapter only accepts `SELECT` queries. Each provider must return an array of records with the same `searchTerm` and `expectedGame` properties. ExcelJS reads an `.xlsx` workbook; Redis values should contain a JSON array.

The other UI tests are not all driven by this adapter. Account, admin, and checkout tests intercept API requests and return controlled test responses, so they do not create real users or require the database. The storefront itself starts with seeded game data and tries to fetch live products from the Express API. When UI tests run without `server.js`, that API is intentionally not started; the Next.js test configuration disables its API proxy, and the storefront keeps using its seed data. Therefore a refused `127.0.0.1:4000` proxy connection is not a MySQL error and does not mean JSON tests need a database.

### Switching providers with examples

Only the search-data test calls `loadTestData()` and changes provider when `TEST_DATA_SOURCE` changes. Use the same record shape in every provider:

```json
[{"searchTerm":"Shadow","expectedGame":"Shadow Blade"}]
```

- **JSON:** set `TEST_DATA_SOURCE=json`; the default file is `test-data/store-search.json`.
- **Excel:** set `TEST_DATA_SOURCE=excel`, point `TEST_DATA_EXCEL` at an `.xlsx` workbook, and set `TEST_DATA_SHEET`. The first worksheet row must contain `searchTerm` and `expectedGame` headers.
- **MySQL:** set `TEST_DATA_SOURCE=mysql`, connect to the provider database with the `DB_*` settings, and run `database/Testing.sql` there first. The default `TEST_DATA_QUERY` selects from `TestSearchCases`. The adapter only permits a `SELECT` query.
- **Redis:** set `TEST_DATA_SOURCE=redis`, `REDIS_URL`, and `TEST_DATA_REDIS_KEY`. Store a JSON array at that Redis key; for example, with `redis-cli`, run `SET gamestore:test:search-cases '[{"searchTerm":"Shadow","expectedGame":"Shadow Blade"}]'`.

The BDD Scenario Outline reads its rows from the `Examples` table in the `.feature` file. Changing `TEST_DATA_SOURCE` does not change that Gherkin table, nor does it switch login/signup UI mocks or make every page query the selected source.

### End-to-end run flow

1. `npm install` installs the Next.js app, Playwright, BDD integration, Allure reporter, and data-source drivers.
2. Locally, `dotenv` reads `.env`; in GitHub Actions, the workflow injects repository secrets and defaults `TEST_DATA_SOURCE` to `json`.
3. `npm test` runs the Playwright UI specs, then generates BDD tests from the Gherkin feature and runs those. Each Playwright config starts a test-mode Next.js server on port 3000. Account/admin/checkout tests use API mocks; the search-data spec reads its examples using `loadTestData()` from the selected source.
4. The Playwright Allure reporter writes raw results to `allure-results/`; failed tests can also write screenshots and traces to `test-results/`.
5. Locally, `npm run test:report:generate` creates `allure-report/`. In Actions, an always-run workflow step generates the HTML report when results exist and uploads reports and diagnostics as the `ui-test-results` artifact for 14 days.
6. A push to `main`/`master` triggers Pages deployment after the UI test job succeeds. Pull requests and pushes to those branches run the test workflow; the changed-file mapper chooses relevant suites where possible. Each Pages artifact name includes the workflow run ID and attempt number, so rerunning deployment cannot leave multiple artifacts with the default `github-pages` name and confuse the deploy action.

To use a remote data provider in GitHub, make sure it is reachable from the hosted runner and add its connection values as repository Actions secrets. Redis behavior is implemented, but it has not been verified against a live Redis service in this workspace; configure a reachable `REDIS_URL` and store a JSON array at the selected key before choosing it.

## 8. Environment variables

`.env.example` is the safe local template; `.env` is the ignored file used for local values. In GitHub Actions, the workflow maps repository secrets into the test process. Keep passwords and tokens out of `.env.example` and committed files.

| Variable | Purpose |
| --- | --- |
| `DB_HOST` | MySQL host. Use `127.0.0.1` locally or the provider hostname remotely. |
| `DB_PORT` | MySQL TCP port, normally `3306`. |
| `DB_USER` | MySQL username. |
| `DB_PASSWORD` | MySQL password; keep it in local `.env` or GitHub secret `DB_PASSWORD`. |
| `DB_NAME` | Database/schema selected for MySQL. Use `Testing` locally or the provider-assigned `sql12841680` remotely. |
| `DB_SSL` | Set `true` only when the MySQL host requires TLS; otherwise `false`. |
| `PORT` | Express API listening port; defaults to `4000`. |
| `JWT_SECRET` | Secret used to sign and verify login tokens. |
| `Mail_User`, `Mail_Password` | SMTP account credentials used by the API for email/OTP delivery. Store as GitHub secrets `MAIL_USER` and `MAIL_PASSWORD`. |
| `MAIL_SERVICE` | Nodemailer service name; defaults to `gmail`. |
| `REDIS_URL` | Redis connection URL, used by the Redis test-data adapter. |
| `TEST_DATA_SOURCE` | Chooses `json`, `excel`, `mysql`, or `redis` for the search-data test. Defaults to `json`. |
| `TEST_DATA_JSON` | JSON test-data file path. |
| `TEST_DATA_EXCEL` | Excel `.xlsx` workbook path. |
| `TEST_DATA_SHEET` | Worksheet name, default `SearchCases`. |
| `TEST_DATA_QUERY` | Read-only MySQL query returning `searchTerm` and `expectedGame`. |
| `TEST_DATA_REDIS_KEY` | Redis key containing the JSON array of search cases. |
| `BASE_URL` | Base address for Playwright; defaults to the local Next.js server at `http://127.0.0.1:3000`. |
| `API_PROXY_TARGET` | Express API address used by the local Next.js rewrite; defaults to `http://127.0.0.1:4000`. The rewrite is disabled in Playwright-only mode. |
| `NEXT_PUBLIC_API_URL` | Public API URL embedded in browser code. This is not secret; never put a password or token in a `NEXT_PUBLIC_*` value. |
| `NEXT_PUBLIC_BASE_PATH` | Public path prefix for a GitHub Pages project site. |
| `FRONTEND_ORIGIN` | Comma-separated origin allowlist for Express CORS. |
| `GITHUB_PAGES` | Build flag set by the Pages workflow to create the static export. |
| `PLAYWRIGHT_TEST` | Internal flag used by Playwright to isolate the Next.js cache and skip the unused API proxy. |
| `PLAYWRIGHT_WORKERS` | Optional number of local Playwright workers; default is one. |
| `HEADED` | Set to `true` to request visible browser mode locally. The headed npm scripts also set the Playwright CLI flag. |

For CI, the workflow reads `DB_*`, `TEST_DATA_*`, and `REDIS_URL` from same-named GitHub repository secrets. `TEST_DATA_SOURCE` is a setting rather than a credential, but it is mapped from a repository secret so CI provider selection can be changed without editing code. If that secret is unset, the workflow defaults to JSON.

## 9. Reports and failure debugging

Playwright saves traces and screenshots for failures under `test-results/`. The configured Allure reporter writes raw results to `allure-results/`. Generate the visual report locally with:

```powershell
npm run test:report:generate
```

The generated report is under `allure-report/` and is ignored by Git. On GitHub Actions, the workflow generates the Allure HTML report and uploads it with Playwright results as the `ui-test-results` workflow artifact. The report is downloadable from the run’s **Summary → Artifacts** for 14 days; it is not committed to the source repository. For a Playwright trace from a failing test:

```powershell
npx playwright show-trace test-results/<failure-folder>/trace.zip
```

Check the first exception, route mock, and page snapshot in `error-context.md`. A browser run may show more failures when many workers compete for a slow dev server; the default is one worker, and `PLAYWRIGHT_WORKERS` can be increased on faster machines. A test report is evidence about the exact code/run that produced it, so rerun after fixing tests before presenting fresh results.

## 10. GitHub Actions and GitHub Pages

`.github/workflows/tests.yml` runs for pull requests and pushes to `main`/`master`. Its Playwright job pins `ubuntu-24.04`; `ubuntu-latest` now resolves to Ubuntu 26.04, which is not supported by this installed Playwright build. `scripts/affected-tests.js` maps changed paths to store, account, admin, smoke, or all suites. For example, a CSS-only change should select smoke checks; a shared component, API, test-data adapter, database, or test configuration change should select the full suite. Update the mapping when adding a new independent page area. CI installs Chromium headlessly and uploads test artifacts even if a test fails.

After successful tests on a push to `main` or `master`, the workflow builds the Next.js static export and deploys `out/` to GitHub Pages. In repository settings, choose **Settings → Pages → Build and deployment → GitHub Actions**. The Pages build uses the repository name as its base path and applies `scripts/fix-pages-assets.js` so scripts load correctly from a project URL.

GitHub Pages serves static files; it cannot run Express or MySQL. The catalog can load its sample data there, but accounts, admin actions, and checkout require the API hosted elsewhere. Add the repository Actions variable `GAMESTORE_API_URL` with the public API URL, and configure `FRONTEND_ORIGIN` on the API host to allow the Pages origin. Keep passwords, tokens, and private API keys in local `.env` or GitHub secrets; never add them to source or a committed workflow file.

Use feature branches and pull requests. Review the changed-file test scope and CI artifacts before merging. Keep issues focused on a reproducible bug, requested feature, or documentation change.

## 11. Useful viva summary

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
