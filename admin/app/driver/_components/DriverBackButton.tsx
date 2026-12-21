"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

type Props = { fallback?: string; label?: string };

export default function DriverBackButton({ fallback = "/driver/dashboard", label = "Back" }: Props) {
  const router = useRouter();

  function goBack() {
    // Navigate back when the browser has same-origin history; otherwise use a safe Driver page.
    // Referrer may be blank on client navigation, but Next.js stores history state for app navigation.
    const previousIsLocal = (() => {
      try { return !!document.referrer && new URL(document.referrer).origin === window.location.origin; }
      catch { return false; }
    })();
    const nextHistory = window.history.state as { __NA?: boolean; idx?: number } | null;
    if (window.history.length > 1 && (previousIsLocal || nextHistory?.__NA === true && typeof nextHistory.idx === "number" && nextHistory.idx > 0)) {
      router.back();
    } else {
      router.push(fallback);
    }
  }

  return (
    <button className="vdp-back-button" type="button" onClick={goBack} aria-label={label}>
      <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
