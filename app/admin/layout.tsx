import type { Metadata } from "next";
import { Toaster } from "@/components/admin/toast";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Lumivex Admin" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-offwhite">
      {children}
      <Toaster />
    </div>
  );
}
