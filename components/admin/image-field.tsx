"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImageIcon, Loader2, Trash2, Upload, X } from "lucide-react";
import { listMedia, registerMedia, type MediaItem } from "@/actions/admin/media";
import { toast } from "./toast";
import { cn } from "@/lib/utils";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const MAX = 5 * 1024 * 1024;

/** Validates, signs, uploads straight to Cloudinary (with progress) and records the result. */
export function useImageUpload() {
  const [progress, setProgress] = useState<number | null>(null);

  const upload = useCallback(async (file: File): Promise<MediaItem | null> => {
    if (!ALLOWED.includes(file.type)) {
      toast("Please choose a JPG, PNG, WebP, AVIF or GIF image.", "error");
      return null;
    }
    if (file.size > MAX) {
      toast("That image is larger than 5 MB. Please choose a smaller file.", "error");
      return null;
    }
    setProgress(0);
    try {
      const sigRes = await fetch("/api/admin/upload-signature", { method: "POST" });
      const sig = await sigRes.json();
      if (!sigRes.ok) throw new Error(sig.error ?? "Could not start the upload.");

      const body = new FormData();
      body.append("file", file);
      body.append("api_key", sig.apiKey);
      body.append("timestamp", String(sig.timestamp));
      body.append("signature", sig.signature);
      body.append("folder", sig.folder);
      body.append("allowed_formats", sig.allowedFormats);

      const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
        xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => {
          try {
            const json = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) resolve(json);
            else reject(new Error(json?.error?.message ?? "Upload failed."));
          } catch {
            reject(new Error("Upload failed."));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(body);
      });

      const reg = await registerMedia({
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
      });
      if (!reg.ok || !reg.item) throw new Error(reg.message ?? "Could not save the image.");
      toast("Image uploaded.");
      return reg.item;
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed.", "error");
      return null;
    } finally {
      setProgress(null);
    }
  }, []);

  return { upload, progress };
}

