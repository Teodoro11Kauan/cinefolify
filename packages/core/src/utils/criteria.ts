/**
 * Critérios de avaliação (Roteiro, Atuação, ...). Os globais têm user_id null;
 * cada pessoa pode criar os seus. Numa review/lista o JSON gravado é
 * `[{ id, name, value, weight }]` e a nota geral sai da média ponderada.
 */

export interface CriterionDef {
  id: string;
  name: string;
  weight: number | null;
  sort_order?: number | null;
  user_id?: string | null;
  color?: string | null;
}

export interface CriterionScore {
  id: string;
  name: string;
  /** 0–10, passo 0.5 */
  value: number;
  weight: number;
}

/** Lê o JSON salvo (aceita formatos antigos/quebrados sem estourar). */
export function parseCriteriaScores(raw: unknown): CriterionScore[] {
  if (!Array.isArray(raw)) return [];
  const out: CriterionScore[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const it = item as Record<string, unknown>;
    const value = Number(it.value ?? it.score);
    const name = typeof it.name === 'string' ? it.name : null;
    const id = typeof it.id === 'string' ? it.id : name;
    if (!id || !name || !Number.isFinite(value)) continue;
    const weight = Number(it.weight);
    out.push({ id, name, value: clampScore(value), weight: Number.isFinite(weight) && weight > 0 ? weight : 1 });
  }
  return out;
}

export function clampScore(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.round(Math.min(10, Math.max(0, v)) * 2) / 2;
}

/** Média ponderada arredondada para 0.5 (a escala da nota geral). */
export function weightedScore(scores: Pick<CriterionScore, 'value' | 'weight'>[]): number | null {
  const valid = scores.filter((s) => Number.isFinite(s.value));
  if (!valid.length) return null;
  const totalWeight = valid.reduce((s, c) => s + (c.weight > 0 ? c.weight : 1), 0);
  const sum = valid.reduce((s, c) => s + c.value * (c.weight > 0 ? c.weight : 1), 0);
  return clampScore(sum / totalWeight);
}

/** Globais primeiro (ordem do banco), depois os da pessoa por nome. */
export function sortCriteria<T extends CriterionDef>(defs: T[]): T[] {
  return [...defs].sort((a, b) => {
    const ga = a.user_id ? 1 : 0;
    const gb = b.user_id ? 1 : 0;
    if (ga !== gb) return ga - gb;
    const so = (a.sort_order ?? 999) - (b.sort_order ?? 999);
    return so || a.name.localeCompare(b.name, 'pt-BR');
  });
}
