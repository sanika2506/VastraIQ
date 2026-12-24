import { useEffect, useImperativeHandle, useState, type Ref } from "react";
import { Wallet, Search, MapPin } from "lucide-react";
import { api, type User, type T } from "./client";
import { Dictate, Generate } from "./dictate";
import { garments, interpret, matchShops } from "./matching";
import Assistant from "./assistant";
import { glideTo, usePanelMotion } from "./intro/AtelierMotion";
import { Comparison } from "./comparison";
import { PhotoEditor, type ReferencePhoto } from "./reference-photo";
import {
  defaultPreview,
  GarmentPreview,
  PreviewFields,
  type Preview,
} from "./garment-preview";
import { garmentLabel, measurementLabels } from "./labels";
import MeasureGuide from "./measure-guide";
import { shopName } from "./shop-profile";
import Cutting from "./cutting";
import Orders from "./orders";
import ShopLocator from "./shop-locator";
import type { ShopLocation } from "./shop-map-data";
export type Shop = ShopLocation & {
  id: string;
  name: string;
  owner: string;
  city: string;
  service: string;
  paise: number;
  demo: number;
  reviews?: { rating: number; review: string }[];
};
export type Profile = { id: string; name: string; mm: Record<string, number> };
export type Design = {
  id: string;
  garment: string;
  image?: string;
  preview?: Preview | null;
  notes: string;
};
export type Destination =
  "search" | "map" | "design" | "measure" | "guide" | "orders" | "cutting";
