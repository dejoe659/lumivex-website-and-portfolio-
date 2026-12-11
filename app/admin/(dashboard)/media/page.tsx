import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { MediaManager } from "@/components/admin/media-manager";
import { cloudinaryConfigured } from "@/lib/cloudinary/server";

export const metadata = { title: "Media library" };

export default async function Page() {
  await requireAdminPage("media");
  return (
    <>
      <PageHeader title="Media library" description="Images are uploaded straight to Cloudinary using a server-signed request (max 5 MB; JPG, PNG, WebP, AVIF or GIF). Copy a URL or pick images from the library inside project, blog and service forms." />
      <MediaManager configured={cloudinaryConfigured()} />
    </>
  );
}
