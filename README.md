# Daily Kanakku: Playwright tests

End-to-end tests for Daily Kanakku, a Tamil and English expense tracker, written with Playwright and TypeScript.

## What is tested

| Test | Type |
|---|---|
| A new expense appears in History | Positive |
| A deleted expense is removed from History | Positive |
| An expense without an amount is not saved | Negative |

Each test runs in Chromium, Firefox and WebKit.

## Run the tests

You need Node.js 20 or later and Python 3, which serves the app locally.

```bash
npm install
npx playwright install
npm test
npm run report
```

## Project structure

- `tests/`: the tests
- `app/`: a copy of the app being tested
- `playwright.config.ts`: browsers, app address and report settings

## Built with

The app and the first tests were created with the help of Claude AI.
