"use client";
import { useState, useEffect, useRef } from "react";
import {
  Scissors,
  Languages,
  ArrowUpRight,
  Search,
  UserRound,
  Pause,
  Play,
  X,
} from "lucide-react";
import { api, type T, type User } from "./client";
import Intro from "./intro/Intro";
import { AtelierMotion } from "./intro/AtelierMotion";
import { Landscape } from "./intro/Landscape";
import ReplayIntro from "./intro/ReplayIntro";
import Studio, { type StudioHandle } from "./studio";
import Footer from "./footer";
import { invalidField } from "./labels";
export default function Home() {
  const [lang, L] = useState(0),
    [user, U] = useState<User | null>(null),
    [mode, M] = useState(""),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [role, R] = useState("customer");
  const studio = useRef<StudioHandle>(null);
  const [paused, setPaused] = useState(false);
  // Keep guest edits through customer sign-in, but never across sessions.
  const [session, resetStudio] = useState(0);
  const visit: StudioHandle["visit"] = (target, city) =>
    studio.current?.visit(target, city);
  const t: T = (...a) => a[lang];
  function language(i: number) {
    L(i);
    try {
      localStorage.setItem("language", String(i));
    } catch {
      /* Keep this page usable with storage disabled. */
    }
    document.documentElement.lang = ["en-IN", "hi-IN", "mr-IN"][i];
  }
  useEffect(() => {
    if ("serviceWorker" in navigator && location.protocol === "https:")
      navigator.serviceWorker.register("/wake.js").catch(() => {});
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("language");
    } catch {
      /* Private storage can be unavailable. */
    }
    if (saved && /^[012]$/.test(saved)) {
      const index = Number(saved);
      queueMicrotask(() => language(index));
    }
    api("me")
      .then(U)
      .catch(() => {});
  }, []);
  useEffect(() => {
    function validate(event: Event) {
      const input = event.target;
      if (
        input instanceof HTMLInputElement ||
        input instanceof HTMLSelectElement
      ) {
        input.setCustomValidity("");
        if (event.type === "invalid" && !input.validity.valid)
          input.setCustomValidity(
            invalidField(input, (...values) => values[lang]),
          );
      }
    }
    document.addEventListener("invalid", validate, true);
    document.addEventListener("input", validate, true);
    return () => {
      document.removeEventListener("invalid", validate, true);
      document.removeEventListener("input", validate, true);
    };
  }, [lang]);
  const login = t("Sign in", "लॉग इन", "लॉग इन"),
    register = t("Create account", "खाता बनाएं", "खाते तयार करा"),
    customer = t("Customer", "ग्राहक", "ग्राहक"),
    tailor = t("Tailor", "दर्जी", "शिंपी");
  const languages = (
    <select
      aria-label={t("Language", "भाषा", "भाषा")}
      value={lang}
      onChange={(e) => language(+e.target.value)}
    >
      {["English", "हिन्दी", "मराठी"].map((v, i) => (
        <option key={v} value={i}>
          {v}
        </option>
      ))}
    </select>
  );
  function open(m: string) {
    E("");
    M(m);
  }
  function registerAsTailor() {
    R("tailor");
    open("register");
  }
  function signIn() {
    R("customer");
    open("login");
  }
  const find = t("Find a tailor", "दर्जी खोजें", "शिंपी शोधा");
  const join = t("Become a tailor", "दर्जी के तौर पर जुड़ें", "शिंपी म्हणून सामील व्हा");
  return (
    <>
      <Landscape />
      <AtelierMotion signedIn={!!user} paused={paused} />
      <header id="top" className={user ? undefined : "landing-header"}>
        <a href="#top" className="wordmark">
          <Scissors size={24} aria-hidden="true" />
          VastraIQ
        </a>
        <div
          className="site-links"
          role="navigation"
          aria-label={t("Main menu", "मुख्य मेन्यू", "मुख्य मेनू")}
        >
          <a href="#top">{t("Home", "होम", "मुख्यपृष्ठ")}</a>
          <a href="#studio" onClick={() => visit("search")}>
            {t("Tailors", "दर्जी", "शिंपी")}
          </a>
          <a href="#studio" onClick={() => visit("design")}>
            {t("Design studio", "डिज़ाइन स्टूडियो", "डिझाइन स्टुडिओ")}
          </a>
          <a href="#studio" onClick={() => visit("guide")}>
            {t("Fit guide", "माप की गाइड", "माप मार्गदर्शक")}
          </a>
          <a href="#studio" onClick={() => visit("map")}>
            {t("Shop map", "दुकानों का नक्शा", "दुकानांचा नकाशा")}
          </a>
        </div>
        <a
          href="#studio"
          className="search-link"
          aria-label={t("Search shops", "दुकान खोजें", "दुकाने शोधा")}
          onClick={() => visit("search")}
        >
          <Search size={19} />
        </a>
        <Languages />
        {languages}
        <button
          type="button"
          className="motion-switch"
          aria-label={
            paused
              ? t("Resume motion", "एनीमेशन चलाएँ", "अ‍ॅनिमेशन सुरू करा")
              : t("Pause motion", "एनीमेशन रोकें", "अ‍ॅनिमेशन थांबवा")
          }
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        {user ? (
          <button
            onClick={() =>
              api("logout", {})
                .then(() => {
                  resetStudio((n) => n + 1);
                  U(null);
                })
                .catch(() => E("offline"))
            }
          >
            {t("Sign out", "लॉग आउट", "लॉग आउट")}
          </button>
        ) : (
          <button onClick={signIn}>
            <UserRound size={18} aria-hidden="true" /> {login}
          </button>
        )}
      </header>
      <main className={user ? undefined : "landing"}>
        {!user ? (
          <section className="hero">
            <div className="hero-copy">
              <div className="cover-copy">
                <h1>
                  {t("Find a tailor ", "आस-पास के ", "जवळचे ")}
                  <em>{t("near you.", "दर्जी खोजें।", "शिंपी शोधा.")}</em>
                </h1>
                <p>
                  {t(
                    "Compare prices and sample work. Save your measurements once, then track each order in your own language.",
                    "सिलाई के दाम और काम के नमूने देखें। अपना माप एक बार सहेजें और हर ऑर्डर की स्थिति अपनी भाषा में देखें।",
                    "शिलाईचे दर आणि कामाचे नमुने पाहा. एकदाच मापे जतन करा आणि प्रत्येक ऑर्डरची स्थिती तुमच्या भाषेत पाहा.",
                  )}
                </p>
                <div className="hero-actions">
                  <button onClick={() => visit("search")}>
                    {find}
                    <ArrowUpRight size={19} aria-hidden="true" />
                  </button>
                  <button className="light" onClick={registerAsTailor}>
                    {join}
                  </button>
                </div>
                <ReplayIntro t={t} />
              </div>
            </div>
            <Intro t={t} />
            <section className="design-panel">
              <svg
                viewBox="0 0 800 260"
                preserveAspectRatio="none"
                className="gold-thread"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="stitch-light">
                    <stop stopColor="#fff3c3" />
                    <stop offset=".45" stopColor="#ba7e39" />
                    <stop offset=".68" stopColor="#fffada" />
                    <stop offset="1" stopColor="#f9d28a" />
                  </linearGradient>
                </defs>
                <path
                  id="seam"
                  stroke="url(#stitch-light)"
                  pathLength="1"
                  d="M802 38C728 42 773 221 621 235S406 149 486 166S446 266 261 239Q108 215 0 253"
                />
                <use
                  href="#seam"
                  transform="translate(0 6)"
                  strokeDasharray=".009 .006"
                  strokeWidth="1.3"
                />
              </svg>
              <h2>
                {t(
                  "Design your outfit.",
                  "अपना पहनावा डिज़ाइन करें।",
                  "तुमचा पोशाख डिझाइन करा.",
                )}
              </h2>
              <p>
                {t(
                  "Try different necklines, sleeves and patterns before you book.",
                  "बुकिंग से पहले गले, आस्तीन और पैटर्न के विकल्प आज़माएँ।",
                  "बुकिंगपूर्वी गळ्याचे प्रकार, बाह्या आणि नक्षी निवडून पाहा.",
                )}
              </p>
              <a href="#studio" onClick={() => visit("design")}>
                {t("Start designing", "डिज़ाइन शुरू करें", "डिझाइन सुरू करा")}
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </section>
            <a
              className="map-panel"
              href="#studio"
              onClick={() => visit("map")}
            >
              <div>
                <h2>{t("Tailor map", "दर्जियों का नक्शा", "शिंप्यांचा नकाशा")}</h2>
                <span>
                  {t("See nearby shops", "पास की दुकानें देखें", "जवळची दुकाने पाहा")}{" "}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </div>
              <div className="mini-portraits" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
            </a>
          </section>
        ) : (
          <div className="account-heading">
            <h2>
              {user.role === "customer" ? customer : tailor} · {user.email}
            </h2>
            <ReplayIntro t={t} />
          </div>
        )}
        {!user && !paused && (
          <div className="runway" aria-hidden="true">
            <span>{t("Made to", "आपके", "तुमच्या")}</span>
            <canvas />
            <em>{t("measure.", "नाप का।", "मापाचे.")}</em>
          </div>
        )}
        {!mode && error && (
          <p role="alert">{t("Try again", "फिर कोशिश करें", "पुन्हा प्रयत्न करा")}</p>
        )}
        <Studio
          ref={studio}
          key={user?.role === "tailor" ? user.email : session}
          user={user}
          t={t}
          signIn={signIn}
        />
      </main>
      <Footer
        t={t}
        user={user}
        visit={visit}
        join={registerAsTailor}
        signIn={signIn}
        language={language}
        lang={lang}
      />
      {mode && (
        <div className="shade">
          <form
            role="dialog"
            onSubmit={async (e) => {
              e.preventDefault();
              B(true);
              try {
                U(
                  await api(mode, {
                    ...Object.fromEntries(new FormData(e.currentTarget)),
                    role,
                  }),
                );
                M("");
              } catch (err) {
                E(String(err));
              } finally {
                B(false);
              }
            }}
          >
            <button
              type="button"
              aria-label={t("Close", "बंद करें", "बंद करा")}
              className="light close"
              onClick={() => open("")}
            >
              <X />
            </button>
            <h2>{mode === "login" ? login : register}</h2>
            {languages}
            {mode === "register" && (
              <label>
                {t("I am a", "मैं हूँ", "मी आहे")}
                <select value={role} onChange={(e) => R(e.target.value)}>
                  <option value="customer">{customer}</option>
                  <option value="tailor">{tailor}</option>
                </select>
              </label>
            )}
            <label>
              {t("Email", "ईमेल", "ईमेल")}
              <input required type="email" name="email" />
            </label>
            <label>
              {t(
                "Password (10+ characters)",
                "पासवर्ड (10+ अक्षर)",
                "पासवर्ड (10+ अक्षरे)",
              )}
              <input
                required
                type="password"
                minLength={10}
                maxLength={128}
                name="password"
              />
            </label>
            {error && (
              <p role="alert">
                {error.includes("409")
                  ? t(
                      "Email already registered",
                      "ईमेल पंजीकृत है",
                      "ईमेल नोंदणीकृत आहे",
                    )
                  : t(
                      "Check your details and connection",
                      "जानकारी और इंटरनेट जांचें",
                      "माहिती आणि इंटरनेट तपासा",
                    )}
              </p>
            )}
            <button disabled={busy}>
              {busy
                ? t("Please wait…", "कृपया प्रतीक्षा करें…", "कृपया थांबा…")
                : mode === "login"
                  ? login
                  : register}
            </button>
            <button
              type="button"
              className="light"
              onClick={() => open(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? register : login}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
