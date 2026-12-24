import { useState, useEffect } from "react";
import { api, type T } from "./client";
import type { Design, Shop, Profile } from "./studio";
import { garmentLabel } from "./labels";
import { shopName } from "./shop-profile";
import { AppointmentVoice } from "./dictate";
import { GarmentPreview } from "./garment-preview";
import { PhotoEditor, type PhotoProps } from "./reference-photo";

type Props = PhotoProps & {
  t: T;
  shops: Shop[];
  designs: Design[];
  profiles: Profile[];
  shopId: string;
  chooseShop: (id: string) => void;
  designId: string;
  chooseDesign: (id: string) => void;
  pending: boolean;
  submit: (data: object) => Promise<boolean>;
};
export default function Booking({
  photo,
  setPhoto,
  t,
  shops,
  designs,
  profiles,
  shopId,
  chooseShop,
  designId,
  chooseDesign,
  pending,
  submit,
}: Props) {
  const [day, date] = useState("");
  const [today] = useState(() =>
    new Date(Date.now() + 19800000).toISOString().slice(0, 10),
  );
  const [hour, pick] = useState("");
  const [profile, share] = useState("");
  const [approvedFor, approve] = useState("");
  const [revision, reload] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    hours: number[] | null;
  }>();
  const shop =
    shops.find((s) => s.id === shopId) ?? (!shopId ? shops[0] : undefined);
  const design =
    designs.find((d) => d.id === designId) ??
    (!designId ? designs[0] : undefined);
  const id = shop?.id;
  const consentKey = id + "-" + design?.id;
  const key = [id, day, revision].join("/");
  const hours = result?.key === key ? result.hours : undefined;
  const selected = hour || (hours?.length && !revision ? String(hours[0]) : "");
  const valid = hours?.includes(Number(selected));
  useEffect(() => {
    if (!id || !day) return;
    let current = true;
    api(
      "shops/" +
        encodeURIComponent(id) +
        "/availability?day=" +
        encodeURIComponent(day),
    )
      .then((hours) => {
        if (current) setResult({ key, hours });
      })
      .catch(() => {
        if (current) setResult({ key, hours: null });
      });
    return () => {
      current = false;
    };
  }, [id, day, key]);
  function change(nextShop?: string, nextDay?: string, nextHour?: string) {
    if (nextShop && nextShop !== id) {
      chooseShop(nextShop);
      share("");
      approve("");
    }
    if (nextDay !== undefined) date(nextDay);
    if (nextHour || nextDay !== undefined || nextShop) pick(nextHour ?? "");
  }
  return (
    <form
      className="booking"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || !design || !id || pending) return;
        const ok = await submit({
          shop: id,
          design: design.id,
          ...(photo && approvedFor === consentKey ? { reference: photo } : {}),
          profile,
          slot: Date.parse(day + "T" + selected + ":00:00+05:30") / 1000,
        });
        pick("");
        reload((n) => n + 1);
        if (ok) {
          setPhoto(null);
          approve("");
          date("");
          share("");
        }
      }}
    >
      <h3>{t("Review your quote request", "अनुरोध जाँचें", "विनंती तपासा")}</h3>
      <fieldset disabled={pending}>
        <AppointmentVoice t={t} shops={shops} change={change} />
        <div className="grid">
          <label>
            {t("Shop", "दुकान", "दुकान")}
            <select
              required
              id="bookingShop"
              name="shop"
              value={id ?? ""}
              onChange={(e) => change(e.target.value)}
            >
              <option value="" disabled>
                —
              </option>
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
            <select
              name="design"
              required
              value={design?.id ?? ""}
              onChange={(e) => {
                approve("");
                chooseDesign(e.target.value);
              }}
            >
              <option value="" disabled>
                —
              </option>
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {garmentLabel(d.garment, t)} · {d.notes}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          {t(
            "Share measurements with this shop",
            "इस दुकान से माप साझा करें",
            "या दुकानाशी मापे शेअर करा",
          )}
          <select
            name="profile"
            value={profile}
            onChange={(e) => share(e.target.value)}
          >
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
        <PhotoEditor
          t={t}
          photo={photo}
          setPhoto={(next) => {
            approve("");
            setPhoto(next);
          }}
        />
        {photo && shop && design && (
          <label className="share-reference">
            <input
              type="checkbox"
              checked={approvedFor === consentKey}
              onChange={(e) => approve(e.target.checked ? consentKey : "")}
            />
            {t(
              "Share this photo and note only with",
              "यह फ़ोटो और निर्देश केवल इनके साथ साझा करें",
              "हा फोटो आणि सूचना फक्त यांच्यासोबत शेअर करा",
            )}{" "}
            · {shopName(shop, t)}
          </label>
        )}
        {shop?.hours && (
          <p>
            {t("Published shop hours", "दुकान का समय", "दुकानाची वेळ")} ·{" "}
            {shop.hours}
          </p>
        )}
        <div className="grid">
          <label>
            {t("Appointment", "अपॉइंटमेंट", "भेट")} IST
            <input
              id="bookingDay"
              required
              name="day"
              type="date"
              min={today}
              value={day}
              onChange={(e) => change(undefined, e.target.value)}
            />
          </label>
          <label>
            {t("Available slots", "खाली समय", "उपलब्ध वेळा")}
            <select
              id="bookingHour"
              name="hour"
              required
              disabled={!hours?.length}
              value={valid ? selected : ""}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="" disabled>
                —
              </option>
              {hours?.map((h) => (
                <option key={h} value={h}>
                  {h}:00 IST
                </option>
              ))}
            </select>
          </label>
        </div>
        {day && (
          <div role="status">
            {hours === undefined ? (
              t("Checking times…", "समय जाँच रहे हैं…", "वेळ तपासत आहोत…")
            ) : hours === null ? (
              <button type="button" onClick={() => reload((n) => n + 1)}>
                {t("Retry availability", "फिर जाँचें", "पुन्हा तपासा")}
              </button>
            ) : !hours.length ? (
              t(
                "No slots left. Try a different date.",
                "दूसरी तारीख चुनें।",
                "दुसरी तारीख निवडा.",
              )
            ) : !valid ? (
              t("Choose an available time.", "खाली समय चुनें।", "उपलब्ध वेळ निवडा.")
            ) : null}
          </div>
        )}
        {shop && design && (
          <div className="quote-banner">
            <GarmentPreview
              garment={design.garment}
              preview={design.preview}
              image={design.image}
              t={t}
            />
            <div>
              <strong>{shopName(shop, t)}</strong>
              <div>
                {garmentLabel(design.garment, t)} · {design.notes}
              </div>
              <div>
                {profile
                  ? t("Sharing measurements", "साझा माप", "शेअर केलेली मापे") +
                    " · " +
                    profiles.find((p) => p.id === profile)?.name
                  : t("Measurements private", "माप निजी हैं", "मापे खाजगी आहेत")}
              </div>
              {valid && (
                <b>
                  {day} · {selected}:00 IST
                </b>
              )}
            </div>
          </div>
        )}
        <button disabled={!valid || !id || !design || pending}>
          {t("Confirm quote request", "भाव का अनुरोध भेजें", "दरासाठी विनंती पाठवा")}
        </button>
      </fieldset>
    </form>
  );
}
