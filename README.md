# VastraIQ

A tailoring marketplace for browsing local shops, customizing garments, and managing quotes and orders in English, Hindi, and Marathi. [Open VastraIQ on Render](https://vastraiq-ls77.onrender.com/).

See the [project scope](plan.md), [progress](progress.md), and [architecture](docs/architecture.md).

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

## Design studio and reference photos

Open **Designs** to customize colours, patterns, sleeves, and necklines across ten garment types. In **3D**, drag to rotate, use the arrow buttons or keyboard arrow keys, or start auto-rotation. Use the zoom button to inspect details. Switch to **2D** for the front illustration, which also loads automatically when WebGL is unavailable. Confirm fit and sizing with the tailor.

The first-visit animation and scroll effects respect reduced motion. Use the pause button in the header to stop the background motion, or choose **Replay Intro** to watch the full film.

Use Camera on localhost or HTTPS, or select a JPEG, PNG or WebP from Gallery. Tap a detail to mark it, or focus the image and press Enter then use the arrow keys. A draft can have up to six circles and a 400-character note. Saving a garment leaves the reference in memory. Refreshing or signing out discards the draft.

In Orders, choose a design and shop. Check the sharing box for that shop to include the photo with this quote request. Editing the photo, changing recipients or changing designs clears consent. Photos are resized, stripped of metadata, encrypted with the existing data key and fetched only on request by the customer or the shop owner. A repeat order needs its own reference. Run the database migrations and install the updated backend requirements before testing.

## Vastra Assistant and quote requests

Open the chat button at the bottom right. Change the site language for English, Hindi or Marathi. The assistant recognizes common phrases locally, with no model download or API key. It uses the marketplace API for current listings and signed-in data. There is no chat transcript service. The existing optional Gemini image generator is separate.

- Try **Pune kurti under ₹1,500** or **पुणे कुर्ती ₹१,५००**. Refine the results with a new amount, city or garment, or remove a filter. Starting prices are estimates. Use **View directory** to compare up to three shops and see completed-order reviews.
- Choose **Request quote** from a listing. Edit the design, sign in and save it, or select a saved design. The draft stays in memory while signing in as a customer on the same page. A reload clears unsaved work. Check the selected shop and garment before confirming. Keep measurements in the private profile form, outside chat.
- The time picker checks unreserved hourly slots from 10 am through 5 pm IST. Check the shop’s published hours separately. Each quote request reserves a slot. If someone else takes the time first, choose a new time without re-entering your design.
- As a tailor, try **Today’s priorities**, **Pending quotes** or **Fabric stock**. Open an order to enter a quote or advance production. Customers can ask for **My orders**. The stitched line shows progress, with the next step below it.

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
* The browser renders garment previews locally. Save a design with your notes, then select it in Orders to share a 2D sketch with the tailor.
* Speak now uses browser speech recognition when available. Check the language selector before starting. Speech can be processed by the browser provider. Edit or type a description in Designs. Example inputs include "navy shirt 1200", "मुझे एक ब्लाउज चाहिए" and "लाल कुर्ती पंधराशे रुपये". Orders recognizes a listed shop name, tomorrow and hours 10–17 IST. Review every field before sending. No automatic booking or payment.
