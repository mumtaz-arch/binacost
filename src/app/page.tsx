"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LandingPage } from "@/components/LandingPage";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("preview") === "1") {
        router.replace("/dashboard");
      }
    } catch {
      // Ignore URL parse errors
    }
  }, [router]);

  return <LandingPage onEnterPreview={() => router.push("/dashboard")} />;
}
