import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { FoodLogProvider } from "@/contexts/FoodLogContext";
import { GamificationProvider } from "@/contexts/GamificationContext";
import { SpeedInsights } from '@vercel/speed-insights/next';
import { PWARegister } from "@/components/PWARegister";
import { InstallPrompt } from "@/components/InstallPrompt";
import { LayoutProvider } from "@/components/layout/LayoutManager";
import { PwaProvider } from "@/contexts/PwaContext";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Milog - AI-Powered Nutrition",
  description: "Track your meals with AI-powered nutrition detection. Log food, analyze macros, and reach your student health goals.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Milog",
  },
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#11131e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Outfit:wght@100..900&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        <script src="https://accounts.google.com/gsi/client" async defer></script>
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
          <PwaProvider>
            <GamificationProvider>
              <FoodLogProvider>
                <LayoutProvider>
                  {children}
                  <InstallPrompt />
                  <PWARegister />
                  <SpeedInsights />
                </LayoutProvider>
              </FoodLogProvider>
            </GamificationProvider>
          </PwaProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
