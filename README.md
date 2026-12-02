# GameVault Next.js UI Automation Framework

This guide explains how to run the GameVault site and its UI automation, where each part lives, and how the framework fits together. It is written as a project walkthrough for setup, maintenance, and a viva presentation.

## 1. What this project does

GameVault is a game-store frontend built with Next.js. An Express API supports accounts, products, and purchases, and can use a local MySQL database. The automation layer uses **Python Playwright** with pytest, `pytest-bdd` for Gherkin scenarios, Page Objects to organize browser actions, and Allure for reports. The web application and API remain JavaScript/Node.js; Python is used for browser automation.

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
| `src/test-data/` | Data-source adapters for JSON, Excel, MySQL, and Redis. |
| `python_tests/` | Python pytest UI checks, BDD feature, and Python Page Objects. |
| `python_tests/test_store.py` | Store search, filtering, cart, details, checkout, newsletter and data-provider UI checks. |
| `python_tests/test_account.py` | Login, signup, email validation, OTP, and password recovery UI checks. |
| `python_tests/test_admin.py` | Admin logout, product CRUD, user management, and purchase history UI checks. |
| `python_tests/features/` | Gherkin Scenario Outline used by pytest-bdd. |
| `python_tests/pages/` | Python Page Objects that encapsulate UI locators and actions. |
| `python_tests/models/` | Python dataclasses for reusable account and game test records. |
| `requirements-test.txt` | Python test framework and data-provider dependencies. |
| `pytest.ini` | Test discovery, browser, base URL, Allure output, and markers. |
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
python -m pip install -r requirements-test.txt
python -m playwright install chromium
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
python -m pytest                 # Python Playwright UI and BDD suite
python -m pytest -m smoke        # Fast smoke checks only
python -m pytest --headed        # Show the browser locally
npm run test:report:generate     # Create the Allure HTML report
npm run test:report              # Generate and open the Allure report
```

`python_tests/conftest.py` starts the Next.js web server if it is not already available. The API is not required for mocked browser scenarios. For BDD, `pytest-bdd` loads `python_tests/features/store.feature` and its pytest step definitions during collection. The Python suite contains equivalents of all 23 former Playwright test definitions plus the BDD Scenario Outline.

Pytest runs Chromium headless by default, so no browser window appears. Install additional engines with `python -m playwright install firefox webkit`, then select one with `--browser firefox` or `--browser webkit`. To watch a Chromium smoke run in a visible window:

```powershell
python -m pytest --headed -m smoke
```

GitHub-hosted Actions runs browsers headlessly. It uploads the Allure HTML report, raw Allure results, failure traces, and screenshots in the `ui-test-results` artifact. The artifact is downloadable from the Actions run summary for 14 days; CI does not save report files into the source repository.

To watch the full set of projects (multiple visible windows; slower and more resource intensive):

```powershell
python -m pytest --headed
```

The browser window closes when the run finishes.

### Test count

The Python port has 23 UI test definitions across store, account, and admin modules. The JSON data source has two input rows, so the parameterized data-source test produces two executions. The Gherkin Scenario Outline also expands to two examples. These are executions, not pages. The Python Playwright suite defaults to Chromium; add `--browser firefox` or `--browser webkit` after installing that browser to run another engine:

```powershell
python -m pytest --browser chromium
```

## 5. Test design: Page Objects and Models

The Page Object Model (POM) puts UI locators and common browser actions in classes under `python_tests/pages/`. A test describes the behavior; its page object knows how to interact with the page. Current page objects are `AccountPage`, `StorePage`, and `AdminPage`.

The `python_tests/models/` classes are test-data models, not UI pages. `Account` and `Game` dataclasses keep values in a predictable shape. For example, `admin_account()` creates login data, while `AccountPage.fill_login()` performs browser interaction.

Python example:

```js
user = admin_account()
login = AccountPage(page)
login.open()
login.fill_login(user.email, user.password)
login.submit_login()
```

When a selector changes, update the corresponding page object once. Keep assertions in the test when they describe the behavior being verified.

## 6. Gherkin and data-driven examples

Feature files live in `python_tests/features/`. Gherkin uses `Given` for context, `When` for an action, and `Then` for the expected outcome. `python_tests/features/store.feature` includes a Scenario Outline. Its two rows run the same search behavior for two different term/game pairs. Step definitions are in `python_tests/features/test_store_bdd.py` and use `StorePage`.

Run `python -m pytest python_tests/features/test_store_bdd.py`; `pytest-bdd` discovers the feature scenarios directly. Edit the feature and its Python step definitions.

## 7. Switching test-data sources

`python_tests/test_store.py` reads `TEST_DATA_SOURCE` from the process environment (GitHub Actions secrets in CI, `.env` locally) and selects the matching Python adapter. JSON is the default. This setting selects only the data-driven search test’s input rows; it does not switch every part of the application to JSON. The search test consumes each returned row with `searchTerm` and `expectedGame` fields.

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
3. `python -m pytest` runs the Python UI checks and BDD scenarios. The pytest fixture starts a test-mode Next.js server on port 3000. Account/admin/checkout tests use API mocks; the search-data spec reads examples using the Python adapter in `python_tests/test_store.py`.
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
| `PLAYWRIGHT_TEST` | Internal flag set by the pytest fixture to isolate the Next.js cache and skip the unused API proxy. |
| `PLAYWRIGHT_WORKERS` | Legacy Node Playwright setting; not used by the Python runner. |
| `HEADED` | Legacy Node runner setting; Python headed mode is requested with `pytest --headed`. |

For CI, the workflow reads `DB_*`, `TEST_DATA_*`, and `REDIS_URL` from same-named GitHub repository secrets. `TEST_DATA_SOURCE` is a setting rather than a credential, but it is mapped from a repository secret so CI provider selection can be changed without editing code. If that secret is unset, the workflow defaults to JSON.

## 9. Reports and failure debugging

Playwright saves traces and screenshots for failures under `test-results/`. The configured Allure reporter writes raw results to `allure-results/`. Generate the visual report locally with:

```powershell
npm run test:report:generate
```

The generated report is under `allure-report/` and is ignored by Git. On GitHub Actions, the workflow generates the Allure HTML report and uploads it with Playwright results as the `ui-test-results` workflow artifact. The report is downloadable from the run’s **Summary → Artifacts** for 14 days; it is not committed to the source repository. For a Playwright trace from a failing test:

```powershell
python -m pytest --tracing retain-on-failure
```

Check the first exception, route mock, screenshot, and trace from `test-results/`. A test report is evidence about the exact code/run that produced it, so rerun after fixing tests before presenting fresh results.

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
- **Why do browsers not appear?** Playwright defaults to headless mode; `python -m pytest --headed` opens Chromium visibly.
- **Where are the Python tests?** `python_tests/test_store.py`, `test_account.py`, and `test_admin.py` contain the browser scenarios; `features/` contains the Gherkin examples.
- **What can Pages host?** The static Next.js output. A live Express/MySQL API must be deployed separately.
