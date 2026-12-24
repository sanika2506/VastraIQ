import type { Shop } from "./studio";
import type { T } from "./client";
import { shopName } from "./shop-profile";
import { garmentLabel } from "./labels";
import { X } from "lucide-react";

export function ShopFacts({ shop: s, t }: { shop: Shop; t: T }) {
  const reviews = s.reviews ?? [];
  return (
    <div className="facts">
      <strong>{shopName(s, t)}</strong>
      <div>
        {garmentLabel(s.service, t)} · {garmentLabel(s.city, t)}
      </div>
      <b>
        {t("From", "शुरू", "सुरुवात")} ₹{(s.paise / 100).toLocaleString("en-IN")}
      </b>
      <div>
        {reviews.length
          ? "★ " +
            (
              reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            ).toFixed(1) +
            " (" +
            reviews.length +
            ")"
          : t("No reviews yet", "अभी कोई समीक्षा नहीं", "अजून अभिप्राय नाहीत")}
      </div>
    </div>
  );
}

export function Comparison({
  shops,
  t,
  remove,
  quote,
}: {
  shops: Shop[];
  t: T;
  remove: (id: string) => void;
  quote?: (shop: Shop) => void;
}) {
  return (
    <section className="compare" id="compare">
      <h3>
        {t("Compare tailors", "दर्जियों की तुलना", "शिंप्यांची तुलना")} ·{" "}
        {shops.length}/3
      </h3>
      <div className="grid">
        {shops.map((s) => (
          <article key={s.id}>
            <button
              className="light close"
              aria-label={t("Remove", "हटाएँ", "काढा") + " " + s.name}
              onClick={() => remove(s.id)}
            >
              <X size={16} />
            </button>
            <ShopFacts shop={s} t={t} />
            {s.reviews?.[0] && <p>“{s.reviews[0].review}”</p>}
            {quote && (
              <button onClick={() => quote(s)}>
                {t("Request quote", "भाव पूछें", "दर विचारा")}
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
