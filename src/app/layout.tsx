import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "DreamLens AI — See the world through sound",
    template: "%s · DreamLens AI",
  },
  description:
    "An AI-powered visual accessibility assistant. Capture a photo, hear a clear description in English or Hausa, and stay in control of your privacy.",
  applicationName: "DreamLens AI",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192" }],
  },
  appleWebApp: {
    capable: true,
    title: "DreamLens AI",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "DreamLens AI — See the world through sound",
    description:
      "Capture a photo and hear a clear AI description in English or Hausa. Built for people who are blind or have low vision.",
    type: "website",
    siteName: "DreamLens AI",
  },
  twitter: {
    card: "summary",
    title: "DreamLens AI — See the world through sound",
    description:
      "An accessible AI vision assistant with English and Hausa speech.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#050a14",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
