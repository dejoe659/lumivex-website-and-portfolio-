import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Github, Linkedin } from "@/components/ui/brand-icons";
import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { ContactForm } from "@/components/public/lead-forms";
import { getSettings } from "@/lib/data/settings";
import { pageMetadata } from "@/lib/seo";
import { whatsappUrl } from "@/lib/utils";

export const generateMetadata = () =>
  pageMetadata("contact", {
    title: "Contact Us",
    description: "Contact Lumivex Digital Solutions Ltd in Nsukka, Enugu State, Nigeria by form, email, phone or WhatsApp to discuss your software, web or AI project.",
    path: "/contact",
  });

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const [s, sp] = await Promise.all([getSettings(), searchParams]);
  const items = [
    { Icon: Mail, label: "Email", value: s.contact.email, href: `mailto:${s.contact.email}` },
    { Icon: Phone, label: "Phone", value: s.contact.phone, href: `tel:${s.contact.phone.replace(/\s/g, "")}` },
    { Icon: MapPin, label: "Location", value: s.contact.location },
    { Icon: Linkedin, label: "LinkedIn", value: "Connect on LinkedIn", href: s.social.linkedin, external: true },
    { Icon: Github, label: "GitHub", value: "View our code", href: s.social.github, external: true },
  ].filter((i) => i.value && (i.href !== "" || !("external" in i)));

  return (
    <>
      <PageHero eyebrow="Contact" title="Let's talk about your project" description="Tell us what you need and we'll respond with clear next steps." crumbs={[{ label: "Contact" }]} />
      <Section>
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-semibold text-ink">Send us a message</h2>
            <p className="mb-8 mt-2 text-ink-soft">Fields marked * are required.</p>
            <ContactForm defaultService={sp.service} />
          </div>
          <aside className="lg:col-span-5">
            <div className="rounded-2xl border border-line bg-offwhite p-7">
              <h2 className="font-heading text-xl font-semibold text-ink">{s.company.name}</h2>
              <ul className="mt-6 space-y-5">
                {items.map(({ Icon, label, value, href, ...rest }) => (
                  <li key={label} className="flex gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy text-sky">
                      <Icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-wider text-mist">{label}</span>
                      {href ? (
                        <a href={href} {...("external" in rest ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="break-all font-medium text-ink hover:text-electric-600">
                          {value}
                        </a>
                      ) : (
                        <span className="font-medium text-ink">{value}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {s.contact.whatsapp && (
                <ButtonLink
                  href={whatsappUrl(s.contact.whatsapp, "Hello Lumivex, I would like to discuss a project.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-8 w-full !bg-[#128C4A] hover:!bg-[#0f7a40]"
                  size="lg"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden /> Chat on WhatsApp
                </ButtonLink>
              )}
            </div>
          </aside>
        </Container>
      </Section>
    </>
  );
}
