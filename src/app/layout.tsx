import type { Metadata } from "next";
import { Anton, Barlow, Instrument_Serif } from "next/font/google";
import "./globals.css";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BRAND_URL,
} from "@config/brand";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const barlow = Barlow({
  variable: "--font-barlow",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif-accent",
  weight: "400",
  style: "italic",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(BRAND_URL),
  title: {
    default: `${BRAND_NAME} | Cinematic car videos for dealers`,
    template: `%s | ${BRAND_NAME}`,
  },
  description: BRAND_TAGLINE,
  keywords: [
    "car dealer video",
    "car walkaround video",
    "used car listing video",
    "car video maker for dealers",
    "vehicle video for socials",
    "dealership video tool",
    "AI car video Australia",
  ],
  openGraph: {
    title: `${BRAND_NAME} | Cinematic car videos for dealers`,
    description: BRAND_TAGLINE,
    url: BRAND_URL,
    siteName: BRAND_NAME,
    images: [{ url: "/og.png", width: 1200, height: 630 }],
    locale: "en_AU",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-AU"
      className={`${anton.variable} ${barlow.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
