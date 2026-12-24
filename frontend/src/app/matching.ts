import type { Shop } from "./studio";
import { garmentLabel } from "./labels";

export const garments = [
  "Kurti",
  "Blouse",
  "Shirt",
  "Kurta",
  "Dress",
  "Lehenga",
  "Trousers",
  "Salwar suit",
  "Sherwani",
  "Suit",
];
const aliases = [
  /kurti|कुर्ती|कुर्ति/,
  /blouse|ब्लाउज़?|ब्लाऊज/,
  /shirt|शर्ट/,
  /kurta|कुर्ता/,
  /dress|ड्रेस/,
  /lehenga|लहंगा|लेहेंगा/,
  /trousers?|पैंट|पँट|पतलून/,
  /salwar|सलवार/,
  /sherwani|शेरवानी/,
  /\bsuit\b|सूट/,
];

export function normalize(input: string) {
  return input
    .normalize()
    .toLowerCase()
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 2406))
    .replace(/(\d),(?=\d)/g, "$1")
    .trim();
}

const money =
  /(?:₹|rs\.?|inr|under|below|budget|बजट|बजेट)\s*(\d{1,7})\b|\b(\d{3,7})\b/;
const spoken = /पंधराशे|पंद्रह सौ/;
export function interpret(raw: string) {
  const text = normalize(raw);
  const amount = text.match(money);
  const price = amount?.[1] ?? amount?.[2] ?? (spoken.test(text) ? "1500" : "");
  const index = aliases.findIndex((r) => r.test(text));
  return { index, price, garment: garments[index] ?? "" };
}

function names(value: string) {
  return [
    value,
    garmentLabel(value, (_, hi) => hi),
    garmentLabel(value, (_, __, mr) => mr),
  ].map(normalize);
}

export function cityIn(text: string, shops: Shop[]) {
  const input = normalize(text);
  return [...new Set(["Pune", "Mumbai", ...shops.map((s) => s.city)])]
    .sort((a, b) => b.length - a.length)
    .find((city) => names(city).some((n) => n && input.includes(n)));
}

export function matchShops(shops: Shop[], query: string, limit: string) {
  const { price, garment, index } = interpret(query);
  const hasBudget =
    /₹|\brs\b|\binr\b|under|below|budget|बजट|बजेट|रुप|rupees/i.test(query) ||
    !!garment;
  const cap = limit || (hasBudget ? price : "");
  const terms = normalize(query)
    .replace(hasBudget ? money : /$/, " ")
    .replace(spoken, " ")
    .replace(aliases[index] ?? /$/, " ")
    .replace(/\b(suit)\b|सूट/, " ")
    .replace(
      /\b(in|for|a|an|under|below|near|at|rs|rupees|budget|find|show|me|i|want|need|please|up to)\b/g,
      " ",
    )
    .split(/[\s,₹.?!]+/)
    .filter(
      (word) =>
        word &&
        ![
          "में",
          "मुझे",
          "चाहिए",
          "रुपये",
          "मला",
          "हवी",
          "आहे",
          "के",
          "लिए",
          "तक",
          "से",
          "पैकी",
          "रुपयांपर्यंत",
        ].includes(word),
    );
  return shops.filter((s) => {
    if (cap && s.paise > Number(cap) * 100) return false;
    const text = [
      s.name,
      s.address ?? "",
      ...names(s.city),
      ...names(s.service),
    ]
      .join(" ")
      .toLowerCase()
      .normalize();
    if (
      garment &&
      !names(garment).some((g) => text.includes(g)) &&
      interpret(s.service).garment !== garment
    )
      return false;
    return terms.every((word) => text.includes(word));
  });
}
