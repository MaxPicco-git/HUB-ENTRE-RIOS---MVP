export const SITE = {
  name: "Start Lab",
  tagline: "Laboratorio de desarrollo productivo de Entre Ríos",
  motto: "No conectamos personas. Hacemos que los proyectos sucedan.",
  description:
    "Start Lab conecta emprendimientos, empresas, profesionales, instituciones y oportunidades de Entre Ríos para transformar proyectos en negocios sostenibles. Presentá tu proyecto y recibí un diagnóstico inicial.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "es_AR",
  coordinates: "31° 44' S · 60° 31' O",
} as const;
