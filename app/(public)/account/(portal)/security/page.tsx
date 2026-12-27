import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user as userTable } from "@/db/schema/auth";
import { getSessionUser } from "@/lib/auth/session";
import { ChangePasswordForm } from "@/components/account/forms";
import { ResendVerification } from "@/components/account/billing";
import { PageTitle, Panel, Pill } from "@/components/account/portal-ui";

export const metadata = { title: "Account security" };

export default async function Page() {
  const me = (await getSessionUser())!; // the portal layout guarantees a session
  const [row] = await db.select({ v: userTable.emailVerified }).from(userTable).where(eq(userTable.id, me.id)).limit(1);
  return (
    <>
      <PageTitle title="Security" intro="Manage your password and email verification." />
      <Panel title="Email verification" action={<Pill tone={row?.v ? "green" : "amber"}>{row?.v ? "Verified" : "Not verified"}</Pill>}>
        {row?.v ? <p className="text-sm text-ink-soft">Your email address is verified. This confirms you control the address; it is not an identity check.</p> : (
          <div className="space-y-3 text-sm text-ink-soft"><p>Verify your email to accept quotations and pay online.</p><ResendVerification /></div>
        )}
      </Panel>
      <Panel title="Change password"><div className="max-w-md"><ChangePasswordForm /></div></Panel>
    </>
  );
}
