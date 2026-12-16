# Implemented schema

```mermaid
erDiagram
    users ||--o{ sessions : authenticates
    users ||--o{ designs : owns
    users ||--o{ measurements : owns
    users ||--o{ shops : runs
    users ||--o{ orders : requests
    shops ||--o{ orders : receives
    orders ||--|{ history : records
    users ||--o{ history : acts
    shops ||--o{ entries : journals
    users ||--o{ layouts : calculates
```

All primary keys are UUID strings. See [metadata](../backend/db.py) and [Alembic revisions](../backend/migrations/versions/). Timestamps are Unix seconds. Prices are integer paise, inventory in millimetres. Slot uniqueness applies per shop. A published shop currently lists one service.

Encrypted design and measurement snapshots are copied at booking. Deleting the source profile leaves any authorized order copies accessible until revoked or completed. Revoke in Orders to clear a shared copy. This implementation clears the snapshot on revocation instead of retaining an inaccessible historical copy. It does not remove information a tailor already saw.

Status changes and inventory checks use PostgreSQL row locks. The application only appends ledger and history entries. Database administrators still have write privileges. Development data lives in the Docker volume. Do not use the demo seed on real customer databases.

