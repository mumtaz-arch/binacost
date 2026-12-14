"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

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

  return (
    <div className="fixed bottom-20 lg:bottom-6 left-4 z-40 max-w-xs rounded-xl bg-[#132a23] text-white p-3.5 shadow-lg border border-emerald-500/30 flex items-center gap-3">
      <Image
        src="/icons/icon-192x192.png"
        alt="Ikon CashFlow"
        width={36}
        height={36}
        className="rounded-lg shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold leading-tight">Install Aplikasi CashFlow</div>
        <div className="text-[11px] text-emerald-200/80 mt-0.5">
          Akses cepat langsung dari layar utama HP/laptop.
        </div>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 text-[#0c1f1a] px-2.5 py-1.5 text-xs font-bold hover:bg-emerald-400 shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Tutup banner install"
        className="p-1 rounded text-emerald-200/80 hover:text-white"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
