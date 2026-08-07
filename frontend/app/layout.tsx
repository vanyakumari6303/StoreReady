import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/auth-provider";
import { ThemeProvider } from "@/themes/ThemeProvider";
import QueryProvider from "@/providers/QueryProvider";
import { ToastProvider } from "@/components/ui/Toast";
import PwaInitializer from "@/components/PwaInitializer";

import { GoogleOAuthProvider } from "@react-oauth/google";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StoreReady — Launch Your Store in 10 Minutes",
  description:
    "StoreReady is a multi-tenant eCommerce Store Builder. Launch an online store with preloaded catalogues and category-specific storefront templates.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <PwaInitializer />
        <QueryProvider>
          <ThemeProvider>
            <AuthProvider>
              <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
                <ToastProvider>{children}</ToastProvider>
              </GoogleOAuthProvider>
            </AuthProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
