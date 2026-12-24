"use client";

import dynamic from "next/dynamic";
import {
  Bike,
  CarFront,
  Check,
  Footprints,
  LocateFixed,
  Map as MapIcon,
  List,
  Route,
  TramFront,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getShopRoute, type ShopRoute } from "./shop-route";
import type { T } from "./client";
import type { Shop } from "./studio";
import { garmentLabel } from "./labels";
import {
  ShopReviews,
  SampleWork,
  sampleIndex,
  shopAddress,
  shopName,
} from "./shop-profile";
import type { MapArea } from "./shop-map-canvas";
import {
  directions,
  distanceKm,
  shopPoint,
  type Point,
  type ShopLocation,
} from "./shop-map-data";

const MapCanvas = dynamic(() => import("./shop-map-canvas"), { ssr: false });

function TravelMode({
  t,
  value,
  change,
}: {
  t: T;
  value: string;
  change: (value: string) => void;
}) {
  const options = [
    ["driving", CarFront, t("Driving", "गाड़ी", "गाडी")],
    ["walking", Footprints, t("Walking", "पैदल", "पायी")],
    [
      "transit",
      TramFront,
      t("Public transit", "सार्वजनिक परिवहन", "सार्वजनिक वाहतूक"),
    ],
    ["bicycling", Bike, t("Cycling", "साइकिल", "सायकल")],
  ] as const;
  return (
    <fieldset className="shop-travel-mode">
      <legend>
        <Route aria-hidden="true" size={21} />
        {t("Directions mode", "यात्रा का तरीका", "प्रवासाचा प्रकार")}
      </legend>
      <div className="travel-track" data-mode={value}>
        {options.map(([mode, Icon, label]) => (
          <label key={mode}>
            <input
              type="radio"
              name="travel-mode"
              value={mode}
              checked={value === mode}
              onChange={() => change(mode)}
            />
            <Icon className="travel-icon" aria-hidden="true" size={24} />
            {label}
            <Check className="travel-check" size={15} aria-hidden="true" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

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
  quote,
  compare,
  compared,
  shops,
  t,
  loading,
  mapVisible,
  setMapVisible,
}: {
  quote?: (shop: Shop) => void;
  compare: (id: string) => void;
  compared: string[];
  shops: Shop[];
  t: T;
  loading: boolean;
  mapVisible: boolean;
  setMapVisible: (visible: boolean) => void;
}) {
  const [activeId, setActiveId] = useState("");
  const [area, setArea] = useState<MapArea | null>(null);
  const [viewer, setViewer] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [mode, setMode] = useState("driving");
  const [route, setRoute] = useState<ShopRoute | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState(false);
  const request = useRef<AbortController | null>(null);
  const mapPanel = useRef<HTMLDivElement>(null);
  const [scrollToMap, setScrollToMap] = useState(false);
  useEffect(() => {
    if (!scrollToMap || !mapVisible) return;
    mapPanel.current?.scrollIntoView({ block: "nearest" });
  }, [mapVisible, scrollToMap]);
  const pins = useMemo(
    () =>
      shops.flatMap((shop) => {
        const point = shopPoint(shop);
        return point
          ? [{ ...point, id: shop.id, label: shopName(shop, t) }]
          : [];
      }),
    [shops, t],
  );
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
  const destinationId = active?.shop.id;
  const destinationLat = active?.point?.lat;
  const destinationLng = active?.point?.lng;
  const destinationKey = JSON.stringify([
    destinationId,
    destinationLat,
    destinationLng,
  ]);
  const [previousDestination, setPreviousDestination] =
    useState(destinationKey);
  if (previousDestination !== destinationKey) {
    setPreviousDestination(destinationKey);
    setRoute(null);
    setRouting(false);
    setRouteError(false);
    setLocating(false);
  }
  useEffect(() => {
    return () => request.current?.abort();
  }, [destinationId, destinationLat, destinationLng, mapVisible, mode]);

  function clearRoute() {
    request.current?.abort();
    setRoute(null);
    setRouteError(false);
    setRouting(false);
    setLocating(false);
  }

  async function showRoute() {
    if (!active?.point || mode === "transit") return;
    clearRoute();
    setLocationError(false);
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setRouting(true);
    let origin: Point;
    try {
      const { coords } = await new Promise<GeolocationPosition>(
        (resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 12000,
            maximumAge: 0,
            enableHighAccuracy: true,
          }),
      );
      if (signal.aborted) return;
      origin = { lat: coords.latitude, lng: coords.longitude };
      setViewer(origin);
    } catch {
      if (!signal.aborted) {
        setLocationError(true);
        setRouting(false);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      controller.abort();
      setRouting(false);
      setRouteError(true);
    }, 15000);
    signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
    try {
      const result = await getShopRoute(origin, active.point, mode, signal);
      if (!signal.aborted) {
        setRoute(result);
        mapPanel.current
          ?.querySelector(".shop-map-canvas")
          ?.scrollIntoView({ block: "nearest" });
      }
    } catch {
      if (!signal.aborted) setRouteError(true);
    } finally {
      clearTimeout(timer);
      if (!signal.aborted) setRouting(false);
    }
  }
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
    clearRoute();
    const controller = new AbortController();
    request.current = controller;
    setLocationError(false);
    if (!navigator.geolocation) {
      setLocationError(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (controller.signal.aborted) return;
        setViewer({ lat: coords.latitude, lng: coords.longitude });
        setArea(null);
        setMapVisible(true);
        setLocating(false);
      },
      () => {
        if (controller.signal.aborted) return;
        setLocationError(true);
        setLocating(false);
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  function selectShop(id: string) {
    clearRoute();
    setActiveId(id);
    setMapVisible(true);
  }

  return (
    <div className="shop-locator">
      <div className="shop-locator-actions map-tools">
        <button
          type="button"
          className="light"
          aria-pressed={mapVisible}
          onClick={() => {
            clearRoute();
            setArea(null);
            setMapVisible(!mapVisible);
          }}
        >
          {mapVisible ? (
            <List size={18} aria-hidden="true" />
          ) : (
            <MapIcon size={18} aria-hidden="true" />
          )}
          {mapVisible
            ? t("List only", "केवल सूची", "फक्त यादी")
            : t("Map view", "नक्शा", "नकाशा")}
        </button>
        <button
          type="button"
          className="light"
          disabled={locating || routing}
          onClick={locate}
        >
          <LocateFixed size={18} aria-hidden="true" />
          {locating
            ? t("Locating…", "स्थान खोज रहे हैं…", "स्थान शोधत आहे…")
            : t("Near me", "मेरे पास", "माझ्या जवळ")}
        </button>
        {viewer && (
          <button
            type="button"
            className="light"
            onClick={() => {
              clearRoute();
              setViewer(null);
            }}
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
            t={t}
            label={mapLabel}
            unavailable={tileMessage(t)}
            pins={pins}
            selected={active?.shop.id}
            viewer={viewer}
            route={active?.point ? route : null}
            routeSummary={
              route
                ? [
                    route.metres < 1000
                      ? `${route.metres} ${t("m", "मी", "मी")}`
                      : `${(route.metres / 1000).toFixed(1)} ${t("km", "किमी", "किमी")}`,
                    `${t("About", "लगभग", "सुमारे")} ${route.minutes} ${t("min", "मिनट", "मिनिटे")}`,
                  ].join(" · ")
                : undefined
            }
            onSelect={(id) => {
              setArea(null);
              selectShop(id);
            }}
            onArea={(bounds) => {
              clearRoute();
              setArea(bounds);
            }}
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
              <strong>{shopName(active.shop, t)}</strong>
              <span>
                {shopAddress(active.shop, t) ||
                  garmentLabel(active.shop.city, t)}
              </span>
              <a href={`#${active.shop.id}`}>
                {t("View profile", "प्रोफ़ाइल देखें", "प्रोफाइल पाहा")}
              </a>
            </div>
          )}
          {pins.length > 0 && (
            <TravelMode
              t={t}
              value={mode}
              change={(next) => {
                clearRoute();
                setMode(next);
              }}
            />
          )}
          {active?.point && (
            <div className="shop-route-panel">
              {mode !== "transit" && (
                <>
                  <div className="shop-locator-actions">
                    <button
                      type="button"
                      disabled={routing || locating}
                      onClick={showRoute}
                    >
                      {routing
                        ? t(
                            "Finding route…",
                            "रास्ता खोज रहे हैं…",
                            "मार्ग शोधत आहे…",
                          )
                        : route
                          ? t(
                              "Refresh route",
                              "रास्ता अपडेट करें",
                              "मार्ग अद्ययावत करा",
                            )
                          : t(
                              "Route from my location",
                              "मेरे स्थान से रास्ता",
                              "माझ्या स्थानावरून मार्ग",
                            )}
                    </button>
                    {(route || routing) && (
                      <button
                        type="button"
                        className="light"
                        onClick={clearRoute}
                      >
                        {t("Clear route", "रास्ता हटाएँ", "मार्ग काढा")}
                      </button>
                    )}
                  </div>
                  <small>
                    {t(
                      "Routing shares both locations with",
                      "रास्ते के लिए दोनों स्थान साझा होते हैं",
                      "मार्गासाठी दोन्ही स्थाने शेअर केली जातात",
                    )}{" "}
                    <a
                      href="https://routing.openstreetmap.de/about.html"
                      target="_blank"
                      rel="noreferrer"
                    >
                      OSRM / FOSSGIS
                    </a>
                    {" · "}
                    <a
                      href="https://www.openstreetmap.org/fixthemap"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("Fix the map", "नक्शा सुधारें", "नकाशा सुधारा")}
                    </a>
                  </small>
                </>
              )}
              <div role="status">
                {routeError &&
                  t(
                    "Route unavailable. Retry or open Google Maps.",
                    "रास्ता नहीं मिला। फिर कोशिश करें या Google Maps खोलें।",
                    "मार्ग मिळाला नाही. पुन्हा प्रयत्न करा किंवा Google Maps उघडा.",
                  )}
              </div>
              <a
                href={directions(active.point, mode)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t(
                  "Open in Google Maps",
                  "Google Maps में खोलें",
                  "Google Maps मध्ये उघडा",
                )}
              </a>
            </div>
          )}
        </div>
      )}
      <div
        id="tailor-results"
        className="grid shop-directory"
        tabIndex={-1}
        role="region"
        aria-label={
          t("Matching tailors", "मिलने वाले दर्जी", "जुळणारे शिंपी") +
          " (" +
          matches.length +
          ")"
        }
      >
        {matches.map(({ shop, point, km }) => {
          const index = sampleIndex(shop);
          return (
            <article
              key={shop.id}
              id={shop.id}
              className={
                activeId === shop.id && mapVisible ? "shop-card-selected" : ""
              }
            >
              {index >= 0 && <SampleWork index={index} t={t} />}
              <small>
                {garmentLabel(shop.city, t)}
                {km !== null
                  ? ` · ${km.toFixed(1)} ${t("km", "किमी", "किमी")}`
                  : ""}
              </small>
              <h3>{shopName(shop, t)}</h3>
              <p>
                {garmentLabel(shop.service, t)} ·{" "}
                {t(
                  `From ₹${shop.paise / 100}`,
                  `₹${shop.paise / 100} से`,
                  `₹${shop.paise / 100} पासून`,
                )}
              </p>
              {shop.address && <p>{shopAddress(shop, t)}</p>}
              <ShopReviews shop={shop} t={t} index={index} />
              {shop.hours && (
                <p>
                  {t("Hours", "समय", "वेळा")} · {shop.hours}
                </p>
              )}
              <div className="shop-card-actions">
                {quote && (
                  <button className="quote-action" onClick={() => quote(shop)}>
                    {t("Request quote", "भाव पूछें", "दर विचारा")}
                  </button>
                )}
                <button
                  className="light"
                  aria-pressed={compared.includes(shop.id)}
                  disabled={compared.length >= 3 && !compared.includes(shop.id)}
                  onClick={() => compare(shop.id)}
                >
                  {compared.includes(shop.id)
                    ? t("✓ Selected", "✓ चयनित", "✓ निवडले")
                    : t("Compare", "तुलना करें", "तुलना करा")}
                </button>
                {compared.length > 1 && compared.includes(shop.id) && (
                  <a href="#compare">
                    {t("View comparison", "तुलना देखें", "तुलना पहा")} (
                    {compared.length}) ↑
                  </a>
                )}
                {point ? (
                  <>
                    <button
                      type="button"
                      className="light"
                      onClick={() => {
                        selectShop(shop.id);
                        if (mapVisible)
                          mapPanel.current?.scrollIntoView({
                            block: "nearest",
                          });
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
          );
        })}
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
          t={t}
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
