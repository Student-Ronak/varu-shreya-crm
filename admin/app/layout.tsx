import type { Metadata } from "next";
import "./globals.css";
import "@/styles/custom.css";
import { AuthProvider } from "@/context/AuthContext";
export const metadata: Metadata = {
  title: "Varu Shreya | Admin CRM",
  description: "Varu Shreya Travel Management CRM",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
