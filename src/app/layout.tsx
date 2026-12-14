import type { Metadata, Viewport } from "next";
import { Cinzel_Decorative, Cormorant_Garamond, EB_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel_Decorative({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "E Labs: The Chamber of Innovation",
  description:
    "Four Houses. Infinite Possibilities. One E Labs. Recruitment is open for Software, Hardware, Creativity and Outreach.",
  openGraph: {
    title: "E Labs: The Chamber of Innovation",
    description: "Magic is merely technology waiting to be discovered.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#080B09",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${cormorant.variable} ${garamond.variable} ${inter.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
