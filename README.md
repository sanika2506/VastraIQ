# VastraIQ · SilaiAI

A multilingual tailoring marketplace in development. See [scope](plan.md), [progress](progress.md) and [architecture](docs/architecture.md).

## Local setup

Use Docker Desktop with Linux containers and Node 24. From this directory run

```sh
node setup.mjs
docker compose up --build -d
```

The first command creates a private .env once. Keep its encryption key with backups. Open http://localhost:3000 and http://localhost:8000/docs. Use X-Silai set to 1 for API requests. Register separate accounts for each role. Stop with `docker compose down`. The database volume persists.

For an isolated demo only, set DEMO_PASSWORD in your shell and run `docker compose run --rm -e APP_ENV=demo -e DEMO_PASSWORD api python seed.py`. Accounts are customer@example.com and tailor@example.com.

## Checks

Run `docker compose run --rm api pytest -q` and `docker compose run --rm api mypy --strict main.py db.py`. For local frontend development stop the web container, enter frontend, run npm ci, npm run lint, npm run build and npm test. Browser tests use Edge on Windows or Playwright Chromium on Linux (install with npx playwright install chromium).

Local development only. Before public use configure HTTPS and secure cookies, managed authentication, abuse controls, backups and privacy review.

Use Find a tailor to filter by city, garment and budget. Sign in as a customer to save designs and private measurements.

## Two-account walkthrough

1. Register as a tailor. Under Business publish a shop, city, service and starting price.
2. In another browser profile register as a customer. Save a design and optional measurements. Under Orders select the shop, a design, optional profile and a future hourly appointment (10–17 IST).
3. Refresh Business as the tailor, enter a quote, then refresh Orders as the customer to confirm payment at the shop. Advance production from Business. Confirm completion from Orders.
4. Record signed amounts in the shop ledger or stock movements in millimetres. Correct errors with opposite entries.

The live browser test creates a synthetic customer in the configured database. Enable LIVE_TEST=1 only in development or CI.
Tailors can compare and save rectangular layouts under Cutting. See [benchmark and limitations](docs/algorithms.md).
See the [optional denim and wool pilot](docs/model-training.md) for training, evaluation and activation. No training data or checkpoints are published.
Preview the homepage in [English](docs/screens/en.png), [Hindi](docs/screens/hi.png) and [Marathi](docs/screens/mr.png).

## Optional services

* [API endpoints](docs/api.md) and [current database diagram](docs/database.md).
* To enable optional garment concepts set GEMINI_API_KEY in the private .env and optionally GEMINI_IMAGE_MODEL, then recreate the API service. The default model is gemini-nano-banana-3. See [Gemini image generation](https://ai.google.dev/gemini-api/docs/image-generation) and [provider pricing](https://ai.google.dev/gemini-api/docs/pricing). Generation can incur charges. The explicit send action submits garment and free text to Google. Do not enter personal information. No key is required to save a manual design.
* Speak now uses browser speech recognition when available. Check the language selector before starting. Speech can be processed by the browser provider. Edit or type a description in Designs. Example inputs include "navy shirt 1200", "मुझे एक ब्लाउज चाहिए" and "लाल कुर्ती पंधराशे रुपये". Orders recognizes a listed shop name, tomorrow and hours 10–17 IST. Review every field before sending. No automatic booking or payment.
