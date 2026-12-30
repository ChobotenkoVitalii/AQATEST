# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Install dependencies: `npm ci`
- Run all tests (all projects below): `npx playwright test` (there is no `npm test` script)
- Run only the E2E project: `npm run ui-e2e` (= `npx playwright test --project=e2e-tests`)
- Run all three API projects: `npm run api`; run one with `--project=api-tests`, `--project=api-negative` or `--project=api-security`
- Run only the visual project: `npm run visual-regression` (add `-- --update-snapshots` to replace the baselines, then review the new images)
- Check the code with ESLint: `npm run lint` (`npm run lint -- --fix` corrects what it can)
- Run a single test file: `npx playwright test tests/e2e.spec.js`
- Run a single test by name: `npx playwright test -g "<test name>"`
- Playwright UI mode: `npx playwright test --ui`
- View the last HTML report: `npx playwright show-report`

ESLint is configured in `eslint.config.mjs`: its recommended rules, `eslint-plugin-playwright` for `tests/` and `page-object/`, and a rule that rejects importing `expect` in a page object or an API client. CI runs it with `--max-warnings 0`, so warnings fail there too.

Requires a `.env` file (gitignored; loaded by `playwright.config.js` via `dotenv`) with `UI_BASE_URL`, `API_BASE_URL`, `CARD_NUMBER`, and `CARD_DATE`. The first two feed each project's `baseURL`; the card values are read in `data/testData.js`.

## Rules

- **All assertions belong in the test (spec) files, never in page objects.** Page objects in `page-object/` may only define locators and action methods (click, fill, navigate, read/return values). Do not use `expect(...)` or any other assertion there, and do not add `check*`/`verify*` style methods that assert. If a page object needs to wait for something, use a non-asserting wait (`waitFor`, `waitForURL`) and keep the actual verification in the spec.
- **Never read `.env`** when it contains real keys/secrets, and **never commit it** (it stays gitignored).
- **Never log sensitive data** (credentials, card numbers, tokens, personal data) via `console.log`, test output, or reports.
- **Always maintain a `.env.example`** with dummy placeholder values for every variable the project needs; add to it whenever a new variable is introduced.
- **Always provide environment variables via `export`** (shell or CI environment) rather than hardcoding values in code.
- **Always use hooks to secure files**: protect sensitive files such as `.env` with Claude Code hooks (e.g. a `PreToolUse` hook that blocks reading or editing them).

## Architecture

**Projects and base URLs**: `playwright.config.js` defines six projects, each pinned to a single file via `testMatch` (a bare string is auto-prefixed with `**/` and matched against the absolute path) so a spec never runs under the other project's `baseURL`:
- `setup-ui` → `tests/auth.setup.js`, `baseURL = process.env.UI_BASE_URL`
- `e2e-tests` → `tests/e2e.spec.js`, `baseURL = process.env.UI_BASE_URL`, depends on `setup-ui`
- `visual-regression` → `tests/visualRegression.spec.js`, `baseURL = process.env.UI_BASE_URL`, depends on `setup-ui`
- `api-tests` → `tests/api.spec.js`, `baseURL = process.env.API_BASE_URL`
- `api-negative` → `tests/apiNegative.spec.js`, `baseURL = process.env.API_BASE_URL`
- `api-security` → `tests/apiSecurity.spec.js`, `baseURL = process.env.API_BASE_URL`

`npm run api` names the three API projects, so add a new API project there too, or CI will not run it.

Because specs and page objects use relative URLs (`page.goto('/login')`, `waitForURL('/checkout')`, `toHaveURL('/account')`, `request.get('/posts/1')`), a project with an unset `baseURL` fails immediately (`Invalid URL`). Any new spec file needs its own `testMatch`-scoped project, otherwise it will not run (or will run under the wrong `baseURL`).

**Login session**: `tests/auth.setup.js` registers `newUser1`, logs in and saves the session to `playwright/.auth/storageState.json` (gitignored), so the two dependent projects start logged in. `global-teardown.js` deletes that file after every run. Don't start two Playwright runs at the same time: the first to finish removes the session the other one needs.

**Target apps**: the UI projects target a deployed demo shop (`https://aqa-app.vercel.app`) that exposes a no-signup "demo account" login (admin / admin123), useful for inspecting the UI without registering a user. The shop keeps users, cart and orders only in the browser's `localStorage`, not on a server. The API projects target the public JSONPlaceholder API, which has no login and confirms writes without saving them. Never run load tests against it.

