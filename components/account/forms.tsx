"use client";

import { TotpChallenge } from "./totp-challenge";
import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { registerClient } from "@/actions/account";
import { initialActionState } from "@/lib/action-state";
import { Field, PasswordInput, SpamTraps, SubmitButton, TextInput } from "@/components/ui/form";

const errCls = "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800";
const okCls = "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900";
const btnCls = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-electric-600 font-semibold text-white hover:bg-electric-700 disabled:opacity-60";

function authError(status?: number) {
  return status === 429 ? "Too many attempts. Please wait a few minutes and try again." : "Invalid email or password.";
}

export function SignInForm() {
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
      return setError(authError(err.status));
    }
    if ((data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
      setPending(false);
      return setNeeds2fa(true);
    }
    router.replace("/account");
    router.refresh();
  }

  if (needs2fa) return <TotpChallenge onDone={() => { router.replace("/account"); router.refresh(); }} />;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <p role="alert" className={errCls}>{error}</p>}
      <Field label="Email" htmlFor="email"><TextInput id="email" name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Password" htmlFor="password"><PasswordInput id="password" name="password"  autoComplete="current-password" required /></Field>
      <button disabled={pending} className={btnCls}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="flex justify-between text-sm text-ink-soft">
        <Link href="/account/forgot-password" className="font-medium text-electric-700 hover:underline">Forgot password?</Link>
        <Link href="/account/register" className="font-medium text-electric-700 hover:underline">Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [state, action] = useActionState(registerClient, initialActionState);
  const [startedAt] = useState(() => Date.now());
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [creds, setCreds] = useState<{ email: string; pw: string } | null>(null);

  // After the account exists, sign in with the password the visitor just typed.
  useEffect(() => {
    if (!state.ok || state.message !== "Account created." || !creds) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off transition after a successful sign-up
    setSigningIn(true);
    authClient.signIn.email({ email: creds.email, password: creds.pw }).then(({ error }) => {
      if (error) {
        setSigningIn(false);
        setSignInError("Your account was created. Please sign in.");
        router.replace("/account/login");
      } else {
        router.replace("/account");
        router.refresh();
      }
    });
  }, [state, creds, router]);

  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} onSubmit={(e) => { const f = new FormData(e.currentTarget); setCreds({ email: String(f.get("email") ?? "").trim(), pw: String(f.get("password") ?? "") }); }} noValidate className="relative space-y-5">
      {state.message && !state.ok && <p role="alert" className={errCls}>{state.message}</p>}
      {signInError && <p role="alert" className={errCls}>{signInError}</p>}
      <SpamTraps startedAt={startedAt} />
      <Field label="Full name" htmlFor="name" required error={fe.name?.[0]}><TextInput id="name" name="name" autoComplete="name" required defaultValue={state.values?.name} error={fe.name?.[0]} /></Field>
      <Field label="Email" htmlFor="email" required error={fe.email?.[0]}><TextInput id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={fe.email?.[0]} /></Field>
      <Field label="Password" htmlFor="password" required hint="At least 12 characters. A short phrase of several words works well." error={fe.password?.[0]}><PasswordInput id="password" name="password"  autoComplete="new-password" required error={fe.password?.[0]} /></Field>
      <Field label="Confirm password" htmlFor="confirmPassword" required error={fe.confirmPassword?.[0]}><PasswordInput id="confirmPassword" name="confirmPassword"  autoComplete="new-password" required error={fe.confirmPassword?.[0]} /></Field>
      <div>
        <label className="flex items-start gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="consent" className="mt-1 h-4 w-4 rounded border-line" />
          <span>I agree to the <Link href="/terms" className="font-medium text-electric-700 underline" target="_blank">Terms</Link> and <Link href="/privacy-policy" className="font-medium text-electric-700 underline" target="_blank">Privacy Policy</Link>.</span>
        </label>
        {fe.consent?.[0] && <p role="alert" className="mt-1.5 text-sm text-red-700">{fe.consent[0]}</p>}
      </div>
      {signingIn ? (
        <p className={okCls}><Loader2 className="mr-2 inline h-4 w-4 animate-spin" aria-hidden />Account created. Signing you in…</p>
      ) : (
        <SubmitButton pendingText="Creating account…" className="w-full">Create account</SubmitButton>
      )}
      <p className="text-center text-sm text-ink-soft">Already have an account? <Link href="/account/login" className="font-medium text-electric-700 hover:underline">Sign in</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email) return setError("Enter your email address.");
    setPending(true);
    setError("");
    const { error: err } = await authClient.requestPasswordReset({ email, redirectTo: "/account/reset-password" });
    setPending(false);
    if (err?.status === 429) return setError("Too many requests. Please wait a few minutes and try again.");
    setDone(true); // identical response whether or not the email exists
  }

  if (done) return <p className={okCls}>If an account exists for that email, a reset link is on its way. It is valid for one hour.</p>;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <p role="alert" className={errCls}>{error}</p>}
      <Field label="Email" htmlFor="email"><TextInput id="email" name="email" type="email" autoComplete="email" required /></Field>
      <button disabled={pending} className={btnCls}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const pw = String(fd.get("password") ?? "");
    if (pw.length < 12) return setError("Use at least 12 characters.");
    if (pw !== String(fd.get("confirm") ?? "")) return setError("Passwords do not match.");
    setPending(true);
    setError("");
    const { error: err } = await authClient.resetPassword({ newPassword: pw, token });
    if (err) {
      setPending(false);
      return setError("This reset link is invalid or has expired. Please request a new one.");
    }
    router.replace("/account/login?reset=1");
  }

  if (!token) return <p role="alert" className={errCls}>This reset link is invalid. Please request a new one.</p>;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <p role="alert" className={errCls}>{error}</p>}
      <Field label="New password" htmlFor="password" hint="At least 12 characters."><PasswordInput id="password" name="password"  autoComplete="new-password" required /></Field>
      <Field label="Confirm new password" htmlFor="confirm"><PasswordInput id="confirm" name="confirm"  autoComplete="new-password" required /></Field>
      <button disabled={pending} className={btnCls}>{pending ? "Saving…" : "Set new password"}</button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const next = String(fd.get("newPassword") ?? "");
    if (next.length < 12) return setMsg({ ok: false, text: "Use at least 12 characters." });
    if (next !== String(fd.get("confirm") ?? "")) return setMsg({ ok: false, text: "Passwords do not match." });
    setPending(true);
    const { error } = await authClient.changePassword({ currentPassword: String(fd.get("currentPassword") ?? ""), newPassword: next, revokeOtherSessions: true });
    setPending(false);
    if (error) return setMsg({ ok: false, text: error.status === 429 ? "Too many attempts. Please wait and try again." : "Your current password is incorrect." });
    form.reset();
    setMsg({ ok: true, text: "Password changed. Other devices have been signed out." });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? okCls : errCls}>{msg.text}</p>}
      <Field label="Current password" htmlFor="currentPassword"><PasswordInput id="currentPassword" name="currentPassword"  autoComplete="current-password" required /></Field>
      <Field label="New password" htmlFor="newPassword" hint="At least 12 characters."><PasswordInput id="newPassword" name="newPassword"  autoComplete="new-password" required /></Field>
      <Field label="Confirm new password" htmlFor="confirm"><PasswordInput id="confirm" name="confirm"  autoComplete="new-password" required /></Field>
      <button disabled={pending} className="inline-flex h-11 items-center justify-center rounded-lg bg-electric-600 px-5 font-semibold text-white hover:bg-electric-700 disabled:opacity-60">{pending ? "Saving…" : "Change password"}</button>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      }}
      className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-offwhite disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
