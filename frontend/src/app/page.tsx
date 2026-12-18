"use client";
import { useState, useEffect } from "react";
import { Scissors, Languages, ArrowRight, X } from "lucide-react";
import { api, type T, type User } from "./client";
import Intro from "./intro/Intro";
import ReplayIntro from "./intro/ReplayIntro";
import Studio from "./studio";
import { invalidField } from "./labels";
export default function Home() {
  const [lang, L] = useState(0),
    [user, U] = useState<User | null>(null),
    [mode, M] = useState(""),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [role, R] = useState("customer");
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
  return (
    <>
      <header className={user ? undefined : "landing-header"}>
        <strong>
          <Scissors /> SilaiAI
        </strong>
        <Languages />
        {languages}
        {user ? (
          <button
            onClick={() =>
              api("logout", {})
                .then(() => U(null))
                .catch(() => E("offline"))
            }
          >
            {t("Sign out", "लॉग आउट", "लॉग आउट")}
          </button>
        ) : (
          <button
            onClick={() => {
              R("customer");
              open("login");
            }}
          >
            {login}
          </button>
        )}
      </header>
      <main className={user ? undefined : "landing"}>
        {!user ? (
          <section className="hero">
            <div className="hero-copy">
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
                <button
                  onClick={() => {
                    document.getElementById("find-tab")?.click();
                    requestAnimationFrame(() =>
                      document
                        .getElementById("shop-search")
                        ?.focus({ preventScroll: true }),
                    );
                  }}
                >
                  {t("Find a tailor", "दर्जी खोजें", "शिंपी शोधा")}
                  <ArrowRight size={18} />
                </button>
                <button
                  className="light"
                  onClick={() => {
                    R("tailor");
                    open("register");
                  }}
                >
                  {t(
                    "Become a tailor",
                    "दर्जी के तौर पर जुड़ें",
                    "शिंपी म्हणून सामील व्हा",
                  )}
                </button>
              </div>
              <ReplayIntro t={t} />
            </div>
            <Intro t={t} />
          </section>
        ) : (
          <div className="account-heading">
            <h2>
              {user.role === "customer" ? customer : tailor} · {user.email}
            </h2>
            <ReplayIntro t={t} />
          </div>
        )}
        {!mode && error && (
          <p role="alert">{t("Try again", "फिर कोशिश करें", "पुन्हा प्रयत्न करा")}</p>
        )}
        <Studio
          key={user?.email || "guest"}
          user={user}
          t={t}
          signIn={() => {
            R("customer");
            open("login");
          }}
        />
      </main>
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