**Page Object Model**: every file in `page-object/*.page.js` exports one class taking a Playwright `page`. Page objects are thin: locators as instance properties plus small action methods (e.g. `RegisterPage.fillRegistrrationFrom`, `CatalogPage.addToCart`/`gotoBasket`, `MyAccountPage.logout`). Locators are mostly `page.locator('[id="..."]')` attribute selectors matching dedicated ids the app bakes into its markup (e.g. `account-edit-button`, `cart-item-price-6`); `CheckoutPage` uses `getByPlaceholder`/`getByRole`/`getByText` where the elements have no ids. Locators that depend on a product are methods taking a product id (`CatalogPage.productName(id)`, `BascketPage.itemPrice(id)`). Every page object extends `AbstractPage`, whose `openPage(url)` navigates and then calls `waitUntilReady()`; a page overrides that method to wait for its own content. Match the surrounding style for new locators.

**`tests/e2e.spec.js`**: one linear scenario that starts logged in: add tablet (product 5) and coffee machine (product 6) → open basket and compare names, prices and total → checkout, compare the total, pay with card data → payment-success and URL assertions → My Account (order total, ordered items visible, Edit/Logout enabled) → logout, then `/account` must redirect to `/login`. The 60-second test timeout and the Desktop Chrome profile come from `playwright.config.js`.

**Data flow between pages**: products are identified by `productIds` (`tablet`, `coffeeMachine`) from `data/testData.js`. `CatalogPage.getProductInfo(id)` returns `{ name, price }` as the catalog shows them, and the spec compares those values with the basket, checkout and My Account pages.

**Cross-page state**: `BascketPage.goToCheckoutPage()` navigates away from the cart, so basket locators match nothing after it. Check basket values *before* calling it.

**Checkout loads late**: the checkout page shows `Total Payment: $0.00` for its first second, until it has loaded the cart. Paying within that second succeeds but saves an empty order, so always wait for the expected `checkoutPage.totalPayment` before calling `fillPaymentData()`.

**API client**: `api-client/Resource.client.js` exports `ResourceClient(request, 'posts')`, one class for all six resources. It returns raw responses and never asserts. `GET` responses come from a Cloudflare cache, so use `getUncached(id)` to check whether a write was saved. To send broken JSON pass a `Buffer`: Playwright turns an invalid JSON string into a valid one.

**API specs**: `api.spec.js` checks the behaviour that works. `apiNegative.spec.js` (`@negative`) and `apiSecurity.spec.js` (`@security`) mostly hold known faults of the API: each test asserts the correct behaviour and is declared with `test.fail()`, so the list reporter shows `x` while the run still passes. When the API is fixed the run fails with "Expected to fail, but passed"; change that test to `test()`. `test.fail()` also accepts a failure for any other reason, so after changing such a test, read its error and confirm it is the intended one.

**`data/apiSchemas.js`**: strict Zod schemas for the six resources; an extra or missing field fails the test. Check them with `expect(schema.safeParse(body).error).toBeUndefined()`.

**`data/testData.js`**: ES-module fixtures — `newUser1` (generated with `@faker-js/faker` at import time), `cardData` (`CARD_NUMBER`/`CARD_DATE` from `.env`, CVV from faker), `productIds`, and `buildPost(overrides)`, which returns a valid random post. (`package.json` declares `"type": "commonjs"` but the code uses ESM `import`/`export`; Playwright's own loader handles this.)

**Price formatting gotcha**: individual item/catalog prices render as whole dollars with no decimal (e.g. `"$420"`), but aggregate totals (`cart-total`, the My Account order total) render with a trailing `.00`. Parse only per-item prices, with `.replace(/\D/g, '')`. Don't parse totals: build the expected text from the item prices and compare it with a retrying `toHaveText()` (`"Total: $990.00"` in the basket, `"Total Payment: $990.00"` at checkout, `"Total Amount: $990.00"` in My Account). The digit-only regex on a total silently inflates it 100x (`"$990.00"` → `99000`) instead of erroring.

**CI**: `.github/workflows/playwright.yml` runs three jobs on push/PR to `main`/`master` (ubuntu-latest): `npm run lint`, `npm run ui-e2e` and `npm run api`. The two test jobs upload their HTML reports. `UI_BASE_URL`/`API_BASE_URL`/`CARD_*` come from GitHub Secrets; `CARD_NUMBER` must be a published test card because typed values end up in the report. Browsers run headless when `CI` is set and headed locally. The visual-regression project is not run in CI: its baselines were taken in a visible browser window on Windows, so it also fails locally with `CI=true`.

**Naming note**: the basket page object is `page-object/Bascket.page.js` / `BascketPage` (misspelled, not "Basket"), as are `fillRegistrrationFrom` and the `totalAmountFiled` locator — keep these exact spellings when referencing them.
