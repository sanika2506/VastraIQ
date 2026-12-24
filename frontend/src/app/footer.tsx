import { ArrowUp, ArrowUpRight } from "lucide-react";
import { useEffect } from "react";
import type { T, User } from "./client";
import type { StudioHandle } from "./studio";
import { garmentLabel } from "./labels";

type FooterProps = StudioHandle & {
  t: T;
  user: User | null;
  join: () => void;
  signIn: () => void;
  language: (index: number) => void;
  lang: number;
};

export default function Footer({
  t,
  user,
  visit,
  join,
  signIn,
  language,
  lang,
}: FooterProps) {
  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if (
        !e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.repeat ||
        e.defaultPrevented ||
        e.isComposing
      )
        return;
      if (
        document.querySelector("dialog[open],.shade") ||
        (e.target instanceof Element &&
          e.target.closest(
            "input,select,textarea,[contenteditable],.leaflet-container",
          ))
      )
        return;
      const destination = (
        { Digit1: "search", Digit2: "design", Digit3: "guide" } as const
      )[e.code as "Digit1" | "Digit2" | "Digit3"];
      if (!destination) return;
      e.preventDefault();
      visit(destination);
    }
    document.addEventListener("keydown", shortcuts);
    return () => document.removeEventListener("keydown", shortcuts);
  }, [visit]);
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-links">
          <section>
            <h2>{t("Explore", "खोजें", "शोधा")}</h2>
            <a href="#studio" onClick={() => visit("search")}>
              {t("Tailor directory", "दर्जियों की सूची", "शिंप्यांची यादी")}
            </a>
            <a href="#studio" onClick={() => visit("map")}>
              {t("Shops on the map", "नक्शे पर दुकानें", "नकाशावरील दुकाने")}
            </a>
            <a href="#studio" onClick={() => visit("design")}>
              {t("Design an outfit", "पहनावा डिज़ाइन करें", "पोशाख डिझाइन करा")}
            </a>
          </section>
          <section>
            <h2>{t("Cities", "शहर", "शहरे")}</h2>
            {["Pune", "Mumbai"].map((city) => (
              <a
                key={city}
                href="#studio"
                onClick={() => visit("search", city)}
              >
                {garmentLabel(city, t)}{" "}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ))}
          </section>
          <section>
            <h2>{t("My studio", "मेरा स्टूडियो", "माझा स्टुडिओ")}</h2>
            <a href="#studio" onClick={() => visit("guide")}>
              {t("Measuring guide", "माप लेने की विधि", "माप घेण्याची पद्धत")}
            </a>
            {user ? (
              <>
                <a href="#studio" onClick={() => visit("orders")}>
                  {user.role === "customer"
                    ? t("My orders", "मेरे ऑर्डर", "माझ्या ऑर्डर")
                    : t("My business", "मेरा व्यवसाय", "माझा व्यवसाय")}
                </a>
                <a
                  href="#studio"
                  onClick={() =>
                    visit(user.role === "tailor" ? "cutting" : "measure")
                  }
                >
                  {user.role === "tailor"
                    ? t("Cutting plans", "कटाई के प्लान", "कापणीचे आराखडे")
                    : t("Saved profiles", "सहेजे गए प्रोफ़ाइल", "जतन केलेली प्रोफाइले")}
                </a>
              </>
            ) : (
              <>
                <button type="button" onClick={signIn}>
                  {t("Access my account", "अपने खाते में जाएँ", "माझ्या खात्यात जा")}
                </button>
                <button type="button" onClick={join}>
                  {t("List your shop", "अपनी दुकान जोड़ें", "तुमचे दुकान जोडा")}
                </button>
              </>
            )}
          </section>
          <section className="foot-keys">
            <h2>{t("Shortcuts", "शॉर्टकट", "शॉर्टकट")}</h2>
            <dl>
              {[
                t("Search", "खोजें", "शोधा"),
                t("Designs", "डिज़ाइन", "डिझाइन"),
                t("Fit guide", "माप की गाइड", "माप मार्गदर्शक"),
              ].map((label, i) => (
                <div key={i}>
                  <dt>
                    <kbd>Alt</kbd> <kbd>{i + 1}</kbd>
                  </dt>
                  <dd>{label}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} VastraIQ</span>
          <div role="group" aria-label={t("Language", "भाषा", "भाषा")}>
            {["English", "हिन्दी", "मराठी"].map((name, index) => (
              <button
                type="button"
                key={name}
                lang={["en", "hi", "mr"][index]}
                aria-pressed={lang === index}
                onClick={() => language(index)}
              >
                {name}
              </button>
            ))}
          </div>
          <a href="#top" className="back-top">
            {t("Back to top", "ऊपर जाएँ", "वर जा")}
            <ArrowUp aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="footer-signature" aria-hidden="true">
        <svg viewBox="0 0 1200 245" preserveAspectRatio="xMidYMin meet">
          <defs>
            <linearGradient id="foot-fade" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#e8edff" stopOpacity=".78" />
              <stop offset=".85" stopColor="#c2d2ed" stopOpacity=".12" />
              <stop offset="1" stopColor="#c2d2ed" stopOpacity="0" />
            </linearGradient>
          </defs>
          <text
            x="12"
            y="217"
            fill="url(#foot-fade)"
            textLength="1176"
            lengthAdjust="spacingAndGlyphs"
          >
            VastraIQ
          </text>
        </svg>
      </div>
    </footer>
  );
}
