# UI, API and visual tests with Playwright

[![Playwright Tests](https://github.com/ChobotenkoVitalii/AQATEST/actions/workflows/playwright.yml/badge.svg)](https://github.com/ChobotenkoVitalii/AQATEST/actions/workflows/playwright.yml)

This is a Playwright (JavaScript) test automation project, built AI-first with [Claude](https://claude.com/claude-code) as a coding assistant. It applies test automation and coding best practices.

The tests cover a [demo shop](https://aqa-app.vercel.app) in the browser. The shop has no backend, so the API tests use a separate public service, [JSONPlaceholder](https://jsonplaceholder.typicode.com).

**Built with:** Playwright, JavaScript, GitHub Actions, ESLint, Faker, Zod

## What is tested

| Type | What it checks |
|---|---|
| **E2E** | A logged-in customer adds two products to the basket, pays, finds the order in their account and logs out. Names and prices are compared with the catalog, and the total is checked in the basket, at checkout and in the account. |
| **API** | All six resources against a strict schema, the links between them, filters, paging, and creating, replacing, changing and deleting posts. |
| **API: invalid requests** | Broken JSON, wrong data types and missing posts. |
| **API: security** | Error details, access from other websites, HTTPS, unknown fields and response headers. |
| **Visual** | Screenshots of the login and catalog pages, compared with approved images. |

## Design decisions

- **Page Object Model.** When the shop changes a selector, it is fixed in one place.
- **Assertions only in the tests.** Page objects describe the page, and the tests decide what is correct. ESLint rejects a page object that imports `expect`.
- **Log in once.** A setup step registers a new user with random data and saves the session. The UI tests start logged in instead of repeating those steps.
- **No fixed waits.** Tests wait for the content they need, which makes them faster and more stable than pausing for a set time.
- **Settings outside the code.** Addresses and card data come from environment variables, and from GitHub Secrets in CI.
- **Separate CI jobs.** The linter, E2E and API tests run in parallel, so it is clear at once which part failed.

- **Known API faults are expected failures.** JSONPlaceholder accepts many requests it should reject. These tests describe the correct behaviour and are marked with `test.fail()`, so they show an `x` in the list but don't break the run. If the API is fixed, the run fails and points to the test to update.

## A bug these tests helped find

The checkout page shows a total of $0.00 for its first second, until it has loaded the basket. Paying within that second succeeds and saves an order for $0.00.

It appeared when the test began filling in the card number instantly instead of typing it slowly. The test now checks the total before it pays.

## Run it yourself

You need a current LTS version of [Node.js](https://nodejs.org).

1. Install the packages and the browser:

   ```bash
   npm ci
   npx playwright install chromium
   ```

2. Copy `.env.example` to `.env` and set the two addresses. Keep the test card number, and never use a real one, because typed values appear in the reports.

   ```bash
   UI_BASE_URL=https://aqa-app.vercel.app
   API_BASE_URL=https://jsonplaceholder.typicode.com
   ```

3. Run the tests:

   | Command | What it runs |
   |---|---|
   | `npm run ui-e2e` | E2E test |
   | `npm run api` | All API tests |
   | `npx playwright test --project=api-security` | One API group: `api-tests`, `api-negative` or `api-security` |
   | `npm run visual-regression` | Visual tests (Windows only) |
   | `npm run lint` | Code check with ESLint |
   | `npx playwright show-report` | Opens the report of the last run |

The browser window is visible when you run the tests locally and hidden in CI.

The approved screenshots were taken on Windows with a visible browser window. Other systems draw text slightly differently, so the visual tests fail there and don't run in CI.

## Project structure

```text
tests/                Test files and the login setup
page-object/          One class per page: its elements and actions
api-client/           Requests to the API
data/                 Test data, API schemas and approved screenshots
.github/workflows/    CI configuration
playwright.config.js  Test projects, timeouts and reports
eslint.config.mjs     Code rules
```
