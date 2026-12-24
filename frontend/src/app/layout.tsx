import "@fontsource/inter/400.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "leaflet/dist/leaflet.css";
import "lenis/dist/lenis.css";
import "./style.css";
import "./shop-map.css";
import "./intro/intro.css";
import "./atelier.css";
import "./design-desk.css";
import "./glass.css";
import "./intro/runway.css";
export const metadata = {
  title: "VastraIQ",
  icons: { icon: { url: "/favicon.png", type: "image/png", sizes: "64x64" } },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
