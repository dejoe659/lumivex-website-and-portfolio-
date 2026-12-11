export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  reference?: string;
  /** Submitted values echoed back on failure so the form keeps what the visitor typed. */
  values?: Record<string, string>;
  /** "sent" | "not_configured" | "failed" ─ lets the UI be honest about email delivery. */
  email?: string;
  /** Admin forms navigate here after a successful save. */
  redirectTo?: string;
};

export const initialActionState: ActionState = { ok: false };
