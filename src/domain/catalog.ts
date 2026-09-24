/**
 * Catálogos del dominio HUB ENTRE RÍOS.
 *
 * Fuente única de verdad para valores que usan formularios, validaciones,
 * base de datos y la IA. Los valores (slugs) son estables: se guardan en DB.
 * Las etiquetas se pueden cambiar sin migrar datos.
 */

type Option<T extends string = string> = { value: T; label: string; hint?: string };

const values = <T extends string>(options: readonly Option<T>[]) =>
  options.map((o) => o.value) as [T, ...T[]];

export const labelOf = <T extends string>(options: readonly Option<T>[], value: T | string | null | undefined) =>
  options.find((o) => o.value === value)?.label ?? (value ? String(value) : "—");

/* ───────────────────────── Perfiles ───────────────────────── */

export const USER_TYPES = [
  { value: "proyecto", label: "Tengo un proyecto", hint: "Una idea o un negocio que quiero hacer crecer." },
  { value: "empresa", label: "Soy empresa", hint: "Busco oportunidades, proveedores, talento, tecnología o alianzas." },
  { value: "profesional", label: "Soy profesional", hint: "Quiero ofrecer mis conocimientos y servicios." },
  { value: "inversor", label: "Soy inversor", hint: "Busco proyectos y oportunidades de inversión." },
  { value: "institucion", label: "Soy institución", hint: "Quiero colaborar con el ecosistema productivo." },
] as const satisfies readonly Option[];
export type UserType = (typeof USER_TYPES)[number]["value"];
export const USER_TYPE_VALUES = values(USER_TYPES);

export const ROLES = ["entrepreneur", "professional", "company", "investor", "institution", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_BY_USER_TYPE: Record<UserType, Role> = {
  proyecto: "entrepreneur",
  empresa: "company",
  profesional: "professional",
  inversor: "investor",
  institucion: "institution",
};

/** Qué busca / qué aporta cada perfil (paso 2 de /comenzar). */
export const INTENTS: Record<UserType, readonly Option[]> = {
  proyecto: [
    { value: "validar", label: "Validar la idea" },
    { value: "vender-mas", label: "Vender más" },
    { value: "financiamiento", label: "Conseguir financiamiento" },
    { value: "ordenar", label: "Ordenar el negocio" },
    { value: "formalizar", label: "Formalizarme" },
    { value: "escalar", label: "Escalar o exportar" },
    { value: "tecnologia", label: "Sumar tecnología o IA" },
    { value: "socios", label: "Encontrar socios" },
  ],
  empresa: [
    { value: "proveedores", label: "Encontrar proveedores locales" },
    { value: "proveer", label: "Proveer a otras empresas" },
    { value: "asociarse", label: "Asociarme con proyectos" },
    { value: "invertir", label: "Invertir" },
    { value: "tecnologia", label: "Incorporar tecnología" },
    { value: "talento", label: "Buscar talento" },
    { value: "apoyar", label: "Apoyar emprendimientos" },
  ],
  profesional: [], // se completa con SERVICE_AREAS profesionales
  inversor: [
    { value: "etapa-temprana", label: "Proyectos en etapa temprana" },
    { value: "pymes-crecimiento", label: "PyMEs en crecimiento" },
    { value: "coinversion", label: "Coinvertir con otros" },
    { value: "impacto", label: "Inversión de impacto" },
    { value: "sectorial", label: "Un sector específico" },
  ],
  institucion: [
    { value: "programas", label: "Difundir programas" },
    { value: "financiamiento", label: "Canalizar financiamiento" },
    { value: "capacitacion", label: "Capacitar" },
    { value: "convenios", label: "Firmar convenios" },
    { value: "datos", label: "Datos del ecosistema" },
    { value: "eventos", label: "Coorganizar eventos" },
  ],
};

export const URGENCY = [
  { value: "ahora", label: "Ahora mismo" },
  { value: "1-3-meses", label: "En 1 a 3 meses" },
  { value: "3-6-meses", label: "En 3 a 6 meses" },
  { value: "explorando", label: "Estoy explorando" },
] as const satisfies readonly Option[];
export type Urgency = (typeof URGENCY)[number]["value"];
export const URGENCY_VALUES = values(URGENCY);

/* ───────────────────────── Proyecto ───────────────────────── */

export const PROJECT_STAGES = [
  { value: "idea", label: "Idea", hint: "Todavía no hay producto ni ventas." },
  { value: "desarrollo", label: "Desarrollo", hint: "Estoy armando el producto o servicio." },
  { value: "primeras-ventas", label: "Primeras ventas", hint: "Ya vendí, pero no de forma constante." },
  { value: "funcionando", label: "Negocio funcionando", hint: "Vendo de forma regular." },
  { value: "expansion", label: "Expansión", hint: "Quiero crecer, abrir mercados o escalar." },
] as const satisfies readonly Option[];
export type ProjectStage = (typeof PROJECT_STAGES)[number]["value"];
export const PROJECT_STAGE_VALUES = values(PROJECT_STAGES);

export const PROJECT_STATUSES = [
  { value: "nuevo", label: "Nuevo" },
  { value: "analizado", label: "Analizado" },
  { value: "en-diagnostico", label: "En diagnóstico" },
  { value: "derivado", label: "Derivado" },
  { value: "en-acompanamiento", label: "En acompañamiento" },
  { value: "finalizado", label: "Finalizado" },
] as const satisfies readonly Option[];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]["value"];
export const PROJECT_STATUS_VALUES = values(PROJECT_STATUSES);

