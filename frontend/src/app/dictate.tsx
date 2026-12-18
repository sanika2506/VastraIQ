import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { api, type T } from "./client";
import type { Shop } from "./studio";

type Recognition = {
  lang: string;
  start: () => void;
  abort: () => void;
  onend: () => void;
  onerror: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
};
type Engine = new () => Recognition;

export function Dictate({
  t,
  apply,
  value,
}: {
  t: T;
  apply: (text: string) => void;
  value: string;
}) {
  const ref = useRef<Recognition | null>(null);
  const [busy, B] = useState(false),
    [error, E] = useState(false),
    [speed, S] = useState(1);
  useEffect(
    () => () => {
      ref.current?.abort();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  const fail = () => {
    B(false);
    E(true);
  };
  function start() {
    if (busy) {
      ref.current?.abort();
      B(false);
      return;
    }
    const w = window as Window & {
      SpeechRecognition?: Engine;
      webkitSpeechRecognition?: Engine;
    };
    const Speech = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Speech) return fail();
    try {
      const r = new Speech();
      ref.current = r;
      r.lang = document.documentElement.lang;
      r.onresult = (e) => apply(e.results[0][0].transcript);
      r.onend = () => B(false);
      r.onerror = fail;
      E(false);
      B(true);
      r.start();
    } catch {
      fail();
    }
  }
  return (
    <div>
      <p>
        {t(
          "Type your details or speak, then check the text. Your browser may process speech online.",
          "लिखें या बोलें, फिर विवरण जाँचें। ब्राउज़र आवाज़ ऑनलाइन भेज सकता है।",
          "लिहा किंवा बोला, मग मजकूर तपासा. ब्राउझर आवाज ऑनलाइन पाठवू शकतो.",
        )}
      </p>
      <button className="light" type="button" onClick={start}>
        <Mic size={17} />
        {busy
          ? t("Listening… stop", "सुन रहे हैं… रोकें", "ऐकत आहे… थांबा")
          : t("Speak now", "अभी बोलें", "आता बोला")}
      </button>
      {value && (
        <>
          <button
            className="light"
            type="button"
            onClick={() => {
              if (!window.speechSynthesis) return fail();
              const u = new SpeechSynthesisUtterance(value);
              u.lang = document.documentElement.lang;
              u.rate = speed;
              u.onerror = fail;
              window.speechSynthesis.cancel();
              window.speechSynthesis.speak(u);
            }}
          >
            <Volume2 size={16} />
            {t("Read aloud", "सुनें", "ऐका")}
          </button>
          <button
            className="light"
            aria-label={t("Stop", "रोकें", "थांबा")}
            type="button"
            onClick={() => window.speechSynthesis?.cancel()}
          >
            <Square size={15} />
          </button>
          <select
            aria-label={t("Speed", "गति", "वेग")}
            value={speed}
            onChange={(e) => S(+e.target.value)}
          >
            {[0.75, 1, 1.25].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </>
      )}
      {error && (
        <p role="status">
          {t(
            "Speech unavailable. Please type instead.",
            "आवाज़ उपलब्ध नहीं है। कृपया लिखें।",
            "आवाज उपलब्ध नाही. कृपया लिहा.",
          )}
        </p>
      )}
    </div>
  );
}

export function interpret(raw: string) {
  const text = raw
    .toLowerCase()
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 2406));
  const terms = [
    /kurti|कुर्ती|कुर्ति/,
    /blouse|ब्लाउज|ब्लाऊज/,
    /shirt|शर्ट/,
    /kurta|कुर्ता/,
    /dress|ड्रेस/,
    /lehenga|लहंगा|लेहेंगा/,
    /trouser|पैंट|पँट/,
    /salwar|सलवार/,
  ];
  const index = terms.findIndex((r) => r.test(text));
  const price =
    text.match(/\d{3,6}/)?.[0] || (/पंधराशे|पंद्रह सौ/.test(text) ? "1500" : "");
  return { index, price };
}

export function Generate({
  t,
  notes,
  garment,
  refresh,
}: {
  t: T;
  notes: string;
  garment: string;
  refresh: () => void;
}) {
  const [state, S] = useState("");
  return (
    <details>
      <summary>
        {t(
          "Gemini concept image · Beta",
          "Gemini डिज़ाइन चित्र · बीटा",
          "Gemini डिझाइन चित्र · बीटा",
        )}
      </summary>
      <p>
        {t(
          "Send garment and notes to Gemini. Exclude personal information. Provider charges may apply.",
          "कपड़े का विवरण Gemini को भेजें। निजी जानकारी न दें। शुल्क लग सकता है।",
          "कपड्याचा तपशील Gemini ला पाठवा. खाजगी माहिती देऊ नका. शुल्क लागू शकते.",
        )}
      </p>
      <button
        type="button"
        disabled={state === "loading" || !notes.trim()}
        onClick={async () => {
          S("loading");
          try {
            await api("ai/design", { garment, notes, consent: true });
            refresh();
            S("ok");
          } catch (error) {
            S(String(error).includes("429") ? "busy" : "failed");
          }
        }}
      >
        {state === "loading"
          ? "…"
          : t(
              "Send, generate and save",
              "भेजें, बनाएं और सहेजें",
              "पाठवा, तयार करा व जतन करा",
            )}
      </button>
      {state === "busy" && (
        <p role="alert">
          {t(
            "Gemini has reached its request limit. Save your sketch or try later.",
            "Gemini की अनुरोध सीमा पूरी हो गई है। स्केच सहेजें या बाद में कोशिश करें।",
            "Gemini ची विनंती मर्यादा संपली आहे. रेखाचित्र जतन करा किंवा नंतर प्रयत्न करा.",
          )}
        </p>
      )}
      {state === "failed" && (
        <p role="alert">
          {t(
            "AI unavailable. Save your notes below.",
            "AI उपलब्ध नहीं। विवरण सहेजें।",
            "AI उपलब्ध नाही. तपशील जतन करा.",
          )}
        </p>
      )}
      {state === "ok" && (
        <p>
          {t(
            "Saved · approximate preview",
            "सहेजा · अनुमानित चित्र",
            "जतन केले · अंदाजे चित्र",
          )}
        </p>
      )}
    </details>
  );
}

export function AppointmentVoice({ t, shops }: { t: T; shops: Shop[] }) {
  const [command, C] = useState("");
  function apply(text: string) {
    C(text);
    const raw = text
      .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 2406))
      .toLowerCase();
    const shop = shops.find((s) => raw.includes(s.name.toLowerCase()));
    if (shop)
      (document.getElementById("bookingShop") as HTMLSelectElement).value =
        shop.id;
    if (/tomorrow|कल|उद्या/.test(raw))
      (document.getElementById("bookingDay") as HTMLInputElement).value =
        new Date(Date.now() + 106200000).toISOString().slice(0, 10);
    const hour = raw.match(/\b(1[0-7])\b/)?.[1];
    if (hour)
      (document.getElementById("bookingHour") as HTMLSelectElement).value =
        hour;
  }
  return (
    <>
      <label>
        {t(
          "Review appointment · e.g. tomorrow at 10",
          "भेट की जांच करें · कल 10 बजे",
          "भेट तपासा · उद्या 10 वाजता",
        )}
        <input
          placeholder={t(
            "Type a shop, day or time",
            "दुकान, दिन या समय लिखें",
            "दुकान, दिवस किंवा वेळ लिहा",
          )}
          value={command}
          onChange={(e) => apply(e.target.value)}
        />
      </label>
      <Dictate t={t} value={command} apply={apply} />
    </>
  );
}
