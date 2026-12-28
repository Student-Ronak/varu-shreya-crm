import type { Metadata } from "next";

import "./globals.css";
import "./style.css";

import Header from "@/components/Header";
import Footer from "@/components/Footer";

import { WebsiteDetailsProvider } from "@/context/WebsiteDetailsContext";

export const metadata: Metadata = {
  title: "Varu Shreya | Tours, Cabs, Hotels & Holidays",
  description: "Explore India with Varu Shreya Tours & Travels",

  icons: {
    icon: "/images/varu-shreya-logo.webp",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <WebsiteDetailsProvider>
          <Header />
          {children}
          <Footer />
        </WebsiteDetailsProvider>
      </body>
    </html>
  );
}
