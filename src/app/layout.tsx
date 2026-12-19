import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "bootstrap/dist/css/bootstrap.min.css";
import AuthProvider from "@/features/auth/components/AuthProvider";
import QueryProvider from "@/app/QueryProvider";
import StoreProvider from "@/app/StoreProvider";
import ToastProvider from "@/components/common/ToastProvider";
import ConfirmationProvider from "@/components/common/ConfirmationProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Itinerary System",
  description: "Plan and manage your travel itineraries",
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
        <StoreProvider>
          <QueryProvider>
            <ConfirmationProvider>
              <ToastProvider>
                <AuthProvider>{children}</AuthProvider>
              </ToastProvider>
            </ConfirmationProvider>
          </QueryProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
