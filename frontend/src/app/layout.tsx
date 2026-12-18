import "@fontsource/inter/400.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import "./shop-map.css";
import "./intro/intro.css";
import { boot } from "./intro/boot";
export const metadata = { title: "SilaiAI • VastraIQ" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
