import type { T } from "./client";

export function garmentLabel(name: string, t: T) {
  const labels: Record<string, string> = {
    Kurti: t("Kurti", "कुर्ती", "कुर्ती"),
    Blouse: t("Blouse", "ब्लाउज़", "ब्लाऊज"),
    Shirt: t("Shirt", "शर्ट", "शर्ट"),
    Kurta: t("Kurta", "कुर्ता", "कुर्ता"),
    Dress: t("Dress", "ड्रेस", "ड्रेस"),
    Lehenga: t("Lehenga", "लहंगा", "लेहेंगा"),
    Trousers: t("Trousers", "पतलून", "पँट"),
    "Salwar suit": t("Salwar suit", "सलवार सूट", "सलवार सूट"),
    Sherwani: t("Sherwani", "शेरवानी", "शेरवानी"),
    Suit: t("Suit", "सूट", "सूट"),
    Pune: t("Pune", "पुणे", "पुणे"),
    Mumbai: t("Mumbai", "मुंबई", "मुंबई"),
  };
  return Object.hasOwn(labels, name) ? labels[name] : name;
}

export function measurementLabels(t: T): Record<string, string> {
  return {
    chest: t("Chest", "छाती", "छाती"),
    waist: t("Waist", "कमर", "कंबर"),
    hip: t("Hip", "कूल्हे", "नितंब"),
    shoulder: t("Shoulder", "कंधा", "खांदा"),
    sleeve: t("Sleeve", "बांह", "बाही"),
    length: t("Length", "लंबाई", "लांबी"),
    neck: t("Neck", "गला", "गळा"),
    armhole: t("Armhole", "बांह का घेरा", "मुंढा"),
    inseam: t("Inseam", "पैर की अंदरूनी लंबाई", "पायाची आतील लांबी"),
  };
}

export function invalidField(
  input: HTMLInputElement | HTMLSelectElement,
  t: T,
) {
  const v = input.validity;
  if (v.valueMissing)
    return t("Fill in this field.", "यह जानकारी भरें।", "ही माहिती भरा.");
  if (v.typeMismatch && input.type === "email")
    return t("Enter a valid email.", "सही ईमेल डालें।", "वैध ईमेल लिहा.");
  if (input.name === "phone")
    return t("Check the phone number.", "फ़ोन नंबर जाँचें।", "फोन क्रमांक तपासा.");
  if (input instanceof HTMLInputElement) {
    if (v.tooShort)
      return t(
        `Enter at least ${input.minLength} characters.`,
        `कम से कम ${input.minLength} अक्षर डालें।`,
        `किमान ${input.minLength} अक्षरे लिहा.`,
      );
    if (v.rangeUnderflow)
      return t(
        `Minimum: ${input.min}`,
        `न्यूनतम मान ${input.min}`,
        `किमान मूल्य ${input.min}`,
      );
    if (v.rangeOverflow)
      return t(
        `Maximum: ${input.max}`,
        `अधिकतम मान ${input.max}`,
        `कमाल मूल्य ${input.max}`,
      );
  }
  return t("Check this value.", "यह मान जाँचें।", "हे मूल्य तपासा.");
}
