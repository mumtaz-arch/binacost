import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CashFlowProvider } from "@/context/CashFlowContext";
import { AppShell } from "@/components/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CashFlow | Cost Control & Monitoring Biaya Proyek Konstruksi",
  description:
    "Pantau RAB vs RAP, pengeluaran harian di 8 pos biaya, progres fisik mingguan, rekap kas, sisa subkon, dan deteksi indikasi boncos dini secara rapi.",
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
        </CashFlowProvider>
      </body>
    </html>
  );
}