export const REVENUE_RANGES = [
  { value: "sin-facturacion", label: "Todavía no facturo" },
  { value: "hasta-1m", label: "Hasta $1 M / mes" },
  { value: "1m-5m", label: "$1 M a $5 M / mes" },
  { value: "5m-20m", label: "$5 M a $20 M / mes" },
  { value: "mas-20m", label: "Más de $20 M / mes" },
  { value: "prefiero-no-decir", label: "Prefiero no decirlo" },
] as const satisfies readonly Option[];
export type RevenueRange = (typeof REVENUE_RANGES)[number]["value"];
export const REVENUE_RANGE_VALUES = values(REVENUE_RANGES);

export const CUSTOMER_RANGES = [
  { value: "0", label: "Ninguno todavía" },
  { value: "1-10", label: "1 a 10" },
  { value: "11-50", label: "11 a 50" },
  { value: "51-200", label: "51 a 200" },
  { value: "mas-200", label: "Más de 200" },
] as const satisfies readonly Option[];
export type CustomerRange = (typeof CUSTOMER_RANGES)[number]["value"];
export const CUSTOMER_RANGE_VALUES = values(CUSTOMER_RANGES);

export const TEAM_SIZES = [
  { value: "solo", label: "Solo yo" },
  { value: "2-3", label: "2 a 3 personas" },
  { value: "4-10", label: "4 a 10 personas" },
  { value: "mas-10", label: "Más de 10" },
] as const satisfies readonly Option[];
export type TeamSize = (typeof TEAM_SIZES)[number]["value"];
export const TEAM_SIZE_VALUES = values(TEAM_SIZES);

export const SALES_CHANNELS = [
  { value: "redes", label: "Redes sociales" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "web", label: "Tienda o sitio web" },
  { value: "marketplace", label: "Marketplaces" },
  { value: "local", label: "Local propio" },
  { value: "revendedores", label: "Revendedores / distribuidores" },
  { value: "b2b", label: "Venta directa a empresas" },
  { value: "estado", label: "Licitaciones / Estado" },
  { value: "ferias", label: "Ferias y eventos" },
  { value: "exportacion", label: "Exportación" },
] as const satisfies readonly Option[];
export type SalesChannel = (typeof SALES_CHANNELS)[number]["value"];
export const SALES_CHANNEL_VALUES = values(SALES_CHANNELS);

/**
 * Áreas de servicio: taxonomía COMPARTIDA entre necesidades de proyectos
 * y especialidades de profesionales. Es la llave del matching futuro.
 */
export const SERVICE_AREAS = [
  { value: "financiamiento", label: "Financiamiento", need: true, pro: false },
  { value: "finanzas", label: "Finanzas", need: false, pro: true },
  { value: "marketing", label: "Marketing", need: true, pro: true },
  { value: "ventas", label: "Ventas", need: true, pro: true },
  { value: "branding", label: "Branding", need: true, pro: true },
  { value: "comunicacion", label: "Comunicación", need: true, pro: true },
  { value: "diseno", label: "Diseño", need: false, pro: true },
  { value: "tecnologia", label: "Tecnología", need: true, pro: true },
  { value: "ia", label: "Inteligencia artificial", need: true, pro: true },
  { value: "contabilidad", label: "Contabilidad", need: true, pro: true },
  { value: "legal", label: "Legal", need: true, pro: true },
  { value: "comercio-exterior", label: "Comercio exterior", need: true, pro: true },
  { value: "capacitacion", label: "Capacitación", need: true, pro: false },
  { value: "infraestructura", label: "Infraestructura", need: true, pro: false },
  { value: "socios", label: "Socios estratégicos", need: true, pro: false },
  { value: "rrhh", label: "Recursos humanos", need: false, pro: true },
  { value: "foto-video", label: "Fotografía / Video", need: false, pro: true },
  { value: "consultoria", label: "Consultoría", need: false, pro: true },
  { value: "otros", label: "Otros", need: true, pro: false },
] as const;
export type ServiceArea = (typeof SERVICE_AREAS)[number]["value"];
export const SERVICE_AREA_VALUES = SERVICE_AREAS.map((a) => a.value) as [ServiceArea, ...ServiceArea[]];
export const NEED_AREAS = SERVICE_AREAS.filter((a) => a.need);
export const PRO_AREAS = SERVICE_AREAS.filter((a) => a.pro);

