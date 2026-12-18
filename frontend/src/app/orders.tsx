import { GarmentPreview } from "./garment-preview";
import { AppointmentVoice } from "./dictate";
import { useEffect, useState } from "react";
import { api, type T, type User } from "./client";
import type { Shop, Design, Profile } from "./studio";
import { locationPayload, ShopLocationFields } from "./shop-locator";
import { garmentLabel, measurementLabels } from "./labels";
import { shopName } from "./shop-profile";
type Order = {
  id: string;
  name: string;
  owner: string;
  design: Design;
  profile: Profile | null;
  slot: number;
  paise: number;
  state: string;
  history: { state: string; stamp: number }[];
  rating?: number;
  shop: string;
};
type Entry = {
  id: string;
  kind: string;
  label: string;
  amount: number;
  shop: string;
  stamp: number;
};
function date(stamp: number, t: T) {
  return (
    new Date(stamp * 1000).toLocaleString(t("en-IN", "hi-IN", "mr-IN"), {
      timeZone: "Asia/Kolkata",
    }) + t(" IST", " भारतीय समय", " भारतीय वेळ")
  );
}
export default function Orders({
  user,
  t,
  shops,
  profiles,
  designs,
  refresh,
}: {
  user: User;
  t: T;
  shops: Shop[];
  profiles: Profile[];
  designs: Design[];
  refresh: () => void;
}) {
  const [orders, O] = useState<Order[]>([]),
    [entries, J] = useState<Entry[]>([]),
    [msg, M] = useState(""),
    [rev, R] = useState(0),
    [pending, B] = useState(false);
  const customer = user.role === "customer";
  const mm = t("mm", "मिमी", "मिमी");
  useEffect(() => {
    let active = true;
    Promise.all([api("orders"), customer ? [] : api("entries")])
      .then(([o, j]) => {
        if (active) {
          O(o);
          J(j);
        }
      })
      .catch(() => {
        if (active) M("error");
      });
    return () => {
      active = false;
    };
  }, [rev, customer]);
  async function send(path: string, data: object, method = "POST") {
    B(true);
    try {
      await api(path, data, method);
      M("ok");
      R((v) => v + 1);
      refresh();
    } catch (err) {
      M(
        path.endsWith("/review")
          ? "review"
          : String(err).includes("409")
            ? "conflict"
            : "error",
      );
    } finally {
      B(false);
    }
  }
  const states = [
    "QUOTE_REQUESTED",
    "QUOTED",
    "CONFIRMED",
    "FABRIC_RECEIVED",
    "CUTTING",
    "STITCHING",
    "QUALITY_CHECK",
    "READY_FOR_DELIVERY",
    "DELIVERED",
    "COMPLETED",
  ];
  const names = [
    t("Quote requested", "भाव मांगा", "दर मागितला"),
    t("Quoted", "कीमत बताई गई", "दर कळवला"),
    t("Confirmed", "पुष्टि हुई", "पुष्टी झाली"),
    t("Fabric received", "कपड़ा मिला", "कापड मिळाले"),
    t("Cutting", "कटाई", "कापणी"),
    t("Stitching", "सिलाई", "शिलाई"),
    t("Quality check", "जांच", "तपासणी"),
    t("Ready", "तैयार", "तयार"),
    t("Delivered", "दिया गया", "दिले"),
    t("Completed", "पूर्ण", "पूर्ण"),
  ];
  const save = t("Save", "सहेजें", "जतन करा"),
    price = t("Price", "कीमत", "किंमत"),
    shop = t("Shop", "दुकान", "दुकान"),
    inventory = t("Stock", "स्टॉक", "साठा"),
    ledger = t("Ledger", "खाता", "खाते");
  return (
    <>
      <button className="light" onClick={() => R((v) => v + 1)}>
        {t("Refresh", "फिर लोड करें", "पुन्हा लोड करा")}
      </button>
      {msg && (
        <p role="status">
          {msg === "ok"
            ? t("Saved", "सहेजा गया", "जतन केले")
            : msg === "review"
              ? t(
                  "Review could not be posted. Refresh to check if you already reviewed this order.",
                  "समीक्षा प्रकाशित नहीं हुई। पेज फिर लोड करके जाँचें कि समीक्षा पहले से दर्ज है या नहीं।",
                  "अभिप्राय प्रकाशित झाला नाही. पान पुन्हा लोड करून अभिप्राय आधीच नोंदवला आहे का ते पाहा.",
                )
              : msg === "conflict"
                ? t(
                    "Slot taken, insufficient stock or outdated order",
                    "समय उपलब्ध नहीं, स्टॉक कम या ऑर्डर बदल गया",
                    "वेळ उपलब्ध नाही, साठा कमी किंवा ऑर्डर बदलली",
                  )
                : t(
                    "Check your details and future date",
                    "विवरण और भविष्य की तारीख जांचें",
                    "तपशील व पुढील तारीख तपासा",
                  )}
        </p>
      )}
      {customer ? (
        !designs.length || !shops.length ? (
          <p>
            {t(
              "You need a saved design and a listed tailor to book.",
              "बुकिंग के लिए डिज़ाइन सहेजें और दर्जी उपलब्ध होना चाहिए।",
              "बुकिंगसाठी डिझाइन जतन करा आणि शिंपी उपलब्ध हवा.",
            )}
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const { shop, design, profile, day, hour } = Object.fromEntries(
                new FormData(e.currentTarget),
              );
              void send("orders", {
                shop,
                design,
                profile,
                slot: Date.parse(day + "T" + hour + ":00:00+05:30") / 1000,
              });
            }}
          >
            <AppointmentVoice t={t} shops={shops} />
            <label>
              {shop}
              <select id="bookingShop" name="shop">
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {shopName(s, t)} · {garmentLabel(s.city, t)} ·{" "}
                    {garmentLabel(s.service, t)} ₹{s.paise / 100}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Design", "डिज़ाइन", "डिझाइन")}
              <select name="design">
                {designs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {garmentLabel(d.garment, t)} · {d.notes}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t(
                "Share measurements with this shop",
                "इस दुकान से माप साझा करें",
                "या दुकानाशी मापे शेअर करा",
              )}
              <select name="profile">
                <option value="">
                  {t("Keep private", "निजी रखें", "खाजगी ठेवा")}
                </option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Appointment", "अपॉइंटमेंट", "भेट")} IST
              <input id="bookingDay" required name="day" type="date" />
              <select id="bookingHour" name="hour">
                {Array.from({ length: 8 }, (_, i) => (
                  <option key={i} value={i + 10}>
                    {i + 10}:00
                  </option>
                ))}
              </select>
            </label>
            <button disabled={pending}>
              {t(
                "Confirm quote request",
                "भाव का अनुरोध भेजें",
                "दरासाठी विनंती पाठवा",
              )}
            </button>
          </form>
        )
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void send("shops", {
                name: form.get("name"),
                city: form.get("city"),
                service: form.get("service"),
                paise: Math.round(Number(form.get("paise")) * 100),
                ...locationPayload(form),
              });
            }}
          >
            <h2>{t("New storefront", "नई दुकान", "नवीन दुकान")}</h2>
            {[
              shop,
              t("City", "शहर", "शहर"),
              t("Service", "सेवा", "सेवा"),
              price + " ₹",
            ].map((l, i) => (
              <label key={i}>
                {l}
                <input
                  name={["name", "city", "service", "paise"][i]}
                  required
                  type={i === 3 ? "number" : "text"}
                  minLength={2}
                  min={1}
                />
              </label>
            ))}
            <ShopLocationFields t={t} />
            <button disabled={pending}>
              {t("Publish", "प्रकाशित करें", "प्रकाशित करा")}
            </button>
          </form>
          {shops
            .filter((s) => s.owner === user.id)
            .map((s) => {
              const rows = entries.filter((e) => e.shop === s.id);
              const totals = new Map<string, number>();
              for (const e of rows) {
                const k =
                  e.kind === "ledger" ? ledger + " ₹" : e.label + " " + mm;
                totals.set(k, (totals.get(k) || 0) + e.amount);
              }
              return (
                <article key={s.id}>
                  <h2>
                    {s.name} · {inventory} / {ledger}
                  </h2>
                  <details>
                    <summary>
                      {t(
                        "Edit shop location and contact",
                        "दुकान का स्थान और संपर्क बदलें",
                        "दुकानाचे स्थान आणि संपर्क बदला",
                      )}
                    </summary>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void send(
                          `shops/${s.id}/location`,
                          locationPayload(new FormData(event.currentTarget)),
                          "PATCH",
                        );
                      }}
                    >
                      <ShopLocationFields t={t} initial={s} />
                      <button disabled={pending}>{save}</button>
                    </form>
                  </details>
                  {Array.from(totals).map(([k, v]) => (
                    <p key={k}>
                      {k} {k === ledger + " ₹" ? v / 100 : v}
                    </p>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const data = Object.fromEntries(
                        new FormData(e.currentTarget),
                      );
                      void send("entries", {
                        ...data,
                        shop: s.id,
                        amount: Math.round(
                          +data.amount * (data.kind === "ledger" ? 100 : 1),
                        ),
                      });
                    }}
                  >
                    <select name="kind" aria-label={inventory}>
                      <option value="inventory">
                        {inventory} ({mm})
                      </option>
                      <option value="ledger">{ledger} (₹)</option>
                    </select>
                    <label>
                      {t("Item or purpose", "वस्तु या कारण", "वस्तू किंवा कारण")}
                      <input required name="label" />
                    </label>
                    <label>
                      ± {mm} / ₹
                      <input name="amount" type="number" required step="1" />
                    </label>
                    <button disabled={pending}>{save}</button>
                  </form>
                  {rows.map((e) => (
                    <div key={e.id}>
                      {date(e.stamp, t)} · {e.label} ·{" "}
                      {e.kind === "ledger"
                        ? "₹" + e.amount / 100
                        : e.amount + " " + mm}
                    </div>
                  ))}
                </article>
              );
            })}
        </>
      )}
      {orders.map((o) => {
        const i = states.indexOf(o.state),
          next = states[i + 1];
        const listing = shops.find((s) => s.id === o.shop);
        const displayName = listing ? shopName(listing, t) : o.name;
        const message = `SilaiAI · ${displayName} · ${t("Order", "ऑर्डर", "ऑर्डर")} #${o.id.slice(0, 8)} · ${names[i]} · ${date(o.slot, t)}`;
        const phone = customer ? listing?.phone?.replace(/\D/g, "") : "";
        const recipient = phone?.length === 10 ? "91" + phone : phone || "";
        return (
          <article key={o.id}>
            <small>{date(o.slot, t)}</small>
            <h2>
              {displayName} · {names[i]}
            </h2>
            <p>
              #{o.id.slice(0, 8)} · {garmentLabel(o.design.garment, t)} ·{" "}
              {o.design.notes} {o.paise ? "₹" + o.paise / 100 : ""}
            </p>
            <GarmentPreview
              garment={o.design.garment}
              preview={o.design.preview}
              image={o.design.image}
              t={t}
            />
            {o.profile && (
              <p>
                {o.profile.name} ·{" "}
                {Object.entries(o.profile.mm)
                  .map(
                    ([k, v]) =>
                      measurementLabels(t)[k] +
                      " " +
                      v +
                      t(" mm", " मिमी", " मिमी"),
                  )
                  .join(", ")}{" "}
                {customer && (
                  <button
                    onClick={() =>
                      send("orders/" + o.id + "/share", {}, "DELETE")
                    }
                  >
                    {t("Revoke access", "अनुमति हटाएं", "परवानगी काढा")}
                  </button>
                )}
              </p>
            )}
            <details>
              <summary>{t("History", "इतिहास", "इतिहास")}</summary>
              {o.history.map((h) => (
                <div key={h.state}>
                  {names[states.indexOf(h.state)]} · {date(h.stamp, t)}
                </div>
              ))}
            </details>
            <a
              className="order-share"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://wa.me/${recipient}?text=${encodeURIComponent(message)}`}
            >
              {t(
                "Share order update on WhatsApp",
                "WhatsApp पर ऑर्डर की स्थिति साझा करें",
                "WhatsApp वर ऑर्डरची स्थिती शेअर करा",
              )}
            </a>
            {customer &&
              o.state === "COMPLETED" &&
              (o.rating ? (
                <p>
                  {t("Your rating", "आपकी रेटिंग", "तुमचे गुण")} · {o.rating}/5
                </p>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    void send(`orders/${o.id}/review`, {
                      rating: Number(data.get("rating")),
                      review: data.get("review"),
                    });
                  }}
                >
                  <label>
                    {t("Rate this tailor", "दर्जी को अंक दें", "शिंप्याला गुण द्या")}
                    <select required name="rating" defaultValue="">
                      <option value="" disabled>
                        —
                      </option>
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r}/5
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t(
                      "Public review · omit personal details",
                      "सार्वजनिक समीक्षा · निजी जानकारी न दें",
                      "सार्वजनिक अभिप्राय · वैयक्तिक माहिती देऊ नका",
                    )}
                    <input
                      name="review"
                      maxLength={400}
                      placeholder={t(
                        "How was the fit?",
                        "फ़िटिंग कैसी थी?",
                        "फिटिंग कसे होते?",
                      )}
                    />
                  </label>
                  <button disabled={pending}>
                    {t(
                      "Post review",
                      "समीक्षा प्रकाशित करें",
                      "अभिप्राय प्रकाशित करा",
                    )}
                  </button>
                </form>
              ))}
            {next && customer === [1, 8].includes(i) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(
                    "orders/" + o.id + "/status",
                    {
                      state: next,
                      ...(i === 0
                        ? {
                            paise:
                              Number(
                                new FormData(e.currentTarget).get("price"),
                              ) * 100,
                          }
                        : {}),
                    },
                    "PATCH",
                  );
                }}
              >
                {i === 0 && (
                  <label>
                    {price} ₹
                    <input name="price" required min={1} type="number" />
                  </label>
                )}
                <button disabled={pending}>
                  →{" "}
                  {i === 1
                    ? t(
                        "Confirm · pay at shop",
                        "पुष्टि करें · दुकान पर भुगतान करें",
                        "पुष्टी करा · दुकानात पैसे द्या",
                      )
                    : names[i + 1]}
                </button>
              </form>
            )}
          </article>
        );
      })}
    </>
  );
}
