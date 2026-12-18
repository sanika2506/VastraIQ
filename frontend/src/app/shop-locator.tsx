"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { T } from "./client";
import type { Shop } from "./studio";
import type { MapArea } from "./shop-map-canvas";
import {
  directions,
  distanceKm,
  shopPoint,
  type Point,
  type ShopLocation,
} from "./shop-map-data";

const MapCanvas = dynamic(() => import("./shop-map-canvas"), { ssr: false });

const tileMessage = (t: T) =>
  t(
    "The basemap could not load. Shop cards and directions are still available.",
    "नक्शा लोड नहीं हुआ। दुकान की जानकारी और दिशाएँ उपलब्ध हैं।",
    "नकाशा लोड झाला नाही. दुकानाची माहिती आणि दिशानिर्देश उपलब्ध आहेत.",
  );

function inArea(point: Point, area: MapArea) {
  const center = (area.east + area.west) / 2;
  const longitude = point.lng + 360 * Math.round((center - point.lng) / 360);
  return (
    point.lat >= area.south &&
    point.lat <= area.north &&
    longitude >= area.west &&
    longitude <= area.east
  );
}

export default function ShopLocator({
  shops,
  t,
  loading,
}: {
  shops: Shop[];
  t: T;
  loading: boolean;
}) {
  const [mapVisible, setMapVisible] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [area, setArea] = useState<MapArea | null>(null);
  const [viewer, setViewer] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [mode, setMode] = useState("driving");
  const mapPanel = useRef<HTMLDivElement>(null);
  const [scrollToMap, setScrollToMap] = useState(false);
  useEffect(() => {
    if (!scrollToMap || !mapVisible) return;
    mapPanel.current?.scrollIntoView({ block: "nearest" });
  }, [mapVisible, scrollToMap]);
  const pins = shops.flatMap((shop) => {
    const point = shopPoint(shop);
    return point ? [{ ...point, id: shop.id, label: shop.name }] : [];
  });
  const matches = shops
    .filter((shop) => {
      const point = shopPoint(shop);
      return !mapVisible || !area || (point && inArea(point, area));
    })
    .map((shop) => {
      const point = shopPoint(shop);
      return {
        shop,
        point,
        km: point && viewer ? distanceKm(viewer, point) : null,
      };
    });
  if (viewer) matches.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
  const active = matches.find(({ shop }) => shop.id === activeId);
  const mapLabel = t(
    "Tailor shop map",
    "दर्जी की दुकानों का नक्शा",
    "शिंपी दुकानांचा नकाशा",
  );
  const viewMap = t("Show on map", "नक्शे पर दिखाएँ", "नकाशावर दाखवा");
  const noPin = t(
    "Map pin unavailable",
    "नक्शे पर स्थान उपलब्ध नहीं है",
    "नकाशावर स्थान उपलब्ध नाही",
  );

  function locate() {
    setLocationError(false);
    if (!navigator.geolocation) {
      setLocationError(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setViewer({ lat: coords.latitude, lng: coords.longitude });
        setArea(null);
        setActiveId("");
        setMapVisible(true);
        setLocating(false);
      },
      () => {
        setLocationError(true);
        setLocating(false);
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  function selectShop(id: string) {
    setActiveId(id);
    setMapVisible(true);
  }

  return (
    <div className="shop-locator">
      <div className="shop-locator-actions">
        <button
          type="button"
          className="light"
          aria-pressed={mapVisible}
          onClick={() => {
            setArea(null);
            setMapVisible(!mapVisible);
          }}
        >
          {mapVisible
            ? t("List only", "केवल सूची", "फक्त यादी")
            : t("Map view", "नक्शा", "नकाशा")}
        </button>
        <button
          type="button"
          className="light"
          disabled={locating}
          onClick={locate}
        >
          {locating
            ? t("Locating…", "स्थान खोज रहे हैं…", "स्थान शोधत आहे…")
            : t("Near me", "मेरे पास", "माझ्या जवळ")}
        </button>
        {viewer && (
          <button
            type="button"
            className="light"
            onClick={() => setViewer(null)}
          >
            {t("Clear my location", "मेरा स्थान हटाएँ", "माझे स्थान काढा")}
          </button>
        )}
      </div>
      {locationError && (
        <p role="status">
          {t(
            "Your location is unavailable. Search by shop, address or city.",
            "आपका स्थान उपलब्ध नहीं है। दुकान, पता या शहर खोजें।",
            "तुमचे स्थान उपलब्ध नाही. दुकान, पत्ता किंवा शहर शोधा.",
          )}
        </p>
      )}
      {mapVisible && (
        <div className="shop-map-panel" ref={mapPanel}>
          <MapCanvas
            label={mapLabel}
            unavailable={tileMessage(t)}
            pins={pins}
            selected={active?.shop.id}
            viewer={viewer}
            onSelect={(id) => {
              setArea(null);
              selectShop(id);
            }}
            onArea={setArea}
            areaLabel={t("Search this area", "इस इलाके में खोजें", "या भागात शोधा")}
            fitLabel={t(
              "Show all results",
              "सभी नतीजे दिखाएँ",
              "सर्व निकाल दाखवा",
            )}
          />
          {!pins.length && !loading && (
            <p>
              {t(
                "No matching shops have published a map pin.",
                "मिलती-जुलती दुकानों ने नक्शे पर स्थान नहीं जोड़ा है।",
                "जुळणाऱ्या दुकानांनी नकाशावर स्थान दिलेले नाही.",
              )}
            </p>
          )}
          {active?.point && (
            <div className="shop-map-selection" aria-live="polite">
              <strong>{active.shop.name}</strong>
              <span>{active.shop.address || active.shop.city}</span>
              <a href={`#${active.shop.id}`}>
                {t("View profile", "प्रोफ़ाइल देखें", "प्रोफाइल पाहा")}
              </a>
            </div>
          )}
          {pins.length > 0 && (
            <label className="shop-travel-mode">
              {t("Directions mode", "यात्रा का तरीका", "प्रवासाचा प्रकार")}
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value)}
              >
                <option value="driving">{t("Driving", "गाड़ी", "गाडी")}</option>
                <option value="walking">{t("Walking", "पैदल", "पायी")}</option>
                <option value="transit">
                  {t("Public transit", "सार्वजनिक परिवहन", "सार्वजनिक वाहतूक")}
                </option>
                <option value="bicycling">
                  {t("Cycling", "साइकिल", "सायकल")}
                </option>
              </select>
            </label>
          )}
        </div>
      )}
      <div className="grid shop-directory">
        {matches.map(({ shop, point, km }) => (
          <article
            key={shop.id}
            id={shop.id}
            className={
              activeId === shop.id && mapVisible ? "shop-card-selected" : ""
            }
          >
            <small>
              {shop.demo ? "DEMO · " : ""}
              {shop.city}
              {km !== null ? ` · ${km.toFixed(1)} km` : ""}
            </small>
            <h3>{shop.name}</h3>
            <p>
              {shop.service} · ₹{shop.paise / 100}
            </p>
            {shop.address && <p>{shop.address}</p>}
            {shop.hours && (
              <p>
                {t("Hours", "समय", "वेळा")} · {shop.hours}
              </p>
            )}
            <div className="shop-card-actions">
              {point ? (
                <>
                  <button
                    type="button"
                    className="light"
                    onClick={() => {
                      selectShop(shop.id);
                      if (mapVisible)
                        mapPanel.current?.scrollIntoView({ block: "nearest" });
                      else setScrollToMap(true);
                    }}
                  >
                    {viewMap}
                  </button>
                  <a
                    href={directions(point, mode)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Directions", "दिशाएँ", "दिशानिर्देश")}
                  </a>
                </>
              ) : (
                <small>{noPin}</small>
              )}
              {shop.phone && (
                <a href={`tel:${shop.phone.replace(/[^+0-9]/g, "")}`}>
                  {t("Call shop", "दुकान को फ़ोन करें", "दुकानाला फोन करा")}
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
      {!loading && !matches.length && (
        <p role="status">
          {t(
            "No shops match these filters.",
            "इन फ़िल्टर से कोई दुकान नहीं मिली।",
            "या फिल्टरशी जुळणारे दुकान सापडले नाही.",
          )}
        </p>
      )}
    </div>
  );
}

export function ShopLocationFields({
  t,
  initial = {},
}: {
  t: T;
  initial?: ShopLocation;
}) {
  const [expanded, setExpanded] = useState(false);
  const [latitude, setLatitude] = useState(initial.latitude?.toString() ?? "");
  const [longitude, setLongitude] = useState(
    initial.longitude?.toString() ?? "",
  );
  const validPin =
    latitude !== "" &&
    longitude !== "" &&
    Math.abs(Number(latitude)) <= 90 &&
    Math.abs(Number(longitude)) <= 180;
  const label = t(
    "Shop location and contact",
    "दुकान का स्थान और संपर्क",
    "दुकानाचे स्थान आणि संपर्क",
  );
  const setPin = (point: Point) => {
    setLatitude(point.lat.toFixed(6));
    setLongitude(point.lng.toFixed(6));
  };
  return (
    <fieldset className="shop-location-fields">
      <legend>{label}</legend>
      <p>
        {t(
          "These details are public. Pin the storefront customers should visit.",
          "यह जानकारी सार्वजनिक है। उस दुकान का स्थान चुनें जहाँ ग्राहक आ सकते हैं।",
          "ही माहिती सार्वजनिक आहे. ग्राहक भेट देऊ शकतील त्या दुकानाचे स्थान निवडा.",
        )}
      </p>
      <label>
        {t("Address", "पता", "पत्ता")}
        <input
          name="address"
          maxLength={200}
          defaultValue={initial.address ?? ""}
        />
      </label>
      <div className="grid">
        <label>
          {t("Hours", "समय", "वेळा")}
          <input
            name="hours"
            maxLength={120}
            defaultValue={initial.hours ?? ""}
          />
        </label>
        <label>
          {t("Shop phone", "दुकान का फ़ोन", "दुकानाचा फोन")}
          <input
            name="phone"
            type="tel"
            maxLength={25}
            pattern={"[+]?[0-9][0-9 \\(\\)\\-]{5,23}"}
            defaultValue={initial.phone ?? ""}
          />
        </label>
      </div>
      <div className="shop-locator-actions">
        <button
          type="button"
          className="light"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? t("Hide map", "नक्शा छिपाएँ", "नकाशा लपवा")
            : t("Set pin on map", "नक्शे पर स्थान चुनें", "नकाशावर स्थान निवडा")}
        </button>
        {(latitude || longitude) && (
          <button
            type="button"
            className="light"
            onClick={() => {
              setLatitude("");
              setLongitude("");
            }}
          >
            {t("Clear pin", "स्थान हटाएँ", "स्थान काढा")}
          </button>
        )}
      </div>
      {expanded && (
        <MapCanvas
          label={label}
          unavailable={tileMessage(t)}
          pins={
            validPin
              ? [
                  {
                    lat: Number(latitude),
                    lng: Number(longitude),
                    id: "storefront",
                    label,
                  },
                ]
              : []
          }
          onPick={setPin}
          centerLabel={t(
            "Use map centre",
            "नक्शे के केंद्र का उपयोग करें",
            "नकाशाचा मध्य वापरा",
          )}
        />
      )}
      <div className="grid">
        <label>
          {t("Latitude", "अक्षांश", "अक्षांश")}
          <input
            name="latitude"
            type="number"
            min="-90"
            max="90"
            step="any"
            required={longitude !== ""}
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
          />
        </label>
        <label>
          {t("Longitude", "देशांतर", "रेखांश")}
          <input
            name="longitude"
            type="number"
            min="-180"
            max="180"
            step="any"
            required={latitude !== ""}
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
          />
        </label>
      </div>
    </fieldset>
  );
}

export function locationPayload(data: FormData): ShopLocation {
  const value = (key: string) => String(data.get(key) ?? "").trim() || null;
  const latitude = value("latitude");
  const longitude = value("longitude");
  return {
    address: value("address"),
    hours: value("hours"),
    phone: value("phone"),
    latitude: latitude === null ? null : Number(latitude),
    longitude: longitude === null ? null : Number(longitude),
  };
}
