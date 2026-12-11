/** Inserts automatic format/quality delivery transforms into a Cloudinary upload URL. */
export function optimizeCloudinaryUrl(url: string) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  if (/\/upload\/[^/]*(f_auto|q_auto)/.test(url)) return url;
  return url.replace("/upload/", "/upload/f_auto,q_auto/");
}
