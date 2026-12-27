"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { authClient } from "@/lib/auth/client";
import { inputCls, PasswordInput } from "@/components/ui/form";

function secretOf(uri: string) {
  try { return new URL(uri).searchParams.get("secret") ?? ""; } catch { return ""; }
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="mb-1 font-medium text-ink">{label}</p>
      <div className="flex gap-2">
        <input readOnly value={value} onFocus={(e) => e.currentTarget.select()} className={`${inputCls} font-mono text-xs`} aria-label={label} />
        <button type="button" className="shrink-0 rounded-lg border border-line px-4 text-sm font-semibold hover:border-electric" onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* user can select the text manually */ } }}>{copied ? "Copied" : "Copy"}</button>
      </div>
    </div>
  );
}

const btn = "inline-flex h-11 items-center justify-center rounded-lg bg-electric-600 px-5 font-semibold text-white hover:bg-electric-700 disabled:opacity-60";

export function MfaSetup({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [uri, setUri] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { data, error } = await authClient.twoFactor.enable({ password });
    setBusy(false);
    if (error || !data || !("totpURI" in data)) return setMsg("Could not start setup. Check your password.");
    setUri(data.totpURI); setCodes(data.backupCodes);
  }
  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error } = await authClient.twoFactor.verifyTotp({ code: code.trim() });
    setBusy(false);
    if (error) return setMsg("That code is not valid. Try the current code from your app.");
    setUri(null); setMsg("Two-factor authentication is now ON. Store your backup codes somewhere safe.");
    router.refresh();
  }
  async function disable(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error } = await authClient.twoFactor.disable({ password });
    setBusy(false);
    if (error) return setMsg("Could not disable. Check your password.");
    setMsg("Two-factor authentication is now OFF."); setCodes(null); router.refresh();
  }

  return (
    <div className="space-y-5 text-sm">
      {msg && <p role="status" className="rounded-lg bg-offwhite p-3 text-ink">{msg}</p>}
      {codes && !uri && (
        <div><p className="font-medium text-ink">Backup codes (shown once, each works one time)</p><pre className="mt-2 rounded-lg bg-offwhite p-3 font-mono text-xs">{codes.join("\n")}</pre></div>
      )}
      {uri ? (
        <form onSubmit={confirm} className="space-y-4">
          <p>Option 1: scan this QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, Authy).</p>
          <div className="inline-block rounded-lg bg-white p-3 ring-1 ring-line"><QRCodeSVG value={uri} size={180} /></div>
          <p>Option 2: on the same phone, choose &ldquo;Enter a setup key&rdquo; in your app and paste this key (type: time-based).</p>
          <CopyField label="Setup key" value={secretOf(uri)} />
          <CopyField label="Full setup link (otpauth)" value={uri} />
          <p>Then enter the 6-digit code from the app to finish.</p>
          <div><p className="font-medium text-ink">Backup codes. Save them now</p><pre className="mt-2 rounded-lg bg-offwhite p-3 font-mono text-xs">{codes?.join("\n")}</pre></div>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required aria-label="6-digit code" className={inputCls} />
          <button disabled={busy} className={btn}>Confirm and enable</button>
        </form>
      ) : enabled ? (
        <form onSubmit={disable} className="space-y-3">
          <p className="font-medium text-green-800">Two-factor authentication is ON for your account.</p>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password to disable" autoComplete="current-password" required />
          <button disabled={busy} className="inline-flex h-11 items-center rounded-lg border border-red-200 px-5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">Turn off</button>
        </form>
      ) : (
        <form onSubmit={start} className="space-y-3">
          <p>Add a second step at sign-in using an authenticator app.</p>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Confirm your password" autoComplete="current-password" required />
          <button disabled={busy} className={btn}>Set up two-factor</button>
        </form>
      )}
    </div>
  );
}
