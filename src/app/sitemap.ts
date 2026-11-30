import type { MetadataRoute } from "next";
import { paperExams } from "@/content/papers";
import { policies } from "@/content/policies";
import { courses, site } from "@/content/site";
import { locales } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/about",
    "/courses",
    ...courses.map((c) => `/courses/${c.slug}`),
    "/question-papers",
    ...paperExams.map((e) => `/question-papers/${e.id}`),
    "/results",
    "/contact",
    "/enroll",
    ...policies.map((p) => `/policies/${p.slug}`),
  ];
  return paths.map((path) => ({
    url: `${site.url}/en${path}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${site.url}/${l}${path}`])) },
  }));
}
