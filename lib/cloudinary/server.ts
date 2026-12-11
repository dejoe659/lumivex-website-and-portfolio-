import "server-only";
import { v2 as cloudinary } from "cloudinary";

export function cloudinaryConfigured() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function configure() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export const ALLOWED_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "avif", "gif"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Server-generated signature so the API secret never reaches the browser. */
export function signUpload(folder = "lumivex") {
  const c = configure();
  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder, allowed_formats: ALLOWED_IMAGE_FORMATS.join(",") };
  const signature = c.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return {
    signature,
    timestamp,
    folder,
    allowedFormats: params.allowed_formats,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
  };
}

export async function deleteCloudinaryImage(publicId: string) {
  if (!cloudinaryConfigured() || !publicId) return;
  try {
    await configure().uploader.destroy(publicId, { invalidate: true });
  } catch (err) {
    console.error("[cloudinary] delete failed", err instanceof Error ? err.message : err);
  }
}

export function isOurCloudinaryUrl(url: string) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  return Boolean(cloud) && url.startsWith(`https://res.cloudinary.com/${cloud}/`);
}
