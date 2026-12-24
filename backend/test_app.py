import base64
import os
import tempfile
import time
from io import BytesIO
from pathlib import Path

from cryptography.fernet import Fernet

os.environ["DATA_KEY"] = Fernet.generate_key().decode()
tmp = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = os.getenv(
    "TEST_DATABASE_URL", "sqlite:///" + str(Path(tmp.name) / "test.db")
)
from alembic.command import upgrade
from alembic.config import Config
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import select

from db import engine, order_references
from main import app

upgrade(Config("alembic.ini"), "head")


def teardown_module() -> None:
    engine.dispose()
    tmp.cleanup()


def client() -> TestClient:
    return TestClient(app, headers={"x-silai": "1"})


def test_roles() -> None:
    c = client()
    assert c.get("/api/v1/me").status_code == 401
    for role in ["admin", "customer", "tailor"]:
        body = dict(email=role + "@example.com", password="testing-12345", role=role)
        r = c.post("/api/v1/register", json=body)
        if role == "admin":
            assert r.status_code == 422
            continue
        assert r.status_code == 200 and "password" not in r.json()
        assert c.post("/api/v1/register", json=body).status_code == 409
        assert c.get("/api/v1/dashboard").status_code == (
            200 if role == "tailor" else 403
        )
        c.post("/api/v1/logout")
        assert c.get("/api/v1/me").status_code == 401
        assert c.post("/api/v1/login", json=body).status_code == 200


def account(name: str, role: str = "customer") -> TestClient:
    c = client()
    assert c.post(
        "/api/v1/register",
        json=dict(email=name + "@example.com", password="long-test-pass", role=role),
    ).is_success
    return c


def test_public_shop_location() -> None:
    owner = account("map-owner", "tailor")
    other = account("map-other", "tailor")
    visitor = client()
    location = dict(
        latitude=18.52,
        longitude=73.85,
        address="15 Market Road",
        hours="Mon–Sat 10–18",
        phone="+91 98765 43210",
    )
    listing = dict(name="Map Studio", city="Pune", service="Kurti", paise=85000)
    assert (
        owner.post("/api/v1/shops", json={**listing, "latitude": 18.52}).status_code
        == 422
    )
    created = owner.post("/api/v1/shops", json={**listing, **location})
    assert created.is_success
    shop_url = "/api/v1/shops/" + created.json()
    public = visitor.get(shop_url).json()
    assert {key: public[key] for key in location} == location
    edit_url = shop_url + "/location"
    assert visitor.patch(edit_url, json={}).status_code == 401
    assert other.patch(edit_url, json={}).status_code == 404
    assert (
        owner.patch(edit_url, json={"latitude": 91, "longitude": 73.85}).status_code
        == 422
    )
    assert owner.patch(
        edit_url, json={**location, "latitude": None, "longitude": None}
    ).is_success
    assert visitor.get(shop_url).json()["latitude"] is None


def test_private() -> None:
    a, b = account("alice"), account("bob")
    for kind, data in [
        ("designs", dict(garment="Kurti", notes="Pink")),
        ("measurements", dict(name="mine", mm={"hip": 930})),
    ]:
        assert isinstance(data, dict)
        url = "/api/v1/" + kind
        key = a.post(url, json=data).json()
        assert a.get(url).json() == [dict(id=key, **data)]
        assert b.get(url).json() == []
        assert b.delete(url + "/" + key).status_code == 404
        assert a.delete(url + "/" + key).is_success
    assert (
        a.post("/api/v1/measurements", json=dict(name="x", mm={"hip": -1})).status_code
        == 422
    )


