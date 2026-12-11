"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";

const KEY = "lvx-analytics-consent";

/** Loads Google Analytics only after the visitor accepts. Renders nothing if GA is not configured. */
export function AnalyticsConsent({ measurementId }: { measurementId: string }) {
  const [choice, setChoice] = useState<"accepted" | "declined" | "unset" | null>(null);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      /* storage unavailable */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(stored === "accepted" || stored === "declined" ? stored : "unset");
  }, []);

  function save(value: "accepted" | "declined") {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* ignore */
    }
    setChoice(value);
  }

  if (!measurementId || choice === null) return null;
  return (
    <>
      {choice === "accepted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${measurementId}',{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {choice === "unset" && (
        <div role="dialog" aria-label="Cookie preferences" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl border border-line bg-white p-5 shadow-2xl sm:bottom-6">
          <p className="text-sm leading-relaxed text-ink-soft">
            We use analytics cookies to understand how the site is used and improve it. They are only set if you accept. See our{" "}
            <Link href="/cookie-policy" className="font-medium text-electric-600 underline underline-offset-2">
              Cookie Policy
            </Link>
            .
          </p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => save("accepted")} className="h-10 rounded-lg bg-electric-600 px-4 text-sm font-semibold text-white hover:bg-electric-700">
              Accept
            </button>
            <button onClick={() => save("declined")} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:border-electric">
              Decline
            </button>
          </div>
        </div>
      )}
    </>
  );
}
