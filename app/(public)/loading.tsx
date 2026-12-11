export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-[50vh] items-center justify-center">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-electric" />
    </div>
  );
}
