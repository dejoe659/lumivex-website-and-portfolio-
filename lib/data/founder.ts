import "server-only";
import { getFounder } from "@/lib/data/public";
import { getSettings } from "@/lib/data/settings";
import { FOUNDER_DEFAULT } from "@/lib/site-defaults";

/** Founder profile from the database (editable in Admin → Team), falling back to the supplied brief. */
export async function resolveFounder() {
  const [row, settings] = await Promise.all([getFounder(), getSettings()]);
  return {
    name: row?.name ?? FOUNDER_DEFAULT.name,
    position: row?.position ?? FOUNDER_DEFAULT.position,
    education: row?.education ?? FOUNDER_DEFAULT.education,
    bio:
      row?.bio ??
      `${FOUNDER_DEFAULT.name} is the founder of ${settings.company.name}. With a background in Computer and Robotics Education at the University of Nigeria, Nsukka, he works across software development, artificial intelligence, machine learning and educational technology, turning real problems into practical digital products.`,
    photoUrl: row?.photoUrl ?? null,
    skills: row?.skills ?? [],
    interests: row?.interests?.length ? row.interests : FOUNDER_DEFAULT.interests,
    leadership: row?.leadership ?? null,
    achievements: row?.achievements ?? [],
    linkedinUrl: row?.linkedinUrl ?? settings.social.linkedin,
    githubUrl: row?.githubUrl ?? settings.social.github,
    twitterUrl: row?.twitterUrl ?? null,
  };
}
export type Founder = Awaited<ReturnType<typeof resolveFounder>>;
