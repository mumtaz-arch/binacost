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
  process.env.NEXT_PUBLIC_APP_URL ?? "https://binacost.web.id"
)
  .replace(/[^\x20-\x7E]/g, "")
  .trim()
  .replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "BinaCost | Aplikasi Cost Control Proyek Konstruksi (RAB vs RAP)",
    template: "%s | BinaCost",
  },
  description:
    "BinaCost membantu kontraktor Indonesia memantau RAB vs RAP di 8 pos biaya, mencatat pengeluaran harian, update progres fisik mingguan Site Manager, rekap kas & subkon, serta mendeteksi indikasi boncos lebih awal.",
  keywords: [
    "aplikasi cost control konstruksi",
    "monitoring biaya proyek konstruksi",
    "RAB vs RAP proyek",
    "deteksi boncos proyek konstruksi",
    "software kontraktor Indonesia",
    "pencatatan pengeluaran proyek bangunan",
    "laporan progres mingguan site manager",
    "rekap kas dan subkon konstruksi",
    "BinaCost",
  ],
  applicationName: "BinaCost",
  authors: [{ name: "BinaCost" }],
  creator: "BinaCost",
  publisher: "BinaCost",
  category: "construction technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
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
      "Pantau RAB vs RAP di 8 pos biaya, pengeluaran harian, progres mingguan Site Manager, dan deteksi indikasi boncos lebih awal.",
    images: [
      {
        url: `${appUrl}/brand/og-logo.png`,
        secureUrl: `${appUrl}/brand/og-logo.png`,
        width: 800,
        height: 800,
        type: "image/png",
        alt: "Logo BinaCost - Cost Control Proyek Konstruksi",
      },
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
      "Pantau RAB vs RAP 8 pos biaya, pengeluaran harian, progres mingguan, dan deteksi boncos lebih awal.",
    images: [`${appUrl}/brand/og-banner.png`],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${appUrl}/#organization`,
      name: "BinaCost",
      url: appUrl,
      logo: `${appUrl}/brand/og-logo.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${appUrl}/#website`,
      url: appUrl,
      name: "BinaCost",
      inLanguage: "id-ID",
      publisher: { "@id": `${appUrl}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${appUrl}/#software`,
      name: "BinaCost",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android, iOS (PWA)",
      inLanguage: "id-ID",
      url: appUrl,
      description:
        "Aplikasi web cost control proyek konstruksi untuk memantau RAB vs RAP di 8 pos biaya, pengeluaran harian, progres mingguan Site Manager, rekap kas dan subkon, serta deteksi indikasi boncos dini.",
      featureList: [
        "Kontrol 8 Pos Biaya RAB vs RAP",
        "Deteksi Indikasi Boncos Dini (Progres Fisik vs Serapan RAP)",
        "Buku Pengeluaran Harian & Import Template Excel (.xlsx)",
        "Update Progres Fisik Mingguan Site Manager dengan Foto Privat",
        "Rekap Arus Kas & Sisa Kewajiban Subkon / Mandor",
        "Export Laporan Excel (.xlsx) dan Cetak PDF A4 Landscape",
        "Role-Based Access Control (Owner, Admin Proyek, Site Manager, Custom Role)",
      ],
      publisher: { "@id": `${appUrl}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen bg-[#f6f7f5] text-[#132a23]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CashFlowProvider>
          <AppShell>{children}</AppShell>
          <PwaRegister />
        </CashFlowProvider>
      </body>
    </html>
  );
}
