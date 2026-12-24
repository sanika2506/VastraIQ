import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import {
  Camera,
  ImagePlus,
  Undo2,
  X,
  CameraOff,
  RotateCcw,
  ScanLine,
  Check,
} from "lucide-react";
import { api, type T } from "./client";

export type ReferencePhoto = {
  jpeg: string;
  marks: { x: number; y: number }[];
  note: string;
};
export type PhotoProps = {
  photo: ReferencePhoto | null;
  setPhoto: (photo: ReferencePhoto | null) => void;
};

function encode(
  source: CanvasImageSource,
  width: number,
  height: number,
): ReferencePhoto {
  if (Math.min(width, height) < 16 || width * height > 48000000)
    throw Error("size");
  const scale = Math.min(1, 1280 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const jpeg = canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
  if (
    !jpeg ||
    jpeg.length > 2000000 ||
    Math.min(canvas.width, canvas.height) < 16
  )
    throw Error("size");
  return { jpeg, marks: [], note: "" };
}

function Photo({ photo, t }: { photo: ReferencePhoto; t: T }) {
  return (
    <>
      <Image
        unoptimized
        width={1280}
        height={1280}
        src={"data:image/jpeg;base64," + photo.jpeg}
        alt={t("Garment reference", "पोशाक की तस्वीर", "पोशाखाचा फोटो")}
      />
      {photo.marks.map(({ x, y }, i) => (
        <span
          className="photo-ring"
          key={i}
          style={{ left: x * 100 + "%", top: y * 100 + "%" }}
        />
      ))}
    </>
  );
}

function Capture({
  t,
  close,
  accept,
}: {
  t: T;
  close: () => void;
  accept: (p: ReferencePhoto) => void;
}) {
  const modal = useRef<HTMLDialogElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false),
    [error, fail] = useState(false);
  const [still, review] = useState<ReferencePhoto | null>(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (still) return;
    let active = true;
    const el = video.current!;
    let stream: MediaStream | undefined;
    function stop() {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
      el.srcObject = null;
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1600 },
          },
          audio: false,
        });
        if (!active) {
          stop();
          return;
        }
        el.srcObject = stream;
        await el.play();
        if (active) setReady(true);
      } catch {
        if (active) {
          fail(true);
          stop();
        }
      }
    }
    void start();
    const leave = () => {
      if (document.hidden) {
        stop();
        close();
      }
    };
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("pagehide", stop);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pagehide", stop);
    };
  }, [still, attempt, close]);
  function capture() {
    const el = video.current!;
    try {
      review(encode(el, el.videoWidth, el.videoHeight));
    } catch {
      fail(true);
      setReady(false);
      if (el.srcObject instanceof MediaStream)
        el.srcObject.getTracks().forEach((track) => track.stop());
    }
  }
  return (
    <dialog
      ref={modal}
      className="capture-modal"
      data-lenis-prevent=""
      aria-label={t("Camera", "कैमरा", "कॅमेरा")}
      onCancel={close}
    >
      <div className="photo-tools">
        <strong>{t("Capture a detail", "बारीकी दिखाएँ", "तपशील टिपा")}</strong>
        <button
          type="button"
          className="light"
          aria-label={t("Close", "बंद करें", "बंद करा")}
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {still ? (
        <div className="photo-frame">
          <Photo t={t} photo={still} />
        </div>
      ) : (
        <>
          <video ref={video} playsInline muted autoPlay hidden={error} />
          {!ready && (
            <p role="status">
              {error
                ? t(
                    "Camera unavailable. Close to choose a photo from your gallery.",
                    "कैमरा उपलब्ध नहीं है। बंद करके गैलरी से चित्र चुनें।",
                    "कॅमेरा उपलब्ध नाही. बंद करून गॅलरीतून फोटो निवडा.",
                  )
                : t(
                    "Waiting for camera access…",
                    "कैमरे की अनुमति का इंतज़ार…",
                    "कॅमेऱ्याच्या परवानगीची प्रतीक्षा…",
                  )}
            </p>
          )}
        </>
      )}
      <div className="photo-tools">
        {still || error ? (
          <button
            type="button"
            className="light"
            onClick={() => {
              setReady(false);
              fail(false);
              review(null);
              retry((n) => n + 1);
            }}
          >
            <RotateCcw size={17} />
            {t("Retake", "फिर लें", "पुन्हा घ्या")}
          </button>
        ) : (
          <button type="button" className="light" onClick={close}>
            <CameraOff size={17} />
            {t("Cancel", "रद्द करें", "रद्द करा")}
          </button>
        )}
        {still ? (
          <button type="button" onClick={() => accept(still)}>
            <Check size={17} />
            {t("Use photo", "यह चित्र चुनें", "फोटो वापरा")}
          </button>
        ) : (
          !error && (
            <button type="button" disabled={!ready} onClick={capture}>
              <Camera size={17} />
              {t("Capture", "फ़ोटो लें", "फोटो घ्या")}
            </button>
          )
        )}
      </div>
    </dialog>
  );
}

