"use client";
import { useState, useEffect } from "react";
import { Scissors, Languages, ArrowRight, X } from "lucide-react";
import { api, type T, type User } from "./client";
import Intro from "./intro/Intro";
import Studio from "./studio";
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
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("language");
    } catch {
      /* Private storage can be unavailable. */
    }
    queueMicrotask(() => (saved ? language(Number(saved)) : M("language")));
    api("me")
      .then(U)
      .catch(() => {});
  }, []);
  const login = t("Sign in", "लॉग इन", "लॉग इन"),
    register = t("Create account", "खाता बनाएं", "खाते तयार करा"),
    customer = t("Customer", "ग्राहक", "ग्राहक"),
    tailor = t("Tailor", "दर्जी", "शिंपी");
  const languages = (
    <select
      aria-label="Language"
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
      <Intro t={t} />
      <header>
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
          <button onClick={() => open("login")}>{login}</button>
        )}
      </header>
      <main>
        {!user ? (
          <section className="hero">
            <div>
              <small>
                ✦　{t("Made to measure", "आपके माप से", "तुमच्या मापानुसार")}
              </small>
              <h1>
                {t("Your imagination.", "आपकी कल्पना।", "तुमची कल्पना.")}
                <br />
                {t("Your measurements.", "आपका माप।", "तुमची मापे.")}
                <br />
                <em>
                  {t(
                    "Your perfect outfit.",
                    "आपकी खास पोशाक।",
                    "तुमचा खास पोशाख.",
                  )}
                </em>
              </h1>
              <p>
                {t(
                  "Discover local tailors, design personalized outfits and manage your stitching orders in your own language.",
                  "स्थानीय दर्जी खोजें, कपड़े डिज़ाइन करें और अपनी भाषा में ऑर्डर संभालें।",
                  "जवळचे शिंपी शोधा, कपडे डिझाइन करा आणि आपल्या भाषेत ऑर्डर सांभाळा.",
                )}
              </p>
              <button
                onClick={() => {
                  R("customer");
                  open("register");
                }}
              >
                {register}
                <ArrowRight size={18} />
              </button>{" "}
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
            <div className="art" />
          </section>
        ) : (
          <h2>
            {user.role === "customer" ? customer : tailor} · {user.email}
          </h2>
        )}
        {!mode && error && (
          <p role="alert">{t("Try again", "फिर कोशिश करें", "पुन्हा प्रयत्न करा")}</p>
        )}
        <Studio
          key={user?.email || "guest"}
          user={user}
          t={t}
          signIn={() => open("login")}
        />
      </main>
      {mode && (
        <div className="shade">
          <form
            role="dialog"
            onSubmit={async (e) => {
              e.preventDefault();
              if (mode === "language") {
                language(lang);
                M("");
                return;
              }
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
            {mode === "language" ? (
              <>
                <h2>Choose your language</h2>
                {["English", "हिन्दी", "मराठी"].map((v, i) => (
                  <button
                    type="button"
                    className="light"
                    key={v}
                    onClick={() => {
                      language(i);
                      M("");
                    }}
                  >
                    {v}
                  </button>
                ))}
              </>
            ) : (
              <>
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
                  {busy ? "…" : mode === "login" ? login : register}
                </button>
                <button
                  type="button"
                  className="light"
                  onClick={() => open(mode === "login" ? "register" : "login")}
                >
                  {mode === "login" ? register : login}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
