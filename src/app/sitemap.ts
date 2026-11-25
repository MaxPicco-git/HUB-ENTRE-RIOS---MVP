import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE.url}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/como-funciona`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.url}/comenzar`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.url}/presentar-proyecto`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.url}/privacidad`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