export type StudioHandle = {
  visit: (destination: Destination, city?: string) => void;
};
export default function Studio({
  ref,
  user,
  t,
  signIn,
}: {
  ref: Ref<StudioHandle>;
  user: User | null;
  t: T;
  signIn: () => void;
}) {
  const [shops, S] = useState<Shop[]>([]),
    [profiles, P] = useState<Profile[]>([]),
    [designs, D] = useState<Design[]>([]),
    [tab, A] = useState(0),
    [query, Q] = useState(""),
    [limit, L] = useState(""),
    [state, Z] = useState("loading"),
    [inch, I] = useState(false),
    [rev, R] = useState(0),
    [large, F] = useState(false);
  const [brief, H] = useState(""),
    [garment, G] = useState("Kurti");
  const [preview, setPreview] = useState(defaultPreview);
  const [photo, setPhoto] = useState<ReferencePhoto | null>(null);
  const [shopId, chooseShop] = useState("");
  const [designId, chooseDesign] = useState("");
  const [compared, compare] = useState<string[]>([]);
  const [targetOrder, setTargetOrder] = useState("");
  const selected = shops.find((s) => s.id === shopId);
  usePanelMotion(tab);
  function go(index: number, order = "") {
    setTargetOrder(order);
    A(index);
    if (order) {
      const card = document.getElementById("order-" + order);
      if (card) {
        card.focus({ preventScroll: true });
        glideTo(card);
      }
      return;
    }
    requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>("#studio > h2");
      heading?.focus({ preventScroll: true });
      glideTo(document.getElementById("studio"));
    });
  }
  function quote(s: Shop) {
    chooseShop(s.id);
    if (!brief || brief === garmentLabel(garment, t)) {
      const match = interpret(s.service).garment;
      if (match) {
        G(match);
        H(garmentLabel(match, t));
      }
    }
    go(1);
  }
  const [mapVisible, setMapVisible] = useState(false);
  useImperativeHandle(
    ref,
    () => ({
      visit(destination, city) {
        const index = {
          search: 0,
          map: 0,
          design: 1,
          measure: 2,
          guide: 2,
          orders: 3,
          cutting: 4,
        }[destination];
        setTargetOrder("");
        A(index);
        if (city || destination === "map") {
          Q(city ?? "");
          L("");
          setMapVisible(destination === "map");
        }
        requestAnimationFrame(() => {
          const studio = document.getElementById("studio");
          if (destination === "guide") {
            const guide =
              studio?.querySelector<HTMLDetailsElement>(".measure-guide");
            if (guide) guide.open = true;
          }
          const focus =
            destination === "search"
              ? "#shop-search"
              : destination === "guide"
                ? ".measure-guide summary"
                : ":scope > h2";
          studio
            ?.querySelector<HTMLElement>(focus)
            ?.focus({ preventScroll: true });
          glideTo(studio);
        });
      },
    }),
    [],
  );
  const customer = user?.role === "customer";
  useEffect(() => {
    let active = true;
    Promise.all([
      api("shops"),
      ...(customer ? [api("designs"), api("measurements")] : []),
    ])
      .then(([s, d, p]) => {
        if (active) {
          S(s);
          D(d || []);
          P(p || []);
          Z("");
        }
      })
      .catch(() => {
        if (active) Z("error");
      });
    return () => {
      active = false;
    };
  }, [customer, rev]);
  async function run(path: string, data?: object) {
    Z("loading");
    try {
      const id = await api(path, data, data ? "POST" : "DELETE");
      if (path === "designs") {
        chooseDesign(id);
        if (shopId) go(3);
      }
      if (path === "designs/" + designId) chooseDesign("");
      R((v) => v + 1);
    } catch {
      Z("error");
    }
  }
  const labels = [
    t("Find a tailor", "दर्जी खोजें", "शिंपी शोधा"),
    t("Designs", "डिज़ाइन", "डिझाइन"),
    t("Measurements", "माप", "मापे"),
  ];
  if (user)
    labels.push(
      customer
        ? t("Orders", "ऑर्डर", "ऑर्डर")
        : t("Business", "व्यवसाय", "व्यवसाय"),
    );
  if (user?.role === "tailor") labels.push(t("Cutting", "कटाई", "कापणी"));
  function describe(v: string) {
    H(v.slice(0, 600));
    const { index, price } = interpret(v);
    if (index >= 0) G(garments[index]);
    if (price) L(price);
  }
  const fields = measurementLabels(t);
  const found = matchShops(shops, query, limit);
  const save = t("Save", "सहेजें", "जतन करा"),
    del = t("Delete", "हटाएं", "हटवा"),
    empty = t("Nothing here yet", "अभी कुछ नहीं है", "अजून काही नाही");
  const unit = inch ? 25.4 : 10;
  return (
    <section id="studio" style={{ fontSize: large ? "125%" : "100%" }}>
      <Assistant
        key={user?.email ?? "guest"}
        t={t}
        user={user}
        shops={shops}
        loading={state}
        quote={quote}
        visit={go}
        search={(q, cap) => {
          Q(q);
          L(cap);
          go(0);
        }}
        design={(item, notes) => {
          if (item && (!brief || brief === garmentLabel(garment, t))) {
            G(item);
            H(notes);
          }
          go(1);
        }}
      />
      <nav>
        {labels.map((l, i) => (
          <button
            key={i}
            id={i === 0 ? "find-tab" : undefined}
            className={tab === i ? "" : "light"}
            aria-current={tab === i ? "page" : undefined}
            onClick={() => {
              setTargetOrder("");
              A(i);
              requestAnimationFrame(() =>
                glideTo(document.getElementById("studio")),
              );
            }}
          >
            {l}
          </button>
        ))}
        <button
          className="light"
          aria-pressed={large}
          aria-label={t("Larger text", "बड़ा टेक्स्ट", "मोठा मजकूर")}
          onClick={() => F(!large)}
        >
          {t("A+", "अ+", "अ+")}
        </button>
      </nav>
      <h2 className={tab === 1 ? "desk-heading" : undefined} tabIndex={-1}>
        {labels[tab]}
      </h2>
      {state === "loading" && (
        <p role="status" className="startup">
          {tab !== 0
            ? t("Please wait…", "कृपया प्रतीक्षा करें…", "कृपया थांबा…")
            : t(
                "Loading tailors. This can take a minute. You can start typing while you wait.",
                "दर्जियों की सूची खुल रही है। इसमें एक मिनट लग सकता है। आप अभी खोज शुरू कर सकते हैं।",
                "शिंप्यांची यादी उघडत आहे. एक मिनिट लागू शकते. तोपर्यंत तुम्ही शोध सुरू करू शकता.",
              )}
        </p>
      )}
      {state === "error" && (
        <button
          onClick={() => {
            Z("loading");
            R((v) => v + 1);
          }}
        >
          {tab === 0
            ? t(
                "Couldn’t load tailors. Try again",
                "दर्जियों की सूची नहीं खुली। फिर कोशिश करें",
                "शिंप्यांची यादी उघडली नाही. पुन्हा प्रयत्न करा",
              )
            : t(
                "Could not load or save. Reload",
                "त्रुटि। फिर लोड करें",
                "त्रुटी. पुन्हा लोड करा",
              )}
        </button>
      )}
      <div className="studio-view" hidden={tab !== 0}>
        <form
          className="tailor-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            const result = document.getElementById("tailor-results");
            result?.focus({ preventScroll: true });
            glideTo(result);
          }}
        >
          <label>
            <MapPin size={17} aria-hidden="true" />
            {t(
              "Shop, address, city or garment",
              "दुकान, पता, शहर या परिधान",
              "दुकान, पत्ता, शहर किंवा पोशाख",
            )}
            <input
              id="shop-search"
              placeholder={t(
                "Try Pune or Kurti",
                "पुणे या कुर्ती खोजें",
                "पुणे किंवा कुर्ती शोधा",
              )}
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <label>
            <Wallet size={17} aria-hidden="true" />
            {t("Budget", "बजट", "बजेट")} ₹
            <input
              type="number"
              min="0"
              placeholder={t("Any price", "कोई भी कीमत", "कोणतीही किंमत")}
              value={limit}
              onChange={(e) => L(e.target.value)}
            />
          </label>
          <button type="submit">
            <Search size={19} aria-hidden="true" />
            {t("Search", "खोजें", "शोधा")}
          </button>
        </form>
        {tab === 0 && compared.length > 0 && (
          <Comparison
            t={t}
            shops={shops.filter((s) => compared.includes(s.id))}
            remove={(id) => compare((ids) => ids.filter((v) => v !== id))}
            quote={user?.role === "tailor" ? undefined : quote}
          />
        )}
        {tab === 0 && (
          <ShopLocator
            shops={found}
            quote={user?.role === "tailor" ? undefined : quote}
            compared={compared}
            compare={(id) =>
              compare((ids) =>
                ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id],
              )
            }
            t={t}
            loading={!!state}
            mapVisible={mapVisible}
            setMapVisible={setMapVisible}
          />
        )}
        {!state && !found.length && shops.length > 0 && (
          <div className="shop-locator-actions">
            <button
              className="light"
              onClick={() => {
                Q("");
                L("");
              }}
            >
              {t("Show all tailors", "सभी दर्जी दिखाएँ", "सर्व शिंपी दाखवा")}
            </button>
            {Array.from(new Set(shops.map((shop) => shop.city)))
              .slice(0, 4)
              .map((city) => (
                <button
                  key={city}
                  className="light"
                  onClick={() => {
                    Q(garmentLabel(city, t));
                    L("");
                  }}
                >
                  {garmentLabel(city, t)}
                </button>
              ))}
          </div>
        )}
      </div>
      <div className="studio-view" hidden={tab !== 1}>
        {selected && (
          <div className="quote-banner">
            <div>
              <small>{t("Quote for", "भाव के लिए", "दरासाठी")}</small>
              <strong>
                {shopName(selected, t)} · {garmentLabel(selected.service, t)}
              </strong>
              {t(
                "Save your design or select one below.",
                "डिज़ाइन सहेजें या नीचे चुनें।",
                "डिझाइन जतन करा किंवा खाली निवडा.",
              )}
            </div>
            <button className="light" onClick={() => chooseShop("")}>
              {t("Clear shop", "दुकान हटाएँ", "दुकान काढा")}
            </button>
          </div>
        )}
        <form
          className="design-desk"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return signIn();
            void run("designs", { garment, notes: brief, preview });
          }}
        >
          <div className="desk-title">
            <div>
              <span>{t("Design studio", "डिज़ाइन स्टूडियो", "डिझाइन स्टुडिओ")}</span>
              <h3>{garmentLabel(garment, t)}</h3>
            </div>
            <label>
              {t("Garment", "परिधान", "पोशाख")}
              <select
                name="garment"
                value={garment}
                onChange={(e) => G(e.target.value)}
              >
                {garments.map((g) => (
                  <option key={g} value={g}>
                    {garmentLabel(g, t)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <PreviewFields
            active={tab === 1}
            garment={garment}
            preview={preview}
            onChange={setPreview}
            t={t}
          />
          {user?.role !== "tailor" && (
            <PhotoEditor
              t={t}
              photo={photo}
              setPhoto={setPhoto}
              active={tab === 1}
            />
          )}
          <label>
            {t(
              "Fabric, colour, fit and details",
              "कपड़ा, रंग, फिट और विवरण",
              "कापड, रंग, फिट आणि तपशील",
            )}
            <input
              value={brief}
              onChange={(e) => describe(e.target.value)}
              name="notes"
              placeholder={t(
                "Type here, e.g. a blue cotton kurti",
                "यहाँ लिखें, जैसे नीली सूती कुर्ती",
                "इथे लिहा, उदा. निळी सुती कुर्ती",
              )}
              required
              maxLength={600}
            />
          </label>
          <Dictate t={t} value={brief} apply={describe} />
          {customer && (
            <Generate
              t={t}
              garment={garment}
              notes={brief}
              refresh={() => R((v) => v + 1)}
            />
          )}
          {user?.role !== "tailor" && (
            <button disabled={!!state}>
              {selected
                ? t("Save & continue", "सहेजें और आगे बढ़ें", "जतन करा आणि पुढे जा")
                : save}
            </button>
          )}
        </form>
        {customer && !designs.length && empty}
        {designs.map((d) => (
          <article key={d.id}>
            <GarmentPreview
              garment={d.garment}
              preview={d.preview}
              image={d.image}
              t={t}
            />
            <b>{garmentLabel(d.garment, t)}</b>
            <p>{d.notes}</p>
            <button
              onClick={() => {
                chooseDesign(d.id);
                go(3);
              }}
            >
              {t("Use this design", "यह डिज़ाइन चुनें", "हे डिझाइन निवडा")}
            </button>
            <button className="light" onClick={() => run("designs/" + d.id)}>
              {del}
            </button>
          </article>
        ))}
      </div>
      <div className="studio-view" hidden={tab !== 2}>
        <MeasureGuide t={t} />
        {customer ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const { name, ...values } = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                const mm = Object.fromEntries(
                  Object.entries(values)
                    .filter(([, v]) => v)
                    .map(([k, v]) => [k, Math.round(Number(v) * unit)]),
                );
                void run("measurements", { name, mm });
              }}
            >
              <label>
                {t(
                  "Private profile name",
                  "निजी प्रोफ़ाइल नाम",
                  "खाजगी प्रोफाइल नाव",
                )}
                <input name="name" maxLength={50} required />
              </label>
              <select
                aria-label={t("Units", "इकाई", "एकक")}
                value={Number(inch)}
                onChange={(e) => {
                  for (const el of e.target.form!.querySelectorAll<HTMLInputElement>(
                    "input[type=number]",
                  ))
                    if (el.value)
                      el.value = (
                        (+el.value * unit) /
                        (inch ? 10 : 25.4)
                      ).toFixed(3);
                  I(!inch);
                }}
              >
                <option value="0">{t("cm", "सेमी", "सेमी")}</option>
                <option value="1">{t("in", "इंच", "इंच")}</option>
              </select>
              <div className="grid">
                {Object.entries(fields).map(([k, v]) => (
                  <label key={k}>
                    {v}
                    <input
                      name={k}
                      required={k === "chest"}
                      type="number"
                      step="any"
                      min={1 / unit}
                      max={5000 / unit}
                    />
                  </label>
                ))}
              </div>
              <button disabled={!!state}>{save}</button>
            </form>
            {!profiles.length && empty}
            {profiles.map((p) => (
              <article key={p.id}>
                <h2>{p.name}</h2>
                <p>
                  {Object.entries(p.mm)
                    .map(
                      ([k, n]) =>
                        fields[k] +
                        " " +
                        (n / unit).toFixed(2) +
                        (inch
                          ? t(" in", " इंच", " इंच")
                          : t(" cm", " सेमी", " सेमी")),
                    )
                    .join(" · ")}
                </p>
                <button onClick={() => run("measurements/" + p.id)}>
                  {del}
                </button>
              </article>
            ))}
          </>
        ) : user ? (
          empty
        ) : (
          <button onClick={signIn}>{t("Sign in", "लॉग इन", "लॉग इन")}</button>
        )}
      </div>
      {tab === 3 && user && (
        <div className="studio-view">
          <Orders
            photo={photo}
            setPhoto={setPhoto}
            shopId={shopId}
            chooseShop={chooseShop}
            designId={designId}
            chooseDesign={chooseDesign}
            targetOrder={targetOrder}
            user={user}
            t={t}
            shops={shops}
            profiles={profiles}
            designs={designs}
            refresh={() => R((v) => v + 1)}
          />
        </div>
      )}
      {tab === 4 && user?.role === "tailor" && (
        <div className="studio-view">
          <Cutting t={t} />
        </div>
      )}
      <p className="coming-next">
        {t(
          "Coming next: Digital wardrobe and denim/wool identification.",
          "जल्द आ रहा है: डिजिटल अलमारी और डेनिम व ऊन की पहचान।",
          "लवकरच: डिजिटल कपाट आणि डेनिम व लोकरीची ओळख.",
        )}
      </p>
    </section>
  );
}
