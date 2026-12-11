import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { ProjectFilter } from "@/components/public/project-filter";
import { EmptyState } from "@/components/public/cards";
import { getProjectCategories, getPublishedProjects } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () =>
  pageMetadata("projects", {
    title: "Our Work",
    description:
      "Explore software, web and educational technology projects by Lumivex Digital Solutions, including EduTest CBT, ClearanceHub, CRE Learning Hub and more.",
    path: "/projects",
  });

export default async function ProjectsPage() {
  const [projects, categories] = await Promise.all([getPublishedProjects(), getProjectCategories()]);
  return (
    <>
      <PageHero
        eyebrow="Our work"
        title="Projects and case studies"
        description="Each project has its own status so you can see what is live, completed, in development or at prototype stage."
        crumbs={[{ label: "Our Work" }]}
      />
      <Section>
        <Container>
          {projects.length ? (
            <ProjectFilter projects={projects} categories={categories} />
          ) : (
            <EmptyState title="Projects are being added" body="Our portfolio will appear here shortly." action={<ButtonLink href="/contact">Talk to us</ButtonLink>} />
          )}
        </Container>
      </Section>
      <Section tone="dark">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Want something like this for your organisation?</h2>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/contact" size="lg">Start a Project</ButtonLink>
            <ButtonLink href="/quote" variant="outline-dark" size="lg">Request a quote</ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
