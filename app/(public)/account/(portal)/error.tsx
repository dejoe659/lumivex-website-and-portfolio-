"use client";

export default function PortalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Details are never shown to the visitor; the tabs above stay usable.
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-6 py-8 text-center">
      <p className="font-heading text-lg font-semibold text-red-900">We couldn&apos;t load this page</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-red-800">This is usually temporary. Your payments and data are safe. Please try again.</p>
      <button onClick={reset} className="mt-5 inline-flex h-10 items-center rounded-lg bg-electric-600 px-5 text-sm font-semibold text-white hover:bg-electric-700">Try again</button>
    </div>
  );
}
