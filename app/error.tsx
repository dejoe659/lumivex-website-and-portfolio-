"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Error details are intentionally never shown to visitors.
  return (
    <main className="on-dark flex min-h-dvh flex-col items-center justify-center bg-midnight px-6 text-center text-white">
      <h1 className="text-4xl font-semibold">Something went wrong</h1>
      <p className="mt-4 max-w-md text-slate-300">An unexpected error occurred. Please try again; if the problem continues, contact us.</p>
      <button onClick={reset} className="mt-8 h-12 rounded-lg bg-electric-600 px-6 font-semibold text-white hover:bg-electric-700">Try again</button>
    </main>
  );
}