export function MediaPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (m: MediaItem) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show spinner when a search starts
    setLoading(true);
    const t = setTimeout(() => {
      listMedia(q).then((r) => {
        if (!cancelled) {
          setItems(r.items);
          setLoading(false);
        }
      });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open, q]);

  return (
    <dialog ref={ref} onClose={onClose} className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-2xl border border-line p-0 shadow-2xl backdrop:bg-midnight/60" aria-label="Media library">
      <div className="flex items-center justify-between border-b border-line p-4">
        <h2 className="font-heading text-lg font-semibold text-ink">Choose from media library</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1.5 hover:bg-offwhite"><X className="h-5 w-5" /></button>
      </div>
      <div className="p-4">
        <label htmlFor="mp-search" className="sr-only">Search media</label>
        <input id="mp-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name or alt text…" className="h-10 w-full rounded-lg border border-line px-3 text-sm focus:border-electric focus:outline-none" />
        <div className="mt-4 max-h-[55vh] overflow-y-auto">
          {loading ? (
            <p className="py-10 text-center text-sm text-ink-soft"><Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading…</p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-soft">No images found. Upload one first.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {items.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => onPick(m)} className="group block w-full overflow-hidden rounded-lg border border-line text-left hover:border-electric">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.url} alt={m.alt ?? ""} loading="lazy" className="aspect-square w-full object-cover" />
                    <span className="block truncate px-2 py-1.5 text-xs text-ink-soft">{m.publicId.split("/").pop()}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}

export function ImageField({
  label,
  urlName,
  publicIdName,
  defaultUrl,
  defaultPublicId,
  hint,
  className,
}: {
  label: string;
  urlName: string;
  publicIdName?: string;
  defaultUrl?: string | null;
  defaultPublicId?: string | null;
  hint?: string;
  className?: string;
}) {
  const [url, setUrl] = useState(defaultUrl ?? "");
  const [publicId, setPublicId] = useState(defaultPublicId ?? "");
  const [pick, setPick] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, progress } = useImageUpload();

  const apply = (m: MediaItem) => {
    setUrl(m.url);
    setPublicId(m.publicId);
  };

  return (
    <div className={className}>
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <div className="flex flex-col gap-4 rounded-xl border border-dashed border-line bg-offwhite p-4 sm:flex-row sm:items-center">
        <div className="flex h-28 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={`${label} preview`} className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-8 w-8 text-mist" aria-hidden />
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={progress !== null} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-sm font-semibold text-white hover:bg-midnight disabled:opacity-60">
              <Upload className="h-4 w-4" aria-hidden /> {progress !== null ? `Uploading ${progress}%` : "Upload"}
            </button>
            <button type="button" onClick={() => setPick(true)} className="h-9 rounded-lg border border-line bg-white px-3.5 text-sm font-semibold text-ink hover:border-electric">Library</button>
            {url && (
              <button type="button" onClick={() => { setUrl(""); setPublicId(""); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-sm font-semibold text-red-700 hover:bg-red-50">
                <Trash2 className="h-4 w-4" aria-hidden /> Remove
              </button>
            )}
          </div>
          {progress !== null && (
            <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress" className="h-1.5 w-56 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-electric transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          <p className="text-xs text-ink-soft">{hint ?? "JPG, PNG, WebP, AVIF or GIF · max 5 MB."}</p>
        </div>
      </div>
      <input ref={fileRef} type="file" accept={ALLOWED.join(",")} className="sr-only" tabIndex={-1} onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        const m = await upload(f);
        if (m) apply(m);
      }} />
      <input type="hidden" name={urlName} value={url} />
      {publicIdName && <input type="hidden" name={publicIdName} value={publicId} />}
      <MediaPicker open={pick} onClose={() => setPick(false)} onPick={(m) => { apply(m); setPick(false); }} />
    </div>
  );
}

type Shot = { url: string; publicId: string | null; alt: string; caption: string | null };

export function GalleryField({ name, label, defaultImages }: { name: string; label: string; defaultImages: Shot[] }) {
  const [items, setItems] = useState<Shot[]>(defaultImages);
  const [pick, setPick] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, progress } = useImageUpload();

  const add = (m: MediaItem) => setItems((x) => (x.length >= 20 ? x : [...x, { url: m.url, publicId: m.publicId, alt: m.alt ?? "", caption: null }]));
  const patch = (i: number, p: Partial<Shot>) => setItems((x) => x.map((s, n) => (n === i ? { ...s, ...p } : s)));
  const move = (i: number, d: -1 | 1) =>
    setItems((x) => {
      const j = i + d;
      if (j < 0 || j >= x.length) return x;
      const c = [...x];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  return (
    <div className="sm:col-span-2">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <ul className="space-y-3">
        {items.map((s, i) => (
          <li key={`${s.url}-${i}`} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-3 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.url} alt="" className="h-24 w-36 shrink-0 rounded-lg border border-line object-cover" />
            <div className="grid flex-1 gap-2">
              <input aria-label={`Alt text for screenshot ${i + 1}`} value={s.alt} onChange={(e) => patch(i, { alt: e.target.value })} placeholder="Alt text (describe the screenshot)" className="h-9 rounded-md border border-line px-3 text-sm focus:border-electric focus:outline-none" />
              <input aria-label={`Caption for screenshot ${i + 1}`} value={s.caption ?? ""} onChange={(e) => patch(i, { caption: e.target.value })} placeholder="Caption (optional)" className="h-9 rounded-md border border-line px-3 text-sm focus:border-electric focus:outline-none" />
            </div>
            <div className="flex gap-1 sm:flex-col">
              <button type="button" onClick={() => move(i, -1)} aria-label="Move up" className="rounded-md border border-line p-1.5 hover:border-electric"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" onClick={() => move(i, 1)} aria-label="Move down" className="rounded-md border border-line p-1.5 hover:border-electric"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => setItems((x) => x.filter((_, n) => n !== i))} aria-label="Remove screenshot" className="rounded-md border border-red-200 p-1.5 text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </div>
          </li>
        ))}
      </ul>
      <div className={cn("flex flex-wrap items-center gap-2", items.length > 0 && "mt-3")}>
        <button type="button" onClick={() => fileRef.current?.click()} disabled={progress !== null} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-sm font-semibold text-white hover:bg-midnight disabled:opacity-60">
          <Upload className="h-4 w-4" aria-hidden /> {progress !== null ? `Uploading ${progress}%` : "Upload screenshot"}
        </button>
        <button type="button" onClick={() => setPick(true)} className="h-9 rounded-lg border border-line bg-white px-3.5 text-sm font-semibold text-ink hover:border-electric">Choose from library</button>
        <span className="text-xs text-ink-soft">Only add real screenshots of the project. Up to 20.</span>
      </div>
      <input ref={fileRef} type="file" accept={ALLOWED.join(",")} className="sr-only" tabIndex={-1} onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        const m = await upload(f);
        if (m) add(m);
      }} />
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <MediaPicker open={pick} onClose={() => setPick(false)} onPick={(m) => { add(m); setPick(false); }} />
    </div>
  );
}
