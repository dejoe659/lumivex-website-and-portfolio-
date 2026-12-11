"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import { deleteMedia, listMedia, type MediaItem } from "@/actions/admin/media";
import { CopyButton } from "./actions";
import { useImageUpload } from "./image-field";
import { toast } from "./toast";

export function MediaManager({ configured }: { configured: boolean }) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, progress } = useImageUpload();
  const [toDelete, setToDelete] = useState<MediaItem | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await listMedia(q, page);
    setItems(r.items);
    setTotal(r.total);
    setLoading(false);
  }, [q, page]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (toDelete) dlg.current?.showModal();
  }, [toDelete]);

  return (
    <div>
      {!configured && <p role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Cloudinary is not configured. Add <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code> and <code>CLOUDINARY_API_SECRET</code> to enable uploads.</p>}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input aria-label="Search media" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search by file name or alt text…" className="h-10 w-72 max-w-full rounded-lg border border-line bg-white px-3 text-sm focus:border-electric focus:outline-none" />
        <button onClick={() => fileRef.current?.click()} disabled={!configured || progress !== null} className="inline-flex h-10 items-center gap-2 rounded-lg bg-electric-600 px-4 text-sm font-semibold text-white hover:bg-electric-700 disabled:opacity-50">
          <Upload className="h-4 w-4" aria-hidden /> {progress !== null ? `Uploading ${progress}%` : "Upload image"}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple className="sr-only" tabIndex={-1} onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          for (const f of files) await upload(f);
          setPage(1);
          load();
        }} />
        {progress !== null && <div role="progressbar" aria-valuenow={progress} aria-label="Upload progress" className="h-1.5 w-40 overflow-hidden rounded-full bg-line"><div className="h-full bg-electric transition-all" style={{ width: `${progress}%` }} /></div>}
      </div>

      {loading ? (
        <p className="py-16 text-center text-ink-soft"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />Loading…</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center text-ink-soft">{q ? "No images match your search." : "Your media library is empty. Upload an image to get started."}</div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-xl border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.alt ?? ""} loading="lazy" className="aspect-[4/3] w-full bg-offwhite object-cover" />
              <div className="p-3">
                <p className="truncate text-sm font-medium text-ink" title={m.publicId}>{m.publicId.split("/").pop()}</p>
                <p className="text-xs text-ink-soft">{[m.width && m.height ? `${m.width}×${m.height}` : null, m.bytes ? `${Math.round(m.bytes / 1024)} KB` : null, m.format?.toUpperCase()].filter(Boolean).join(" · ")}</p>
                <div className="mt-3 flex gap-1.5">
                  <CopyButton text={m.url} />
                  <button onClick={() => setToDelete(m)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {total > 24 && (
        <div className="mt-6 flex items-center justify-between text-sm text-ink-soft">
          <span>{total} images · Page {page} of {Math.ceil(total / 24)}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-9 rounded-lg border border-line bg-white px-4 font-semibold disabled:opacity-40">Previous</button>
            <button disabled={page >= Math.ceil(total / 24)} onClick={() => setPage((p) => p + 1)} className="h-9 rounded-lg border border-line bg-white px-4 font-semibold disabled:opacity-40">Next</button>
          </div>
        </div>
      )}

      <dialog ref={dlg} onClose={() => setToDelete(null)} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line p-0 shadow-2xl backdrop:bg-midnight/60">
        <div className="p-6">
          <h2 className="font-heading text-lg font-semibold">Delete this image?</h2>
          <p className="mt-2 text-sm text-ink-soft">It will be removed from Cloudinary permanently. Any project, article or service still using it will show a missing image until updated.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => dlg.current?.close()} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold">Cancel</button>
            <button onClick={async () => {
              if (!toDelete) return;
              const r = await deleteMedia(toDelete.id);
              toast(r.message ?? (r.ok ? "Deleted." : "Failed."), r.ok ? "success" : "error");
              dlg.current?.close();
              load();
            }} className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700">Delete</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
