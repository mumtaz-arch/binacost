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

const appUrl = (
  process.env.NEXT_PUBLIC_APP_URL ?? "https://binacost.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "BinaCost | Cost Control Proyek Konstruksi",
    template: "%s | BinaCost",
  },
  description:
    "Cost Control Proyek Konstruksi: Pantau RAB vs RAP di 8 pos biaya, pengeluaran harian, progres mingguan Site Manager, rekap kas & subkon, serta deteksi boncos lebih awal.",
  applicationName: "BinaCost",
  alternates: {
    canonical: "/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BinaCost",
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
    url: appUrl,
    siteName: "BinaCost",
    title: "BinaCost | Cost Control Proyek Konstruksi",
    description:
      "Cost Control Proyek Konstruksi: Pantau RAB vs RAP & Deteksi Boncos Lebih Awal.",
    images: [
      {
        url: `${appUrl}/brand/og-banner.png`,
        secureUrl: `${appUrl}/brand/og-banner.png`,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "BinaCost - Cost Control Proyek Konstruksi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BinaCost | Cost Control Proyek Konstruksi",
    description:
      "Cost Control Proyek Konstruksi: Pantau RAB vs RAP & Deteksi Boncos Lebih Awal.",
    images: [`${appUrl}/brand/og-banner.png`],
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
