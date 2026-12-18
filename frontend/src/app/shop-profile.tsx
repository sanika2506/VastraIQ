import type { Shop } from "./studio";
import type { T } from "./client";

// Each cell of the six-photo sheet shows one fictional tailor and one garment.
const demoNames = [
  "Aabha Studio",
  "Sutra Stitch",
  "Neel Atelier",
  "Seaside Silai",
  "Mogra Bridal",
  "Fort Tailors",
];

export function shopName(shop: Shop, t: T) {
  if (!shop.demo) return shop.name;
  const name = shop.name.replace(/ \(Demo\)$/, "");
  return name + t(" (Demo)", " (नमूना)", " (नमुना)");
}

export function shopAddress(shop: Shop, t: T) {
  if (!shop.demo || !shop.address) return shop.address;
  const landmark = shop.address.replace(/^Demo pin at /, "").split(" · ")[0];
  const translated: Record<string, string> = {
    "Shaniwar Wada": t(landmark, "शनिवार वाड़ा", "शनिवारवाडा"),
    "Gateway of India": "गेटवे ऑफ इंडिया",
    "Bandra Fort": t(landmark, "बांद्रा किला", "वांद्रे किल्ला"),
    "Aga Khan Palace": t(landmark, "आगा ख़ान पैलेस", "आगा खान पॅलेस"),
    Kothrud: "कोथरूड",
    Fort: "फोर्ट",
  };
  const local = Object.hasOwn(translated, landmark)
    ? translated[landmark]
    : landmark;
  return t(
    `Demo location near ${landmark}`,
    `${local} के पास नमूना स्थान`,
    `${local} जवळील नमुना स्थान`,
  );
}

export function sampleIndex(shop: Shop) {
  if (!shop.demo) return -1;
  const name = shop.name.replace(/ \(Demo\)$/, "");
  return demoNames.indexOf(name === "Sutra" ? "Sutra Stitch" : name);
}

export function SampleWork({ index, t }: { index: number; t: T }) {
  const work = [
    t(
      "Floral embroidery on a teal kurti",
      "हरे-नीले रंग की कुर्ती पर फूलों की कढ़ाई",
      "मोरपंखी कुर्तीवर फुलांचे भरतकाम",
    ),
    t(
      "Striped cotton shirt with a spread collar",
      "चौड़े कॉलर वाली धारीदार सूती शर्ट",
      "रुंद कॉलरचा पट्टेरी सुती शर्ट",
    ),
    t(
      "Purple silk blouse with a zari border",
      "ज़री की किनारी वाला बैंगनी रेशमी ब्लाउज़",
      "जरीची किनार असलेला जांभळा रेशमी ब्लाऊज",
    ),
    t(
      "Ivory brocade sherwani",
      "क्रीम रंग की बनारसी शेरवानी",
      "हस्तिदंती रंगाची ब्रोकेड शेरवानी",
    ),
    t(
      "Bridal lehenga with gold embroidery",
      "सुनहरी कढ़ाई वाला दुल्हन का लहंगा",
      "सोनेरी भरतकामाचा वधूचा लेहेंगा",
    ),
    t(
      "Forest green two-piece suit",
      "गहरे हरे रंग का टू-पीस सूट",
      "गडद हिरवा दोन भागांचा सूट",
    ),
  ];
  return (
    <figure className="sample-work">
      <div
        role="img"
        aria-label={work[index]}
        style={{
          backgroundPosition: `${(index % 3) * 50}% ${index >= 3 ? 100 : 0}%`,
        }}
      />
      <figcaption>{work[index]}</figcaption>
    </figure>
  );
}

export function ShopReviews({
  shop,
  t,
  index,
}: {
  shop: Shop;
  t: T;
  index: number;
}) {
  const reviews = shop.reviews ?? [];
  if (reviews.length) {
    const average =
      reviews.reduce((sum, row) => sum + row.rating, 0) / reviews.length;
    return (
      <details className="shop-reviews">
        <summary>
          ★ {average.toFixed(1)} ·{" "}
          {t(
            "Completed order reviews",
            "पूरे हुए ऑर्डर की समीक्षाएँ",
            "पूर्ण ऑर्डरचे अभिप्राय",
          )}{" "}
          ({reviews.length})
        </summary>
        {reviews.map((row, i) => (
          <p key={i}>
            {row.rating}/5 {row.review}
          </p>
        ))}
      </details>
    );
  }
  if (index < 0)
    return (
      <p>{t("No reviews yet", "अभी कोई समीक्षा नहीं", "अजून अभिप्राय नाहीत")}</p>
    );
  const examples = [
    t(
      "The embroidery stayed flat after washing.",
      "धुलाई के बाद भी कढ़ाई सपाट रही।",
      "धुतल्यावरही भरतकाम नीट राहिले.",
    ),
    t(
      "The stripes line up across the pocket.",
      "जेब और शर्ट की धारियाँ मेल खाती हैं।",
      "खिशाचे आणि शर्टाचे पट्टे जुळतात.",
    ),
    t(
      "The sleeves fit after one adjustment.",
      "एक बदलाव के बाद बाँहें ठीक बैठीं।",
      "एका बदलानंतर बाह्या नीट बसल्या.",
    ),
    t(
      "The collar was comfortable all evening.",
      "कॉलर पूरी शाम आरामदायक रहा।",
      "कॉलर संध्याकाळभर आरामदायक होता.",
    ),
    t(
      "The hem was just right with my heels.",
      "हील पहनने पर लंबाई बिल्कुल सही थी।",
      "उंच टाचांच्या चपलांसोबत लांबी योग्य होती.",
    ),
    t(
      "The jacket sits neatly at the shoulders.",
      "जैकेट कंधों पर सही बैठती है।",
      "जॅकेट खांद्यावर नीट बसते.",
    ),
  ];
  return (
    <details className="shop-reviews">
      <summary>{t("Sample review", "नमूना समीक्षा", "नमुना अभिप्राय")}</summary>
      <p>{examples[index]}</p>
    </details>
  );
}
