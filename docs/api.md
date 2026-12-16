# Local API

Use [OpenAPI](http://localhost:8000/docs) for body schemas. Supply the X-Silai header with value 1 and retain the session cookie. Session lifetime is one day. Routes below are relative to /api/v1.

| Method | Resource | Who |
|---|---|---|
| POST | /register, /login, /logout | Anyone |
| GET | /me | Signed in |
| GET | /shops, /shops/{shop UUID} | Anyone |
| POST | /shops | Tailor |
| GET, POST | /designs, /measurements | Customer |
| DELETE | /designs/{id}, /measurements/{id} | Owner |
| GET | /orders | Customer or seller for that order |
| POST | /orders | Customer |
| PATCH | /orders/{id}/status | Next authorized actor |
| DELETE | /orders/{id}/share | Ordering customer |
| GET, POST | /entries, /optimizer/layouts | Tailor |
| POST | /ai/fabric-classify | Signed in, optional worker |
| POST | /ai/design | Customer, optional Gemini |

Create an order with shop and design UUIDs, optional profile UUID, and a future slot timestamp. Pass state and, when quoting, paise to change status. HTTP 409 indicates a conflict such as an already claimed slot. A 503 from either optional service leaves manual entry available.

