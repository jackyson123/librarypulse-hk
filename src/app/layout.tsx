import type { Metadata, Viewport } from "next";
import { Playfair_Display } from "next/font/google";
import "./globals.css";

const display = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LibraryPulse HK · 香港公共圖書館實況通",
  description:
    "Live workstation and seat availability across Hong Kong Public Libraries, straight from the LCSD open API. 全港 18 區公共圖書館即時座位實況。",
  applicationName: "LibraryPulse HK",
  keywords: ["香港公共圖書館", "座位", "電腦", "康文署", "HKPL", "library availability", "Hong Kong"],
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "LibraryPulse HK · 香港公共圖書館實況通",
    description: "全港公共圖書館即時座位同電腦空位，一頁睇齊。",
    type: "website",
    locale: "zh_HK",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F2E9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK" className={display.variable}>
      <body>{children}</body>
    </html>
  );
}
