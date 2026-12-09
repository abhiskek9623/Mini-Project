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
  title: "Email Forensics — Examination Desk",
  description:
    "Local academic prototype for raw email inspection, header/authentication review, static URL analysis, and explainable threat indicators.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-[var(--desk-bg)] text-[var(--desk-ink)] selection:bg-amber-200 selection:text-zinc-950 dark:selection:bg-amber-800 dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}
