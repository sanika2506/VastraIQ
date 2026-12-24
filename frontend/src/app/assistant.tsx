import { useRef, useState, useEffect } from "react";
import { MessagesSquare, Send, RotateCcw, X, Scissors } from "lucide-react";
import type { T, User } from "./client";
import type { Shop } from "./studio";
import { cityIn, interpret, matchShops, normalize } from "./matching";
import { garmentLabel } from "./labels";
import { ShopFacts } from "./comparison";
import WorkSummary, { type Topic } from "./work-summary";

type Props = {
  user: User | null;
  shops: Shop[];
  loading: string;
  t: T;
  quote: (s: Shop) => void;
  visit: (tab: number, id?: string) => void;
  search: (query: string, price: string) => void;
  design: (garment: string, notes: string) => void;
};
type Filters = { city: string; garment: string; price: string };
const empty = { city: "", garment: "", price: "" };
type Reply = {
  text: string;
  answer: string;
  work?: Topic;
  find?: boolean;
  guide?: boolean;
  style?: boolean;
};
export default function Assistant({
  user,
  shops,
  t,
  quote,
  visit,
  search,
  design,
  loading,
}: Props) {
  const tailor = user?.role === "tailor";
  const dialog = useRef<HTMLDialogElement>(null);
  const last = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [messages, setMessages] = useState<Reply[]>([]);
  const [draft, type] = useState("");
  const [filters, setFilters] = useState(empty);
  const [visible, show] = useState(false);
  const current = messages.at(-1);
  const title = t("Vastra Assistant", "वस्त्र सहायक", "वस्त्र सहाय्यक");
  const query = [filters.city, filters.garment].filter(Boolean).join(" ");
  const matches =
    visible && current?.find ? matchShops(shops, query, filters.price) : [];
  const prompts = tailor
    ? [
        t("Today’s priorities", "आज के काम", "आजची कामे"),
        t("Pending quotes", "बाकी भाव", "प्रलंबित दर"),
        t("Fabric stock", "कपड़े का स्टॉक", "कापडाचा साठा"),
        t("All orders", "सभी ऑर्डर", "सर्व ऑर्डर"),
      ]
    : [
        t("Pune kurti under ₹1,500", "पुणे कुर्ती ₹१,५००", "पुणे कुर्ती ₹१,५००"),
        t("Fabric advice", "कपड़े की सलाह", "कापडाचा सल्ला"),
        t("Fit guide", "माप की गाइड", "माप मार्गदर्शक"),
        ...(user ? [t("My orders", "मेरे ऑर्डर", "माझे ऑर्डर")] : []),
      ];
  useEffect(() => {
    if (visible && current) last.current?.scrollIntoView({ block: "start" });
  }, [current, visible]);
  function close() {
    dialog.current?.close();
  }
  function reset() {
    setMessages([]);
    setFilters(empty);
    type("");
    input.current?.focus();
  }
  function ask(value: string) {
    const text = value.trim();
    if (!text) return;
    type("");
    const raw = normalize(text);
    function reply(answer: string, options: Partial<Reply> = {}) {
      setMessages((rows) => [...rows.slice(-15), { text, answer, ...options }]);
    }
    if (/^(reset|clear|start over|फिर से|पुन्हा)$/.test(raw)) return reset();
    if (tailor && /stock|inventory|स्टॉक|साठा|साठ्यात/.test(raw))
      return reply(
        t(
          "Fabric on hand by shop",
          "दुकान के अनुसार उपलब्ध कपड़ा",
          "दुकानानुसार उपलब्ध कापड",
        ),
        { work: "stock" },
      );
    if (tailor && /today|attention|priorit|appointment|आज|भेट|अपॉइंटमेंट/.test(raw))
      return reply(
        t(
          "Pending quotes and today’s appointments",
          "बाकी भाव और आज की मुलाकातें",
          "प्रलंबित दर आणि आजच्या भेटी",
        ),
        { work: "today" },
      );
    if (tailor && /quot|pending|भाव|दर|कोट/.test(raw))
      return reply(
        t("Waiting for a quote", "भाव की प्रतीक्षा में", "दराच्या प्रतीक्षेत"),
        { work: "quotes" },
      );
    if (/orders?|tracking|track|status|ऑर्डर|स्थिती|स्थिति/.test(raw))
      return user
        ? reply(
            t(
              "Select an order for its next step.",
              "अगला कदम देखने के लिए ऑर्डर चुनें।",
              "पुढील पायरीसाठी ऑर्डर निवडा.",
            ),
            { work: "orders" },
          )
        : reply(
            t(
              "Sign in to track private orders.",
              "ऑर्डर के लिए लॉग इन करें।",
              "ऑर्डरसाठी लॉग इन करा.",
            ),
          );
    if (tailor)
      return reply(
        t(
          "Ask about quotes, appointments, orders or stock.",
          "भाव, मुलाकात, ऑर्डर या स्टॉक पूछें।",
          "दर, भेटी, ऑर्डर किंवा साठा विचारा.",
        ),
      );
    if (/measure|fit guide|माप/.test(raw))
      return reply(
        t(
          "Open the illustrated guide. Keep your measurements out of chat.",
          "चित्र वाली गाइड देखें। माप चैट में न लिखें।",
          "चित्रांसह मार्गदर्शक पहा. मापे चॅटमध्ये लिहू नका.",
        ),
        { guide: true },
      );
    const { garment, price } = interpret(raw);
    const city = cityIn(raw, shops);
    const style = /fabric|style|advice|कपड़े|कापड|सलाह|सल्ला/.test(raw);
    if (
      !city &&
      !garment &&
      !price &&
      !style &&
      !/tailor|shop|design|quote|book|दर्जी|शिंपी|दुकान/.test(raw)
    )
      return reply(
        t(
          "Try a garment, listed city or budget. You can change one detail at a time.",
          "परिधान, शहर या बजट लिखें। एक बार में एक जानकारी बदल सकते हैं।",
          "पोशाख, शहर किंवा बजेट लिहा. एकावेळी एक तपशील बदलू शकता.",
        ),
      );
    const next = {
      city: city ?? filters.city,
      price: price || filters.price,
      garment: garment || filters.garment,
    };
    setFilters(next);
    if (style)
      return reply(
        t(
          "For daily wear, try breathable cotton and a relaxed fit. For a festive drape, try silk with a lining. Preview the neckline and sleeves in Designs.",
          "रोज़ के लिए ढीली सूती पोशाक और त्योहार के लिए अस्तर वाला रेशम आज़माएँ। डिज़ाइन में गला और आस्तीन देखें।",
          "रोजच्या वापरासाठी सैल सुती पोशाख आणि सणासाठी अस्तरासह रेशीम वापरून पहा. डिझाइनमध्ये गळा आणि बाह्या पाहा.",
        ),
        { style: true },
      );
    reply(
      !next.garment
        ? t(
            "Which garment would you like?",
            "कौन सा परिधान चाहिए?",
            "कोणता पोशाख हवा?",
          )
        : !next.city
          ? t(
              "Which city? Here are matches across all cities.",
              "कौन सा शहर? अभी सभी शहर दिख रहे हैं।",
              "कोणते शहर? सध्या सर्व शहरे दिसत आहेत.",
            )
          : !next.price
            ? t(
                "What’s your budget? These are starting prices.",
                "आपका बजट क्या है? ये शुरुआती कीमतें हैं।",
                "बजेट किती आहे? हे सुरुवातीचे दर आहेत.",
              )
            : t(
                "Here’s your shortlist by service, city and starting price.",
                "सेवा, शहर और शुरुआती कीमत के अनुसार सूची।",
                "सेवा, शहर आणि सुरुवातीच्या दरानुसार यादी.",
              ),
      { find: true },
    );
  }
  const preview = (
    <button
      className="light"
      onClick={() => {
        close();
        design(filters.garment, garmentLabel(filters.garment, t));
      }}
    >
      {t("Preview design", "डिज़ाइन देखें", "डिझाइन पहा")}
    </button>
  );
  return (
    <>
      <button
        className="assist-launch"
        aria-label={title}
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          show(true);
          input.current?.focus();
        }}
      >
        <MessagesSquare size={21} />
        <span>{t("Ask Vastra", "वस्त्र से पूछें", "वस्त्रला विचारा")}</span>
      </button>
      <dialog
        className="assistant"
        ref={dialog}
        aria-label={title}
        onClose={() => show(false)}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="chat-shell">
          <div className="chat-top">
            <Scissors size={21} />
            <h2>{title}</h2>
            <button
              aria-label={t("Start over", "फिर से शुरू करें", "पुन्हा सुरू करा")}
              onClick={reset}
            >
              <RotateCcw size={18} />
            </button>
            <button aria-label={t("Close", "बंद करें", "बंद करा")} onClick={close}>
              <X size={20} />
            </button>
          </div>
          <div className="conversation" aria-live="polite">
            <p className="bubble">
              {tailor
                ? t(
                    "What needs your attention? Check your queue or fabric stock.",
                    "आज क्या देखना है? काम और स्टॉक जाँचें।",
                    "आज काय पाहूया? कामे किंवा साठा तपासा.",
                  )
                : t(
                    "What would you like stitched? Tell me the garment, city or budget.",
                    "क्या सिलवाना है? परिधान, शहर या बजट बताइए।",
                    "काय शिवायचे आहे? पोशाख, शहर किंवा बजेट सांगा.",
                  )}
            </p>
            {messages.map((m, i) => (
              <div key={i} ref={m === current ? last : null}>
                <p className="bubble mine">{m.text}</p>
                <p className="bubble">{m.answer}</p>
              </div>
            ))}
            {current?.guide && (
              <button
                onClick={() => {
                  close();
                  visit(2);
                }}
              >
                {t("Open measurements", "माप देखें", "मापे पहा")}
              </button>
            )}
            {current?.style && preview}
            {visible && current?.work && (
              <WorkSummary
                key={current.text + messages.length}
                topic={current.work}
                t={t}
                shops={shops}
                open={(id) => {
                  close();
                  visit(3, id);
                }}
              />
            )}
            {current?.find && (
              <>
                <div className="chat-pills">
                  {(Object.keys(filters) as (keyof Filters)[]).map(
                    (k) =>
                      filters[k] && (
                        <button
                          key={k}
                          onClick={() => {
                            setFilters({ ...filters, [k]: "" });
                          }}
                        >
                          {k === "price"
                            ? "≤ ₹" + filters[k]
                            : garmentLabel(filters[k], t)}{" "}
                          ×
                        </button>
                      ),
                  )}
                </div>
                {loading ? (
                  <p>
                    {loading === "loading"
                      ? t(
                          "Loading shops…",
                          "दुकानें लोड हो रही हैं…",
                          "दुकाने लोड होत आहेत…",
                        )
                      : t(
                          "Shop list unavailable.",
                          "सूची उपलब्ध नहीं।",
                          "यादी उपलब्ध नाही.",
                        )}
                  </p>
                ) : matches.length ? (
                  matches.slice(0, 3).map((s) => (
                    <div className="match-card" key={s.id}>
                      <ShopFacts shop={s} t={t} />
                      <button
                        onClick={() => {
                          close();
                          quote(s);
                        }}
                      >
                        {t("Request quote", "भाव पूछें", "दर विचारा")}
                      </button>
                    </div>
                  ))
                ) : (
                  <p>
                    {t(
                      "No matches. Remove a filter or change your budget.",
                      "कोई मेल नहीं। फ़िल्टर हटाएँ या बजट बदलें।",
                      "पर्याय सापडले नाहीत. फिल्टर काढा किंवा बजेट बदला.",
                    )}
                  </p>
                )}
                <div className="chat-pills">
                  <button
                    onClick={() => {
                      close();
                      search(query, filters.price);
                    }}
                  >
                    {t("View directory", "सूची देखें", "यादी पहा")}
                  </button>
                  {preview}
                </div>
              </>
            )}
          </div>
          <div className="chat-pills prompts">
            {(current?.find ? prompts.slice(1) : prompts).map((p) => (
              <button key={p} onClick={() => ask(p)}>
                {p}
              </button>
            ))}
          </div>
          <form
            className="compose"
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
            }}
          >
            <input
              aria-label={t("Message", "संदेश", "संदेश")}
              ref={input}
              maxLength={400}
              placeholder={t(
                "Ask about tailoring…",
                "सिलाई के बारे में पूछें…",
                "शिलाईबद्दल विचारा…",
              )}
              value={draft}
              onChange={(e) => type(e.target.value)}
            />
            <button
              disabled={!draft.trim()}
              aria-label={t("Send", "भेजें", "पाठवा")}
            >
              <Send size={19} />
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