/** Qué especialidades profesionales resuelven cada necesidad (base del matching). */
export const NEED_TO_PRO_AREAS: Partial<Record<ServiceArea, ServiceArea[]>> = {
  financiamiento: ["finanzas", "contabilidad", "consultoria"],
  capacitacion: ["consultoria"],
  infraestructura: ["consultoria"],
  socios: ["consultoria"],
  branding: ["branding", "diseno"],
  comunicacion: ["comunicacion", "foto-video"],
};

export const SECTORS = [
  { value: "agroindustria", label: "Agroindustria" },
  { value: "alimentos", label: "Alimentos y bebidas" },
  { value: "avicola", label: "Avícola" },
  { value: "apicultura", label: "Apicultura" },
  { value: "citricultura", label: "Citricultura" },
  { value: "arroz", label: "Arroz y cereales" },
  { value: "forestal", label: "Forestal y madera" },
  { value: "industria", label: "Industria manufacturera" },
  { value: "construccion", label: "Construcción" },
  { value: "energia", label: "Energía" },
  { value: "economia-conocimiento", label: "Economía del conocimiento" },
  { value: "turismo", label: "Turismo" },
  { value: "comercio", label: "Comercio" },
  { value: "logistica", label: "Logística y transporte" },
  { value: "salud", label: "Salud y bienestar" },
  { value: "educacion", label: "Educación" },
  { value: "industrias-creativas", label: "Industrias creativas" },
  { value: "servicios", label: "Servicios profesionales" },
  { value: "ambiente", label: "Ambiente y economía circular" },
  { value: "otro", label: "Otro" },
] as const satisfies readonly Option[];
export type Sector = (typeof SECTORS)[number]["value"];
export const SECTOR_VALUES = values(SECTORS);

export const PROVINCES = [
  "Entre Ríos", "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes",
  "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta",
  "San Juan", "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
] as const;

/** Localidades de Entre Ríos para autocompletar (no restrictivo). */
export const ER_LOCALITIES = [
  "Paraná", "Concordia", "Gualeguaychú", "Concepción del Uruguay", "Gualeguay", "Villaguay", "Chajarí",
  "Victoria", "La Paz", "Crespo", "Colón", "Federación", "Nogoyá", "Diamante", "San José", "Rosario del Tala",
  "Villa Elisa", "San Salvador", "Federal", "Oro Verde", "San Benito", "Viale", "Larroque", "Urdinarrain",
  "Basavilbaso", "Hasenkamp", "María Grande", "Bovril", "Seguí", "Ramírez", "Libertador San Martín",
  "Santa Elena", "Ibicuy", "Villa Paranacito", "Los Charrúas", "San Jaime de la Frontera", "Ubajay", "Pueblo Belgrano",
] as const;

/* ───────────────────────── Red ───────────────────────── */

export const ORG_TYPES = ["company", "investor", "institution"] as const;
export type OrgType = (typeof ORG_TYPES)[number];

export const ORG_CAPABILITIES = [
  { value: "comprar", label: "Comprar" },
  { value: "proveer", label: "Proveer" },
  { value: "asociarse", label: "Asociarse" },
  { value: "invertir", label: "Invertir" },
  { value: "buscar-proveedores", label: "Encontrar proveedores" },
  { value: "incorporar-tecnologia", label: "Incorporar tecnología" },
  { value: "buscar-talento", label: "Buscar talento" },
  { value: "apoyar-emprendimientos", label: "Apoyar emprendimientos" },
] as const satisfies readonly Option[];

export const OPPORTUNITY_TYPES = [
  { value: "credito", label: "Crédito" },
  { value: "subsidio", label: "Subsidio" },
  { value: "convocatoria", label: "Convocatoria" },
  { value: "concurso", label: "Concurso" },
  { value: "capacitacion", label: "Capacitación" },
  { value: "feria", label: "Feria" },
  { value: "ronda-negocios", label: "Ronda de negocios" },
  { value: "inversion", label: "Inversores" },
  { value: "programa-publico", label: "Programa público" },
  { value: "oportunidad-privada", label: "Oportunidad privada" },
] as const satisfies readonly Option[];
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number]["value"];
export const OPPORTUNITY_TYPE_VALUES = values(OPPORTUNITY_TYPES);

export const LEAD_STATUSES = [
  { value: "parcial", label: "Parcial" },
  { value: "nuevo", label: "Nuevo" },
  { value: "contactado", label: "Contactado" },
  { value: "calificado", label: "Calificado" },
  { value: "convertido", label: "Convertido" },
  { value: "descartado", label: "Descartado" },
] as const satisfies readonly Option[];
export type LeadStatus = (typeof LEAD_STATUSES)[number]["value"];
export const LEAD_STATUS_VALUES = values(LEAD_STATUSES);

export const ASSIGNMENT_STATUSES = [
  { value: "propuesto", label: "Propuesto" },
  { value: "contactado", label: "Contactado" },
  { value: "activo", label: "Activo" },
  { value: "finalizado", label: "Finalizado" },
  { value: "cancelado", label: "Cancelado" },
] as const satisfies readonly Option[];
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number]["value"];
export const ASSIGNMENT_STATUS_VALUES = values(ASSIGNMENT_STATUSES);
