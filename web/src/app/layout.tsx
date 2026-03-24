import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ServiceWorkerRegister from "../components/pwa/ServiceWorkerRegister";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "选了吗 (DecideAI)",
  description: "拒绝感性纠结：用加权数学模型做理性决策。",
  manifest: "/manifest.json",
  icons: {
    apple: "/apple-touch-icon.svg",
  },
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0C" },
    { color: "#0A0A0C" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased text-slate-200`}
      >
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
