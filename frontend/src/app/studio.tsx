import { useEffect, useState } from "react";
import { api, type User, type T } from "./client";
import { Dictate, Generate, interpret } from "./dictate";
import {
  defaultPreview,
  GarmentPreview,
  PreviewFields,
  type Preview,
} from "./garment-preview";
import { garmentLabel, measurementLabels } from "./labels";
import MeasureGuide from "./measure-guide";
import { shopAddress, shopName } from "./shop-profile";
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
export default function Studio({
  user,
  t,
  signIn,
}: {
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
      await api(path, data, data ? "POST" : "DELETE");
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
  const garments = [
    "Kurti",
    "Blouse",
    "Shirt",
    "Kurta",
    "Dress",
    "Lehenga",
    "Trousers",
    "Salwar suit",
  ];
  function describe(v: string) {
    H(v.slice(0, 600));
    const { index, price } = interpret(v);
    if (index >= 0) G(garments[index]);
    if (price) L(price);
  }
  const fields = measurementLabels(t);
  const found = shops.filter(
    (s) =>
      [
        s.name,
        s.city,
        s.service,
        s.address,
        shopName(s, t),
        shopAddress(s, t),
        garmentLabel(s.service, t),
        garmentLabel(s.city, t),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (!limit || s.paise <= +limit * 100),
  );
  const save = t("Save", "सहेजें", "जतन करा"),
    del = t("Delete", "हटाएं", "हटवा"),
    empty = t("Nothing here yet", "अभी कुछ नहीं है", "अजून काही नाही");
  const unit = inch ? 25.4 : 10;
  return (
    <section id="studio" style={{ fontSize: large ? "125%" : "100%" }}>
      <nav>
        {labels.map((l, i) => (
          <button
            key={i}
            id={i === 0 ? "find-tab" : undefined}
            className={tab === i ? "" : "light"}
            onClick={() => {
              A(i);
              document.getElementById("studio")?.scrollIntoView();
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
      <h2>{labels[tab]}</h2>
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
      <div hidden={tab !== 0}>
        <div className="grid">
          <label>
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
            {t("Budget", "बजट", "बजेट")} ₹
            <input
              type="number"
              min="0"
              placeholder={t("Any price", "कोई भी कीमत", "कोणतीही किंमत")}
              value={limit}
              onChange={(e) => L(e.target.value)}
            />
          </label>
        </div>
        {tab === 0 && <ShopLocator shops={found} t={t} loading={!!state} />}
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
      <div hidden={tab !== 1}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return signIn();
            void run("designs", { garment, notes: brief, preview });
          }}
        >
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
          {user?.role !== "tailor" && (
            <PreviewFields
              garment={garment}
              preview={preview}
              onChange={setPreview}
              t={t}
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
            <button disabled={!!state}>{save}</button>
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
            <button className="light" onClick={() => run("designs/" + d.id)}>
              {del}
            </button>
          </article>
        ))}
      </div>
      <div hidden={tab !== 2}>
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
        <Orders
          user={user}
          t={t}
          shops={shops}
          profiles={profiles}
          designs={designs}
          refresh={() => R((v) => v + 1)}
        />
      )}
      {tab === 4 && user?.role === "tailor" && <Cutting t={t} />}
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
