import "@fontsource/inter/400.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "./style.css";
export const metadata = { title: "SilaiAI • VastraIQ" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