def test_full_order() -> None:
    a, b, x = (
        account("buyer"),
        account("vendor", "tailor"),
        account("outsider", "tailor"),
    )
    url = "/api/v1/"
    shop = b.post(
        url + "shops",
        json=dict(name="Sample", city="Pune", service="Kurti", paise=90000),
    ).json()
    assert a.get(url + "shops/" + shop).json()["city"] == "Pune"
    preview = dict(color="#34726a", neckline="v", sleeve="long", pattern="dots")
    saved = a.post(
        url + "designs", json=dict(garment="Kurti", notes="Cotton", preview=preview)
    )
    assert saved.is_success
    design = saved.json()
    assert a.get(url + "designs").json()[0]["preview"] == preview
    profile = a.post(
        url + "measurements", json=dict(name="Sample", mm=dict(chest=900))
    ).json()
    booking = dict(
        shop=shop,
        slot=(int(time.time()) // 86400 + 2) * 86400 + 19800,
        design=design,
        profile=profile,
    )
    slots = url + "shops/" + shop + "/availability?day="
    day = time.strftime("%Y-%m-%d", time.gmtime(int(booking["slot"])))
    assert client().get(slots + day).status_code == 401
    assert b.get(slots + day).status_code == 403
    assert a.get(slots + "2000-01-01").json() == []
    assert a.get(slots + day).json() == list(range(10, 18))
    key = a.post(url + "orders", json=booking).json()
    assert a.get(slots + day).json() == [10, 12, 13, 14, 15, 16, 17]
    assert b.get(url + "orders").json()[0]["design"]["preview"] == preview
    assert a.post(url + "orders", json=booking).status_code == 409
    assert x.get(url + "orders").json() == []
    path = url + "orders/" + key
    review = dict(rating=5, review="Neat stitching")
    assert a.post(path + "/review", json=review).status_code == 409
    assert b.get(url + "orders").json()[0]["profile"]["mm"]["chest"] == 900
    assert a.delete(path + "/share").is_success
    assert b.get(url + "orders").json()[0]["profile"] is None
    path += "/status"
    assert x.patch(path, json=dict(state="QUOTED", paise=1)).status_code == 404
    assert b.patch(path, json=dict(state="CUTTING")).status_code == 409
    assert a.patch(path, json=dict(state="QUOTED", paise=1)).status_code == 403
    for step in "QUOTED CONFIRMED FABRIC_RECEIVED CUTTING STITCHING QUALITY_CHECK READY_FOR_DELIVERY DELIVERED COMPLETED".split():
        actor = a if step in ("CONFIRMED", "COMPLETED") else b
        assert actor.patch(path, json=dict(state=step, paise=95000)).is_success
    assert len(a.get(url + "orders").json()[0]["history"]) == 10
    review_url = url + "orders/" + key + "/review"
    assert b.post(review_url, json=review).status_code == 403
    assert account("another-buyer").post(review_url, json=review).status_code == 409
    assert a.post(review_url, json={**review, "rating": 6}).status_code == 422
    assert a.post(review_url, json=review).is_success
    assert a.post(review_url, json=review).status_code == 409
    listings = client().get(url + "shops").json()
    assert next(s for s in listings if s["id"] == shop)["reviews"] == [review]
    item = dict(shop=shop, kind="inventory", label="Cotton", amount=-100)
    assert b.post(url + "entries", json=item).status_code == 409
    item["amount"] = 100
    assert b.post(url + "entries", json=item).is_success
    assert x.post(url + "entries", json=item).status_code == 403
    assert len(b.get(url + "entries").json()) == 1


def test_worker_offline_and_cuts() -> None:
    os.environ.pop("FABRIC_WORKER", None)
    a = account("cutter", "tailor")
    b = account("customer2")
    url = "/api/v1/optimizer/layouts"
    data = dict(width=100, length=200, pieces=[dict(width=80, height=50)])
    assert b.post(url, json=data).status_code == 403
    assert a.post(url, json=data).json()["remaining"] == 150
    assert len(a.get(url).json()) == 1
    assert b.post("/api/v1/ai/fabric-classify", content=b"x").status_code == 503


def test_preview_validation() -> None:
    a = account("preview-artist")
    response = a.post(
        "/api/v1/designs",
        json=dict(
            garment="Shirt",
            notes="Navy",
            preview=dict(
                color="blue", neckline="round", sleeve="short", pattern="solid"
            ),
        ),
    )
    assert response.status_code == 422


def test_design_fallback() -> None:
    from unittest.mock import patch

    import httpx

    a = account("artist")
    uri = "/api/v1/ai/design"
    data = dict(garment="Shirt", notes="Navy")
    assert a.post(uri, json=data).status_code == 422
    with patch.dict(os.environ, GEMINI_API_KEY=""):
        assert a.post(uri, json={**data, "consent": True}).status_code == 503
    with (
        patch.dict(os.environ, GEMINI_API_KEY="fixture"),
        patch("designer.generate", side_effect=httpx.ConnectError("offline")),
    ):
        for _ in range(5):
            assert a.post(uri, json={**data, "consent": True}).status_code == 503
        assert a.post(uri, json={**data, "consent": True}).status_code == 429
    assert a.post("/api/v1/designs", json=data).is_success


def test_private_reference_is_per_order() -> None:
    owner = account("photo-customer")
    tailor = account("photo-tailor", "tailor")
    other = account("photo-other", "tailor")
    base = "/api/v1/"
    shop = tailor.post(
        base + "shops",
        json=dict(name="Demo", city="Pune", service="Kurti", paise=95000),
    ).json()
    design = owner.post(
        base + "designs", json=dict(garment="Kurti", notes="Maroon")
    ).json()
    buf = BytesIO()
    exif = Image.Exif()
    exif[270] = "Private description"
    Image.new("RGB", (1560, 700), "purple").save(buf, "JPEG", exif=exif)
    encoded = base64.b64encode(buf.getvalue()).decode()
    order = dict(
        shop=shop, design=design, slot=(int(time.time()) // 86400 + 3) * 86400 + 19800
    )
    url = base + "orders"
    for invalid in [dict(jpeg="aaaa"), dict(jpeg=encoded, marks=[dict(x=2, y=0)])]:
        assert owner.post(url, json={**order, "reference": invalid}).status_code == 422
    ref = dict(jpeg=encoded, marks=[dict(x=0.6, y=0.5)], note="Match this cuff")
    response = owner.post(url, json={**order, "reference": ref})
    assert response.is_success
    key = response.json()
    path = url + "/" + key + "/reference"
    assert client().get(path).status_code == 401
    assert other.get(path).status_code == 404
    assert account("photo-stranger").get(path).status_code == 404
    for party in [owner, tailor]:
        received = party.get(path)
        assert "no-store" in received.headers["cache-control"]
        result = received.json()
        assert result["note"] == ref["note"] and result["marks"] == ref["marks"]
        with Image.open(BytesIO(base64.b64decode(result["jpeg"]))) as image:
            assert image.width == 1280 and not image.getexif()
        listing = party.get(url)
        assert listing.json()[0]["has_reference"]
        assert "jpeg" not in listing.text and "Match this cuff" not in listing.text
    with engine.connect() as c:
        stored = c.scalar(
            select(order_references.c.payload).where(order_references.c.booking == key)
        )
        assert stored and "Match this cuff" not in stored
    repeat = owner.post(url, json={**order, "slot": int(order["slot"]) + 3600}).json()
    assert owner.get(url + "/" + repeat + "/reference").status_code == 404
    assert "jpeg" not in owner.get(base + "designs").text
