import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Github, Linkedin, Twitter, Facebook, Instagram } from "@/components/ui/brand-icons";
import { Logo } from "@/components/ui/logo";
import { Container } from "@/components/ui/section";
import { NewsletterForm } from "@/components/public/newsletter-form";
import { getSettings } from "@/lib/data/settings";
import { getPublishedServices } from "@/lib/data/public";

export async function SiteFooter() {
  const [s, services] = await Promise.all([getSettings(), getPublishedServices()]);
  const social = [
    { href: s.social.linkedin, label: "LinkedIn", Icon: Linkedin },
    { href: s.social.github, label: "GitHub", Icon: Github },
    { href: s.social.twitter, label: "X (Twitter)", Icon: Twitter },
    { href: s.social.facebook, label: "Facebook", Icon: Facebook },
    { href: s.social.instagram, label: "Instagram", Icon: Instagram },
  ].filter((x) => x.href);

  const linkCls = "text-sm text-slate-300 transition-colors hover:text-white";
  return (
    <footer className="on-dark bg-midnight text-white">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" aria-label={`${s.company.name} home`}>
              <Logo name={s.company.name} logoUrl={s.company.logoUrl || undefined} />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-300">{s.footer.blurb}</p>
            <p className="mt-4 font-heading text-sm font-medium text-sky">{s.company.tagline}</p>
            <ul className="mt-6 flex gap-2">
              {social.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} (opens in a new tab)`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition hover:border-sky hover:text-sky"
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Company" className="lg:col-span-2">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Company</h2>
            <ul className="mt-4 space-y-2.5">
              {[
                ["/about", "About Us"],
                ["/projects", "Our Work"],
                ["/process", "Our Process"],
                ["/insights", "Insights"],
                ["/faq", "FAQ"],
                ["/quote", "Request a Quote"],
                ["/contact", "Contact"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className={linkCls}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Services" className="lg:col-span-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Services</h2>
            <ul className="mt-4 space-y-2.5">
              {services.length ? (
                services.slice(0, 8).map((svc) => (
                  <li key={svc.id}>
                    <Link href={`/services#${svc.slug}`} className={linkCls}>
                      {svc.title}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link href="/services" className={linkCls}>
                    All services
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Get in touch</h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky" aria-hidden />
                <a href={`mailto:${s.contact.email}`} className="break-all hover:text-white">
                  {s.contact.email}
                </a>
              </li>
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky" aria-hidden />
                <a href={`tel:${s.contact.phone.replace(/\s/g, "")}`} className="hover:text-white">
                  {s.contact.phone}
                </a>
              </li>
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky" aria-hidden />
                <span>{s.contact.location}</span>
              </li>
            </ul>
            <h2 className="mt-8 font-heading text-sm font-semibold uppercase tracking-wider text-white">Newsletter</h2>
            <div className="mt-3">
              <NewsletterForm />
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {s.footer.copyright}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
            <li><Link href="/cookie-policy" className="hover:text-white">Cookie Policy</Link></li>
          </ul>
        </div>
      </Container>
    </footer>
  );
}
