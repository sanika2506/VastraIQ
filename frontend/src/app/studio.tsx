import { useEffect, useState } from "react";
import { api, type User, type T } from "./client";
import { Dictate, interpret, Generate } from "./dictate";
import Image from "next/image";
import Fabric from "./fabric";
import Cutting from "./cutting";
import Orders from "./orders";
export type Shop = {
  id: string;
  name: string;
  owner: string;
  city: string;
  service: string;
  paise: number;
  demo: number;
};
export type Profile = { id: string; name: string; mm: Record<string, number> };
export type Design = {
  id: string;
  garment: string;
  image?: string;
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
  const fields: Record<string, string> = {
    chest: t("Chest", "छाती", "छाती"),
    waist: t("Waist", "कमर", "कंबर"),
    hip: t("Hip", "कूल्हे", "नितंब"),
    shoulder: t("Shoulder", "कंधा", "खांदा"),
    sleeve: t("Sleeve", "बांह", "बाही"),
    length: t("Length", "लंबाई", "लांबी"),
    neck: t("Neck", "गला", "गळा"),
    armhole: t("Armhole", "आर्महोल", "मुंढा"),
    inseam: t("Inseam", "भीतरी लंबाई", "आतील लांबी"),
  };
  const found = shops.filter(
    (s) =>
      (s.name + " " + s.city + " " + s.service)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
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
          onClick={() => F(!large)}
        >
          A+
        </button>
      </nav>
      <h2>{labels[tab]}</h2>
      {state === "loading" && <p role="status">…</p>}
      {state === "error" && (
        <button onClick={() => R((v) => v + 1)}>
          {t(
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
              "Shop, city or garment",
              "दुकान, शहर या कपड़ा",
              "दुकान, शहर किंवा कपडा",
            )}
            <input value={query} onChange={(e) => Q(e.target.value)} />
          </label>
          <label>
            {t("Budget", "बजट", "बजेट")} ₹
            <input
              type="number"
              min="0"
              value={limit}
              onChange={(e) => L(e.target.value)}
            />
          </label>
        </div>
        <div className="grid">
          {found.map((s) => (
            <article key={s.id} id={s.id}>
              <small>
                {s.demo ? "DEMO · " : ""}
                {s.city}
              </small>
              <h2>{s.name}</h2>
              {s.service} · ₹{s.paise / 100}
              <details>
                <summary>{t("View profile", "प्रोफ़ाइल", "प्रोफाइल")}</summary>
                <p>
                  {t("Starting price", "शुरुआती कीमत", "सुरुवातीची किंमत")} ₹
                  {s.paise / 100} · {s.city}
                </p>
                <a href={"#" + s.id}>{s.name}</a>
              </details>
            </article>
          ))}
        </div>
        {!state && !found.length && empty}
      </div>
      <div hidden={tab !== 1}>
        {customer && <Fabric t={t} />}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return signIn();
            void run(
              "designs",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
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
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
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
            {d.image && (
              <Image
                src={d.image}
                unoptimized
                width={300}
                height={300}
                style={{ maxWidth: "100%", objectFit: "contain" }}
                alt="AI preview"
              />
            )}
            <b>{d.garment}</b>
            <p>{d.notes}</p>
            <button className="light" onClick={() => run("designs/" + d.id)}>
              {del}
            </button>
          </article>
        ))}
      </div>
      <div hidden={tab !== 2}>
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
                aria-label="Units"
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
                <option value="0">cm</option>
                <option value="1">in</option>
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
                        (inch ? " in" : " cm"),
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
    </section>
  );
}
