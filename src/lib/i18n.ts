export const locales = ["en", "ta"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  ta: "தமிழ்",
};

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Text available in every supported language. */
export type Bi = Record<Locale, string>;

/** Prefixes an internal path with the language segment, e.g. ("ta", "/courses") -> "/ta/courses". */
export function href(lang: Locale, path = "/"): string {
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}
