const DEVICON_BASE_URL = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons";

const DEVICON_VARIANTS = ["original", "plain", "line"] as const;
export type DeviconVariant = (typeof DEVICON_VARIANTS)[number];

const OVERRIDE_SLUGS: Record<string, string> = {
  vue: "vuejs",
  "vue.js": "vuejs",
  "vue-js": "vuejs",
  "c#": "csharp",
  csharp: "csharp",
  "c++": "cplusplus",
  cpp: "cplusplus",
  cplusplus: "cplusplus",
  "f#": "fsharp",
  fsharp: "fsharp",
  "node.js": "nodejs",
  node: "nodejs",
  nodejs: "nodejs",
  "next.js": "nextjs",
  next: "nextjs",
  nextjs: "nextjs",
  "nuxt.js": "nuxtjs",
  nuxt: "nuxtjs",
  nuxtjs: "nuxtjs",
  "tailwind": "tailwindcss",
  "tailwind css": "tailwindcss",
};

const sanitizeTag = (tag: string) =>
  tag
    .trim()
    .toLowerCase()
    .replace(/\+\+/g, "plusplus")
    .replace(/#/g, "sharp")
    .replace(/\./g, "")
    .replace(/\s+/g, "")
    .replace(/[^a-z0-9]/g, "");

export const getDeviconSlug = (tag: string): string | null => {
  if (!tag) return null;
  const trimmed = tag.trim().toLowerCase();
  if (OVERRIDE_SLUGS[trimmed]) {
    return OVERRIDE_SLUGS[trimmed];
  }
  const sanitized = sanitizeTag(tag);
  return sanitized || null;
};

export const buildDeviconUrl = (
  slug: string,
  variant: DeviconVariant = "original"
) => `${DEVICON_BASE_URL}/${slug}/${slug}-${variant}.svg`;

export const FALLBACK_VARIANTS: DeviconVariant[] = ["original", "plain", "line"];
