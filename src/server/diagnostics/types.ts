import type { DiagnosticOutput } from "@/server/db/schema";

/** Datos estructurados que recibe cualquier proveedor de diagnóstico. */
export type DiagnosticInput = {
  project: {
    name: string;
    locality: string;
    province: string;
    sector: string;
    sectorLabel: string;
    stage: string;
    stageLabel: string;
    problem: string;
    offering: string;
    valueProposition: string;
    targetCustomer: string;
    currentSales: string | null;
    revenueRange: string | null;
    revenueLabel: string | null;
    customersRange: string | null;
    customersLabel: string | null;
    teamSize: string | null;
    teamLabel: string | null;
    resources: string | null;
    salesChannels: string[];
    salesChannelLabels: string[];
    challenges: string | null;
    goal: string;
    hasWebsite: boolean;
    hasSocials: boolean;
  };
  needs: { area: string; label: string; priority: number; detail: string | null }[];
  mainNeed: string | null;
};

export type CriterionConfig = {
  id: string;
  key: string;
  name: string;
  description: string;
  guidance: string | null;
  weight: number;
  maxScore: number;
};

export type BandConfig = { key: string; label: string; minScore: number; maxScore: number };

export type CriterionScore = { key: string; score: number; rationale: string };

export type ProviderResult = {
  scores: CriterionScore[];
  output: DiagnosticOutput;
  model: string | null;
};

export interface DiagnosticProvider {
  /** Identificador persistido en ai_diagnostics.provider */
  readonly id: string;
  /** Versión de prompt / reglas: permite comparar resultados entre versiones. */
  readonly promptVersion: string;
  run(input: DiagnosticInput, criteria: CriterionConfig[]): Promise<ProviderResult>;
}

export const DIAGNOSTIC_DISCLAIMER =
  "Diagnóstico preliminar generado mediante IA. No constituye una evaluación profesional definitiva.";
