import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader, btnOutline } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/project-form";
import Link from "next/link";

export const metadata = { title: "Edit project" };

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("projects");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, id)).limit(1);
  if (!project) notFound();
  const images = await db.select().from(schema.projectImages).where(eq(schema.projectImages.projectId, id)).orderBy(asc(schema.projectImages.sortOrder));
  return (
    <>
      <PageHeader title={project.title} actions={project.published ? <Link href={`/projects/${project.slug}`} target="_blank" className={btnOutline}>View public page</Link> : undefined} />
      <ProjectForm project={project} images={images} />
    </>
  );
}
