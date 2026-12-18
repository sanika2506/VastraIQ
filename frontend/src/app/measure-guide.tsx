import type { T } from "./client";
import { measurementLabels } from "./labels";

export default function MeasureGuide({ t }: { t: T }) {
  const fields = measurementLabels(t);
  const steps = [
    [
      "chest",
      "M38 57 Q60 61 82 57",
      t(
        "Wrap the tape around the fullest part of your chest, under your arms.",
        "बाँहों के नीचे से छाती के सबसे उभरे भाग का घेरा लें।",
        "काखेखालून छातीच्या सर्वात भरदार भागाचा घेर घ्या.",
      ),
    ],
    [
      "waist",
      "M42 78 Q60 82 78 78",
      t(
        "Measure around your natural waist where you bend sideways.",
        "बगल में झुकने पर जहाँ मोड़ आता है वहाँ कमर नापें।",
        "बाजूला वाकल्यावर जिथे घडी पडते तिथे कंबर मोजा.",
      ),
    ],
    [
      "hip",
      "M36 98 Q60 103 84 98",
      t(
        "Stand with feet together. Measure around the widest part of your hips.",
        "पैर साथ रखें और कूल्हों के सबसे चौड़े हिस्से का घेरा लें।",
        "पाय जवळ ठेवा आणि नितंबांचा सर्वात रुंद घेर मोजा.",
      ),
    ],
    [
      "shoulder",
      "M35 39 Q60 31 85 39",
      t(
        "Across your back, measure between the two shoulder tips.",
        "पीठ की ओर एक कंधे के सिरे से दूसरे तक नापें।",
        "पाठीकडून एका खांद्याच्या टोकापासून दुसऱ्या टोकापर्यंत मोजा.",
      ),
    ],
    [
      "sleeve",
      "M85 39 L96 71 L106 100",
      t(
        "Bend the elbow slightly. Measure from the shoulder over the elbow to your cuff.",
        "कोहनी हल्की मोड़कर कंधे से कोहनी के ऊपर से कफ़ तक नापें।",
        "कोपर थोडा वाकवून खांद्यापासून कोपरावरून मनगटापर्यंत मोजा.",
      ),
    ],
    [
      "length",
      "M49 34 V124",
      t(
        "Start next to the neck on the shoulder and measure down to the desired hem.",
        "गले के पास कंधे से मनचाही लंबाई तक नापें।",
        "गळ्याजवळ खांद्यापासून हव्या त्या लांबीपर्यंत मोजा.",
      ),
    ],
    [
      "neck",
      "M51 32 Q60 37 69 32 Q60 26 51 32",
      t(
        "Circle the base of your neck, leaving room for one finger.",
        "गले के आधार पर एक उँगली की जगह रखकर घेरा लें।",
        "गळ्याच्या तळाशी एका बोटाची जागा ठेवून घेर मोजा.",
      ),
    ],
    [
      "armhole",
      "M83 39 Q96 49 83 59 Q73 50 83 39",
      t(
        "Loop over the shoulder and under the armpit with the arm relaxed.",
        "बाँह ढीली रखकर कंधे के ऊपर और बगल के नीचे से घेरा लें।",
        "हात सैल ठेवून खांद्यावरून आणि काखेखालून घेर घ्या.",
      ),
    ],
    [
      "inseam",
      "M60 112 L68 165",
      t(
        "On well-fitting trousers, measure the inside seam from the crotch to the hem.",
        "सही नाप की पैंट पर दोनों पैरों के जोड़ से नीचे के किनारे तक अंदर की सिलाई नापें।",
        "मापाच्या पँटवर दोन्ही पायांच्या जोडापासून खालच्या काठापर्यंत आतील शिवण मोजा.",
      ),
    ],
  ];
  return (
    <details className="measure-guide">
      <summary>{t("How to measure", "माप कैसे लें", "माप कसे घ्यावे")}</summary>
      <p>
        {t(
          "Use a soft tape over light clothing. Keep it level and snug without pulling tight.",
          "हल्के कपड़ों पर मुलायम फीता रखें। फीता सीधा रखें और ज़्यादा न कसें।",
          "पातळ कपड्यांवर मऊ टेप वापरा. टेप सरळ ठेवा आणि जास्त आवळू नका.",
        )}
      </p>
      <div className="grid">
        {steps.map(([key, line, description]) => (
          <article key={key}>
            <svg
              viewBox="0 0 120 176"
              role="img"
              aria-label={fields[key]}
              width="115"
            >
              <g
                fill="#f0dfd0"
                stroke="#8e6757"
                strokeWidth="1.5"
                strokeLinejoin="round"
                style={{ cursor: "default" }}
              >
                <ellipse cx="60" cy="16" rx="11" ry="13" />
                <path d="M53 27 L51 33 35 38 Q30 40 28 51 L10 101 19 104 37 58 42 78 36 97 38 166 52 166 60 112 68 166 82 166 84 97 78 78 83 58 101 104 110 101 92 51 Q90 40 85 38 L69 33 67 27" />
              </g>
              <path
                d={line}
                fill="none"
                stroke="#79283d"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d={line}
                fill="none"
                stroke="#fff7dc"
                strokeWidth="2"
                strokeDasharray="1 5"
              />
            </svg>
            <h3>{fields[key]}</h3>
            {description}
          </article>
        ))}
      </div>
    </details>
  );
}
