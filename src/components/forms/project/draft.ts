export const DRAFT_KEY = "hub_project_draft_v1";

export type Draft = {
  contactName: string;
  name: string;
  locality: string;
  province: string;
  contactEmail: string;
  contactPhone: string;
  socials: string;
  website: string;
  sector: string;
  stage: string;
  problem: string;
  offering: string;
  valueProposition: string;
  targetCustomer: string;
  currentSales: string;
  revenueRange: string;
  customersRange: string;
  teamSize: string;
  resources: string;
  salesChannels: string[];
  challenges: string;
  needs: string[];
  mainNeed: string;
  needsOther: string;
  goal: string;
};

export const EMPTY_DRAFT: Draft = {
  contactName: "",
  name: "",
  locality: "",
  province: "Entre Ríos",
  contactEmail: "",
  contactPhone: "",
  socials: "",
  website: "",
  sector: "",
  stage: "",
  problem: "",
  offering: "",
  valueProposition: "",
  targetCustomer: "",
  currentSales: "",
  revenueRange: "",
  customersRange: "",
  teamSize: "",
  resources: "",
  salesChannels: [],
  challenges: "",
  needs: [],
  mainNeed: "",
  needsOther: "",
  goal: "",
};

export type StoredDraft = {
  data: Draft;
  step: number;
  leadId?: string;
  savedAt: number;
  startedAt: number;
};

export function loadDraft(): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft;
    // Los borradores viejos (más de 30 días) se descartan.
    if (Date.now() - parsed.savedAt > 30 * 86_400_000) return null;
    return { ...parsed, data: { ...EMPTY_DRAFT, ...parsed.data } };
  } catch {
    return null;
  }
}

export function saveDraft(draft: StoredDraft) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {}
}

/** Vacíos → undefined para que Zod aplique opcionales. */
export function toPayload(d: Draft) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) {
    if (Array.isArray(v)) out[k] = v;
    else if (typeof v === "string" && v.trim() !== "") out[k] = v;
  }
  return out;
}
