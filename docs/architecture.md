# Runtime

Next.js App Router → same-origin /api/v1 rewrite → FastAPI → SQLAlchemy Core → PostgreSQL 17.
Alembic upgrades the schema before the API starts. Tests use an isolated temporary SQLite database.

The browser keeps language preference locally. Passwords use Argon2id. A random HttpOnly SameSite cookie identifies a 24-hour session by its SHA-256 digest. Logout revokes it. Private routes load the current account and enforce roles server-side. Custom request headers require same-origin browser access with CORS disabled. Set HTTPS=1 on the API behind TLS.

Only customer and tailor registration are available. Managed JWT integration remains pending.

Each saved profile or design belongs to one customer. Fernet encrypts the JSON payload with DATA_KEY. Profile dimensions use millimetres. Storefronts are public and sorted by service price.
Booking inserts encrypted snapshots and an initial history row in one transaction. Shop and slot are unique. Status updates lock the order, enforce roles and append history. Revocation and completion clear the shared measurement copy. Ledger and inventory use signed entries scoped by shop. Stock updates lock the shop before computing availability.
The cutting router accepts at most 80 rectangles after expansion and stores validated comparisons per tailor. No remote inference is involved.
The optional compose.fabric.yml adds an internal worker. FastAPI requires a signed-in session and streams at most 3 MB into memory. The worker verifies the checkpoint hash and returns a confidence score. Manual specifications remain available.
The optional Gemini adapter receives only the confirmed brief and garment. It saves generated images inside encrypted design snapshots. Requests are limited to five per user per hour per API process. Restarting clears this development limit. Browser speech fills editable fields via simple language rules. The app does not store audio.
