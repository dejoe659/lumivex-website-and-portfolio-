"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { inputCls, PasswordInput } from "@/components/ui/form";
import { TotpChallenge } from "@/components/account/totp-challenge";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [needs2fa, setNeeds2fa] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    if (!email || !password) return setError("Enter your email and password.");
    setPending(true);
    setError("");
    const { data, error: err } = await authClient.signIn.email({ email, password });
    if (err) {
      setPending(false);
      // Deliberately vague so the form never reveals whether an email exists.
      setError(err.status === 429 ? "Too many attempts. Please wait a few minutes and try again." : "Invalid email or password.");
      return;
    }
    if ((data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
      setPending(false);
      return setNeeds2fa(true);
    }
    router.replace("/admin");
    router.refresh();
  }

  if (needs2fa) return <TotpChallenge onDone={() => { router.replace("/admin"); router.refresh(); }} />;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputCls} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">Password</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </div>
      <button disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-electric-600 font-semibold text-white hover:bg-electric-700 disabled:opacity-60">
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