export function PhotoEditor({
  t,
  photo,
  setPhoto,
  active = true,
}: { t: T; active?: boolean } & PhotoProps) {
  const [camera, open] = useState(false),
    [error, fail] = useState(false),
    [busy, working] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const close = useCallback(() => open(false), []);
  const serial = useRef(0);
  useEffect(
    () => () => {
      serial.current++;
    },
    [],
  );
  async function upload(f: File) {
    const ticket = ++serial.current;
    working(true);
    fail(false);
    try {
      if (
        f.size > 16 * 1024 * 1024 ||
        !["image/jpeg", "image/png", "image/webp"].includes(f.type)
      )
        throw Error("format");
      const bitmap = await createImageBitmap(f);
      try {
        if (ticket === serial.current)
          setPhoto(encode(bitmap, bitmap.width, bitmap.height));
      } finally {
        bitmap.close();
      }
    } catch {
      if (ticket === serial.current) fail(true);
    } finally {
      if (ticket === serial.current) working(false);
    }
  }
  const hint = t(
    "Tap a detail to circle it. Use the arrow keys to move the last circle.",
    "गोला लगाने के लिए तस्वीर पर टैप करें। तीर बटन से उसे खिसकाएँ।",
    "गोल करण्यासाठी फोटोवर टॅप करा. बाणांनी गोल हलवा.",
  );
  return (
    <section className="photo-editor">
      <div className="photo-tools">
        <div>
          <strong>
            <ScanLine size={19} />
            {t("Reference photo", "संदर्भ फ़ोटो", "संदर्भ फोटो")}
          </strong>
          <p>
            {t(
              "Private on this page until you share it with a quote request.",
              "भाव माँगते समय साझा करने तक फ़ोटो इसी पेज पर निजी है।",
              "दर मागताना शेअर करेपर्यंत फोटो या पानावर खाजगी आहे.",
            )}
          </p>
        </div>
        <div className="photo-tools">
          <button type="button" disabled={busy} onClick={() => open(true)}>
            <Camera size={17} />
            {t("Camera", "कैमरा", "कॅमेरा")}
          </button>
          <button
            type="button"
            className="light"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            <ImagePlus size={17} />
            {t("Gallery", "गैलरी", "गॅलरी")}
          </button>
          <input
            type="file"
            hidden
            ref={file}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void upload(f);
            }}
          />
        </div>
      </div>
      {active && camera && (
        <Capture
          t={t}
          close={close}
          accept={(p) => {
            fail(false);
            setPhoto(p);
            open(false);
          }}
        />
      )}
      {error && (
        <p role="alert">
          {t(
            "Choose a smaller JPG, PNG or WebP up to 16 MB.",
            "16 MB तक की छोटी JPG, PNG या WebP फ़ाइल चुनें।",
            "16 MB पर्यंतची छोटी JPG, PNG किंवा WebP फाइल निवडा.",
          )}
        </p>
      )}
      {photo && (
        <div className="reference-layout">
          <button
            type="button"
            className="photo-frame"
            aria-label={hint}
            onClick={(e) => {
              if (photo.marks.length >= 6) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.detail ? (e.clientX - rect.left) / rect.width : 0.5,
                y = e.detail ? (e.clientY - rect.top) / rect.height : 0.5;
              setPhoto({ ...photo, marks: [...photo.marks, { x, y }] });
            }}
            onKeyDown={(e) => {
              if (!e.key.startsWith("Arrow") || !photo.marks.length) return;
              e.preventDefault();
              const shift = (n: number, d: number) =>
                Math.max(0, Math.min(1, n + d * 0.025));
              const marks = photo.marks.slice(),
                m = marks.at(-1)!;
              marks[marks.length - 1] = {
                x: shift(
                  m.x,
                  Number(e.key === "ArrowRight") -
                    Number(e.key === "ArrowLeft"),
                ),
                y: shift(
                  m.y,
                  Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"),
                ),
              };
              setPhoto({ ...photo, marks });
            }}
          >
            <Photo photo={photo} t={t} />
          </button>
          <div>
            <p aria-live="polite">
              {hint} ({photo.marks.length}/6)
            </p>
            <label>
              {t("Note for the tailor", "दर्जी के लिए निर्देश", "शिंप्यासाठी सूचना")}
              <textarea
                rows={2}
                maxLength={400}
                placeholder={t(
                  "Match this cuff…",
                  "ऐसी ही कफ़ लगाएँ…",
                  "अशीच कफ हवी…",
                )}
                value={photo.note}
                onChange={(e) => setPhoto({ ...photo, note: e.target.value })}
              />
            </label>
            <div className="photo-tools">
              <button
                type="button"
                className="light"
                disabled={!photo.marks.length}
                onClick={() =>
                  setPhoto({ ...photo, marks: photo.marks.slice(0, -1) })
                }
              >
                <Undo2 size={16} />
                {t("Undo", "पूर्ववत", "मागे")}
              </button>
              <button
                type="button"
                className="light"
                onClick={() => {
                  serial.current++;
                  working(false);
                  setPhoto(null);
                }}
              >
                <X size={16} />
                {t("Remove", "हटाएँ", "काढा")}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function OrderReference({ id, t }: { id: string; t: T }) {
  const [photo, show] = useState<ReferencePhoto | null>(null);
  const [state, set] = useState("");
  return (
    <section className="photo-editor">
      <button
        type="button"
        className="light"
        disabled={state === "loading"}
        aria-expanded={!!photo}
        onClick={async () => {
          if (photo) {
            show(null);
            return;
          }
          set("loading");
          try {
            show(await api("orders/" + id + "/reference"));
            set("");
          } catch {
            set("error");
          }
        }}
      >
        <Camera size={18} />
        {photo
          ? t("Hide reference", "चित्र छिपाएँ", "फोटो लपवा")
          : t("View reference photo", "संदर्भ फ़ोटो देखें", "संदर्भ फोटो पहा")}
      </button>
      {state === "error" && (
        <p role="alert">
          {t("Unable to load. Try again.", "फिर कोशिश करें।", "पुन्हा प्रयत्न करा.")}
        </p>
      )}
      {photo && (
        <div className="reference-layout">
          <div className="photo-frame">
            <Photo t={t} photo={photo} />
          </div>
          <p>{photo.note}</p>
        </div>
      )}
    </section>
  );
}
