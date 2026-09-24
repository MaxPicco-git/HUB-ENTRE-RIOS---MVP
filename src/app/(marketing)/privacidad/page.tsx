import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacidad y datos personales",
  description: "Cómo HUB ENTRE RÍOS trata los datos personales de quienes presentan proyectos o se suman a la red.",
  alternates: { canonical: "/privacidad" },
};

const SECTIONS = [
  {
    title: "Qué datos recopilamos",
    body: [
      "Datos de contacto (nombre, email, teléfono, localidad) y la información de tu proyecto u organización que cargás en los formularios.",
      "Datos de uso anónimos del sitio (páginas visitadas, pasos del formulario) asociados a un identificador aleatorio, sin datos personales.",
    ],
  },
  {
    title: "Para qué los usamos",
    body: [
      "Para diagnosticar tu proyecto, contactarte y definir el acompañamiento o las conexiones adecuadas.",
      "Para mejorar el sitio y medir la efectividad de nuestras comunicaciones. Las herramientas de terceros (por ejemplo, de campañas) solo se activan si lo aceptás.",
    ],
  },
  {
    title: "Diagnóstico automático",
    body: [
      "El diagnóstico inicial se genera con reglas automáticas o con modelos de inteligencia artificial. Es preliminar y no constituye una evaluación profesional definitiva.",
      "Al proveedor de IA solo se le envía la información de negocio del proyecto: nunca tu email ni tu teléfono.",
    ],
  },
  {
    title: "Con quién los compartimos",
    body: [
      "Con el equipo de HUB ENTRE RÍOS y, cuando corresponda a tu acompañamiento, con los profesionales asignados a tu proyecto.",
      "No vendemos ni cedemos tus datos. No publicamos tu proyecto sin tu consentimiento.",
    ],
  },
  {
    title: "Tus derechos",
    body: [
      "Podés solicitar el acceso, la rectificación, la actualización o la supresión de tus datos en cualquier momento, conforme a la Ley 25.326 de Protección de los Datos Personales.",
      "La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.",
    ],
  },
  {
    title: "Seguridad y conservación",
    body: [
      "Las contraseñas se guardan cifradas con algoritmos de derivación de claves; las sesiones son revocables y se transmiten solo por conexiones seguras.",
      "Conservamos los datos mientras sean necesarios para las finalidades descriptas o hasta que solicites su eliminación.",
    ],
  },
];

export default function PrivacidadPage() {
  return (
    <div className="container-x pt-[calc(var(--nav-h)+3rem)] pb-24">
      <article className="mx-auto max-w-3xl">
        <p className="index-label mb-4">
          <span className="text-acid">Legal</span> · Datos personales
        </p>
        <h1 className="font-display text-[clamp(2.5rem,1.6rem+3.5vw,4.5rem)]">Privacidad</h1>
        <p className="mt-6 text-lg text-text-dim">
          En HUB ENTRE RÍOS cuidamos la información que nos confiás. Esta política explica qué datos tratamos, para qué y cómo podés ejercer tus derechos.
        </p>
        <p className="mt-4 rounded-lg bg-warn/[0.07] px-4 py-3 text-sm text-warn ring-1 ring-warn/20">
          Versión preliminar para el lanzamiento del MVP. Debe ser revisada por asesoría legal y completada con los datos del responsable de la base y el
          canal de contacto antes de publicar.
        </p>
        <div className="mt-12 grid gap-10">
          {SECTIONS.map((s, i) => (
            <section key={s.title} className="grid gap-3 border-t border-line pt-6 md:grid-cols-[14rem_1fr] md:gap-8">
              <h2 className="text-xl">
                <span className="index-label mb-2 block">0{i + 1}</span>
                {s.title}
              </h2>
              <div className="grid gap-3 text-text-dim">
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
