import { useState, useEffect } from "react";
import { api, type T } from "./client";
import type { Entry, Order } from "./orders";
import type { Shop } from "./studio";
import { stages, stageNames } from "./stages";
import { shopName } from "./shop-profile";

export type Topic = "orders" | "today" | "quotes" | "stock";
type Ticket = Pick<Order, "id" | "shop" | "name" | "slot" | "state">;
function istDay(stamp: number) {
  return new Date(stamp + 19800000).toISOString().slice(0, 10);
}

export default function WorkSummary({
  topic,
  t,
  shops,
  open,
}: {
  topic: Topic;
  t: T;
  shops: Shop[];
  open: (id?: string) => void;
}) {
  const [data, show] = useState<{ tickets: Ticket[]; stock: Entry[] } | null>();
  useEffect(() => {
    let live = true;
    async function read() {
      const stock: Entry[] = topic === "stock" ? await api("entries") : [];
      const orders: Order[] = topic === "stock" ? [] : await api("orders");
      const today = istDay(Date.now());
      const tickets = orders
        .filter(
          (o) =>
            topic === "orders" ||
            o.state === "QUOTE_REQUESTED" ||
            (topic === "today" &&
              istDay(o.slot * 1000) === today &&
              !["COMPLETED", "DELIVERED"].includes(o.state)),
        )
        .map(({ id, shop, name, state, slot }) => ({
          id,
          shop,
          name,
          state,
          slot,
        }));
      if (live)
        show({ tickets, stock: stock.filter((e) => e.kind === "inventory") });
    }
    read().catch(() => {
      if (live) show(null);
    });
    return () => {
      live = false;
    };
  }, [topic]);
  if (data === undefined)
    return <p>{t("Checking…", "देख रहे हैं…", "तपासत आहोत…")}</p>;
  if (!data)
    return (
      <p>
        {t(
          "Couldn’t load this. Please try again.",
          "फिर से प्रयास करें।",
          "पुन्हा प्रयत्न करा.",
        )}
      </p>
    );
  const { tickets, stock } = data;
  const groups = new Set([...tickets, ...stock].map((o) => o.shop));
  const labels = stageNames(t);
  return (
    <>
      {!groups.size && (
        <p>
          {t(
            "Nothing to show here yet.",
            "अभी कोई रिकॉर्ड नहीं है।",
            "अजून नोंदी नाहीत.",
          )}
        </p>
      )}
      {Array.from(groups, (id) => {
        const shop = shops.find((s) => s.id === id);
        const rows = tickets.filter((o) => o.shop === id);
        const movements = stock.filter((e) => e.shop === id);
        const totals = new Map<string, number>();
        for (const e of movements)
          totals.set(e.label, (totals.get(e.label) ?? 0) + e.amount);
        return (
          <div className="match-card" key={id}>
            <strong>
              {shop ? shopName(shop, t) : (rows[0]?.name ?? id.slice(0, 8))}
            </strong>
            {rows.map((o) => (
              <button
                key={o.id}
                className="light ticket"
                onClick={() => open(o.id)}
              >
                #{o.id.slice(0, 8)} · {labels[stages.indexOf(o.state)]}
                <br />
                {new Date(o.slot * 1000).toLocaleString(
                  t("en-IN", "hi-IN", "mr-IN"),
                  {
                    timeZone: "Asia/Kolkata",
                    dateStyle: "medium",
                    timeStyle: "short",
                  },
                )}{" "}
                IST →
              </button>
            ))}
            {Array.from(totals, ([name, total]) => (
              <div key={name}>
                {name} · {total} mm
              </div>
            ))}
            {!!movements.length && (
              <details>
                <summary>
                  {t("Stock movements", "स्टॉक में बदलाव", "साठ्यातील बदल")}
                </summary>
                {movements.map((e) => (
                  <p key={e.id}>
                    {istDay(e.stamp * 1000)} · {e.label}{" "}
                    {e.amount > 0 ? "+" : ""}
                    {e.amount} mm
                  </p>
                ))}
              </details>
            )}
          </div>
        );
      })}
      <button onClick={() => open()}>
        {t("Open workspace", "कार्यस्थल खोलें", "कार्यस्थळ उघडा")}
      </button>
    </>
  );
}
