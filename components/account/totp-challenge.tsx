"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { inputCls } from "@/components/ui/form";

/** Second step of sign-in for accounts with two-factor enabled. */
export function TotpChallenge({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const c = code.trim();
    const { error: err } = backup ? await authClient.twoFactor.verifyBackupCode({ code: c }) : await authClient.twoFactor.verifyTotp({ code: c });
    setPending(false);
    if (err) return setError(err.status === 429 ? "Too many attempts. Please wait a few minutes." : "That code is not valid.");
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-ink-soft">{backup ? "Enter one of your backup codes." : "Enter the 6-digit code from your authenticator app."}</p>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <input value={code} onChange={(e) => setCode(e.target.value)} inputMode={backup ? "text" : "numeric"} autoComplete="one-time-code" autoFocus required aria-label="Verification code" className={inputCls} />
      <button disabled={pending} className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-electric-600 font-semibold text-white hover:bg-electric-700 disabled:opacity-60">{pending ? "Checking…" : "Verify"}</button>
      <button type="button" onClick={() => { setBackup(!backup); setCode(""); setError(""); }} className="text-sm font-medium text-electric-700 underline">{backup ? "Use authenticator app instead" : "Use a backup code"}</button>
    </form>
  );
}
