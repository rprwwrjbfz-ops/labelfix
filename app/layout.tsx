import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "LabelFix — Fix Shipping Labels for 4×6 Thermal Printers",
  description: "Crop any shipping-label PDF and download a print-ready 4×6 PDF. Free, private, and processed entirely in your browser.",
  openGraph: {
    title: "LabelFix — Fix Shipping Labels for 4×6 Thermal Printers",
    description: "Crop any shipping-label PDF and download a print-ready 4×6 PDF. Free, private, and processed entirely in your browser.",
    images: [{ url: "/og.png", width: 1729, height: 910, alt: "LabelFix — Fix shipping labels for 4×6 thermal printers" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "LabelFix — Fix Shipping Labels for 4×6 Thermal Printers",
    description: "Crop any shipping-label PDF and download a print-ready 4×6 PDF. Free and private.",
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
