"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "cashflow_pwa_install_dismissed";

export function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.localStorage.getItem(DISMISS_KEY) === "1") {
      setDismissed(true);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in unsupported environments
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 max-w-xs rounded-xl bg-white text-[#132a23] p-3.5 shadow-lg border border-[#d6dbd4] flex items-center gap-3 print:hidden">
      <Image
        src="/icons/icon-192x192.png"
        alt="Ikon CashFlow"
        width={36}
        height={36}
        className="rounded-lg shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold leading-tight">Install Aplikasi CashFlow</div>
        <div className="text-[11px] text-[#52605b] mt-0.5">
          Akses cepat dari layar utama HP/laptop.
        </div>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] text-white px-2.5 py-1.5 text-xs font-bold hover:bg-[#0d625c] shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Tutup banner install"
        className="p-1 rounded text-[#52605b] hover:text-[#132a23]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
