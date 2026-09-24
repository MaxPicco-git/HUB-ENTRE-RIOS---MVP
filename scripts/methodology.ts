/** Metodología inicial de evaluación (editable luego desde /admin/metodologia). */

export const CRITERIA = [
  {
    key: "problema",
    name: "Problema / necesidad",
    description: "Claridad y relevancia del problema que resuelve el proyecto.",
    guidance: "Puntúa alto si el problema es concreto, frecuente, afecta a un grupo identificable y tiene costo real para quien lo sufre.",
  },
  {
    key: "propuesta_valor",
    name: "Propuesta de valor",
    description: "Qué tan clara y diferencial es la solución frente a las alternativas.",
    guidance: "Puntúa alto si explica por qué un cliente elegiría esta opción y no otra, con diferenciales verificables.",
  },
  {
    key: "mercado",
    name: "Mercado",
    description: "Definición del cliente objetivo y tamaño/acceso al mercado.",
    guidance: "Puntúa alto si el cliente está segmentado, es alcanzable y el mercado tiene volumen o potencial de expansión.",
  },
  {
    key: "modelo_negocio",
    name: "Modelo de negocio",
    description: "Cómo genera ingresos y qué tan validado está ese modelo.",
    guidance: "Puntúa alto si hay precio, margen y recurrencia definidos y validados con ventas reales.",
  },
  {
    key: "ventas",
    name: "Ventas",
    description: "Tracción comercial, canales y proceso de venta.",
    guidance: "Puntúa alto si hay clientes recurrentes, más de un canal activo y un proceso comercial repetible.",
  },
  {
    key: "finanzas",
    name: "Finanzas",
    description: "Nivel de facturación, orden financiero y recursos disponibles.",
    guidance: "Puntúa alto si hay facturación sostenida, conocimiento de costos y recursos para ejecutar el próximo paso.",
  },
  {
    key: "equipo",
    name: "Equipo",
    description: "Capacidades, dedicación y complementariedad del equipo.",
    guidance: "Puntúa alto si el equipo cubre las funciones clave (producto, ventas, gestión) y no depende de una sola persona.",
  },
  {
    key: "innovacion",
    name: "Innovación",
    description: "Grado de novedad en producto, proceso o modelo.",
    guidance: "Puntúa alto si introduce algo nuevo para su mercado o territorio, no solo mejoras incrementales.",
  },
  {
    key: "tecnologia",
    name: "Tecnología / IA",
    description: "Uso actual y potencial de tecnología e inteligencia artificial.",
    guidance: "Puntúa alto si la tecnología es parte del producto u operación, o si hay un plan claro para incorporarla.",
  },
  {
    key: "crecimiento",
    name: "Potencial de crecimiento",
    description: "Capacidad de escalar en ventas, mercados o impacto.",
    guidance: "Puntúa alto si el objetivo es ambicioso y medible, y el modelo permite crecer sin que los costos crezcan igual.",
  },
] as const;

export const BANDS = [
  { key: "inicial", label: "Inicial", minScore: 0, maxScore: 39, description: "Proyecto en etapa temprana o con bases a construir." },
  { key: "en-desarrollo", label: "En desarrollo", minScore: 40, maxScore: 59, description: "Bases presentes, con aspectos clave a fortalecer." },
  { key: "potencial", label: "Potencial de crecimiento", minScore: 60, maxScore: 79, description: "Proyecto sólido con oportunidades claras de crecimiento." },
  { key: "alto-potencial", label: "Alto potencial", minScore: 80, maxScore: 100, description: "Proyecto maduro, listo para escalar o recibir inversión." },
] as const;
