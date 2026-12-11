import Link from "next/link";
import { btn } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="on-dark flex min-h-dvh flex-col items-center justify-center bg-midnight px-6 text-center text-white">
      <p className="font-heading text-sm font-semibold uppercase tracking-[0.2em] text-sky">Error 404</p>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">This page could not be found</h1>
      <p className="mt-4 max-w-md text-slate-300">The page may have moved or may no longer exist.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className={btn("primary", "lg")}>Back to home</Link>
        <Link href="/contact" className={btn("outline-dark", "lg")}>Contact us</Link>
      </div>
    </main>
  );
}
