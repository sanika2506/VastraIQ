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

## Find tailor shops on the map

Open **Find a tailor → Map view** to browse shop pins. Search by shop, address, city or garment and set a budget. Select a pin to view its listing, or pan and zoom and choose **Search this area**. **Near me** requests browser location permission and sorts results by straight-line distance. VastraIQ does not save your location. Recentring the map requests tiles for that area from OpenStreetMap. Search, filters and the map work without location permission.

Choose driving, walking, public transit or cycling in **Directions mode**, then open **Directions** for turn-by-turn routing in Google Maps. Cards can show the shop's public address, telephone and hours. The map uses Leaflet and OpenStreetMap tiles and requires an internet connection. It needs no API key. [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)

Tailors can add an address, phone, hours and an exact pin under **Business → New storefront**. Click **Set pin on map**, then click the storefront or use the map centre. You can also enter latitude and longitude directly. To add, edit or remove a pin for an existing shop, open **Edit shop location and contact** and save. These details are public. Use the customer-facing shop location. Listings without coordinates stay searchable in the directory and do not get a marker.

Existing databases receive the optional shop fields through Alembic when the API starts. Demo seed data includes example pins for new demo shops on an isolated database.

Sign in as a customer to save designs and private measurements.

## Two-account walkthrough

1. Register as a tailor. Under Business publish a shop, city, service and starting price. Add a storefront pin to make the shop visible on the map.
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
