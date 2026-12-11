import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader, btnOutline } from "@/components/admin/ui";
import { PostForm } from "@/components/admin/post-form";

export const metadata = { title: "Edit article" };

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("blog");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [post] = await db.select().from(schema.blogPosts).where(eq(schema.blogPosts.id, id)).limit(1);
  if (!post) notFound();
  return (
    <>
      <PageHeader title={post.title} actions={post.status === "published" ? <Link href={`/insights/${post.slug}`} target="_blank" className={btnOutline}>View article</Link> : undefined} />
      <PostForm post={post} />
    </>
  );
}
