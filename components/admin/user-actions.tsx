"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUserRole } from "@/actions/admin/system";
import { ROLES, type Role } from "@/lib/auth/permissions";
import { toast } from "./toast";

export function RoleSelect({ id, role, disabled }: { id: string; role: Role; disabled?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(role);
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Role"
      value={value}
      disabled={disabled || pending}
      onChange={(e) => {
        const next = e.target.value as Role;
        const prev = value;
        setValue(next);
        start(async () => {
          const res = await setUserRole(id, next);
          if (res.ok) { toast(res.message ?? "Role updated."); router.refresh(); }
          else { setValue(prev); toast(res.message ?? "Could not change role.", "error"); }
        });
      }}
      className="h-8 rounded-md border border-line bg-white px-2 text-xs font-semibold"
    >
      {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
    </select>
  );
}
