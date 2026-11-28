import type { Metadata, Viewport } from "next";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Waiter — Intelligent Restaurant Service Companion",
  description:
    "Discover trending dishes, personalize customer orders, and deliver exceptional dining experiences for modern restaurant teams.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f0e0d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body className="min-h-dvh bg-charcoal-950 font-sans text-cream-100 antialiased">
        <MotionConfig reducedMotion="user">
          <ThemeProvider>
            <AuthProvider>{children}</AuthProvider>
          </ThemeProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
