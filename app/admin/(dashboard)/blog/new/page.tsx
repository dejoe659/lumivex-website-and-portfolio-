import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { PostForm } from "@/components/admin/post-form";

export const metadata = { title: "New article" };

export default async function NewPost() {
  await requireAdminPage("blog");
  return (
    <>
      <PageHeader title="New article" />
      <PostForm />
    </>
  );
}
