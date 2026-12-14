import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CashFlowProvider } from "@/context/CashFlowContext";
import { AppShell } from "@/components/AppShell";
import { PwaRegister } from "@/components/PwaRegister";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#132a23",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://cashflow-costcontrol.vercel.app"),
  title: "CashFlow | Cost Control & Monitoring Biaya Proyek Konstruksi",
  description:
    "Pantau RAB vs RAP di 8 pos biaya, pengeluaran harian, progres fisik mingguan Site Manager, rekap kas, sisa subkon, dan deteksi indikasi boncos dini.",
  applicationName: "CashFlow",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CashFlow",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://cashflow-costcontrol.vercel.app",
    siteName: "CashFlow",
    title: "CashFlow | Cost Control Proyek Konstruksi",
    description:
      "Pantau RAB vs RAP 8 pos biaya, pengeluaran harian, progres mingguan, rekap kas & subkon, serta deteksi indikasi boncos dini.",
    images: [
      {
        url: "/brand/og-banner.png",
        width: 1200,
        height: 630,
        alt: "CashFlow - Cost Control Proyek Konstruksi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CashFlow | Cost Control Proyek Konstruksi",
    description:
      "Pantau RAB vs RAP 8 pos biaya, pengeluaran harian, progres mingguan, dan deteksi boncos dini.",
    images: ["/brand/og-banner.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen bg-[#f6f7f5] text-[#132a23]">
        <CashFlowProvider>
          <AppShell>{children}</AppShell>
          <PwaRegister />
        </CashFlowProvider>
      </body>
    </html>
  );
}
