"use client";

import { useEffect, useState } from "react";
import { AField } from "./fields";
import { inputCls } from "@/components/ui/form";

/** Local date/time picker that submits an unambiguous ISO timestamp (handles the admin's timezone). */
export function DateTimeField({ name, label, hint, defaultIso }: { name: string; label: string; hint?: string; defaultIso?: string | null }) {
  const [local, setLocal] = useState("");
  useEffect(() => {
    if (!defaultIso) return;
    const d = new Date(defaultIso);
    const pad = (n: number) => String(n).padStart(2, "0");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  }, [defaultIso]);
  const iso = local ? new Date(local).toISOString() : "";
  return (
    <AField name={name} label={label} hint={hint}>
      {({ id }) => (
        <>
          <input id={id} type="datetime-local" value={local} onChange={(e) => setLocal(e.target.value)} className={inputCls} />
          <input type="hidden" name={name} value={iso} />
        </>
      )}
    </AField>
  );
}
