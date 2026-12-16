import { useState } from "react";
import type { T } from "./client";
type Answer = {
  predicted_class: string | null;
  classes: string[];
  confidence: number;
  pilot: boolean;
  model_version: string;
};
export default function Fabric({ t }: { t: T }) {
  const [file, F] = useState<File>(),
    [result, R] = useState<Answer>(),
    [status, S] = useState("");
  return (
    <details>
      <summary>
        {t(
          "Identify fabric · experimental",
          "कपड़ा पहचानें · प्रयोग",
          "कापड ओळखा · प्रयोग",
        )}
      </summary>
      <p>
        {t(
          "Only for denim or wool. A photo cannot verify composition. Confirm the material below.",
          "केवल डेनिम या ऊन। फ़ोटो से पुष्टि नहीं होती। नीचे कपड़ा लिखें।",
          "फक्त डेनिम किंवा लोकर. फोटोवरून खात्री होत नाही. खाली कापड लिहा.",
        )}
      </p>
      <label>
        JPEG / PNG · 3 MB
        <input
          type="file"
          accept="image/png,image/jpeg"
          onChange={(e) => {
            F(e.target.files?.[0]);
            S("");
            R(undefined);
          }}
          disabled={status === "loading"}
        />
      </label>
      <button
        type="button"
        disabled={!file || status === "loading"}
        onClick={async () => {
          if (!file) return;
          S("loading");
          R(undefined);
          try {
            if (file.size > 3000000) throw Error();
            const response = await fetch("/api/v1/ai/fabric-classify", {
              method: "POST",
              body: file,
              headers: { "X-Silai": "1" },
            });
            if (!response.ok) throw Error();
            R(await response.json());
            S("");
          } catch {
            S("failed");
          }
        }}
      >
        {status === "loading"
          ? "…"
          : t("Upload and check", "अपलोड और जांचें", "अपलोड व तपासा")}
      </button>
      {status === "failed" && (
        <p role="alert">
          {t(
            "Check photo size or enter fabric manually. The classifier may be offline.",
            "फ़ाइल का आकार जांचें या कपड़ा नीचे लिखें।",
            "फोटोचा आकार तपासा किंवा कापड खाली लिहा.",
          )}
        </p>
      )}
      {result && (
        <p role="status">
          {result.predicted_class || t("Uncertain", "अनिश्चित", "अनिश्चित")} ·{" "}
          {(result.confidence * 100).toFixed(1)}% · {result.classes.join(" / ")}{" "}
          · #{result.model_version.slice(0, 8)}
        </p>
      )}
    </details>
  );
}
