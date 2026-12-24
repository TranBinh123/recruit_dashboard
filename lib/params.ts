import { ObjectType, OBJECTS, OBJECT_LABELS, Stage, STAGES } from './domain';
import { Filters } from './stats';

export const SLUG: Record<ObjectType, string> = {
  co_huu: 'co-huu',
  dich_vu: 'dich-vu',
  dich_vu_tet: 'dich-vu-tet',
};

export function objectFromSlug(slug: string): ObjectType | null {
  return OBJECTS.find((o) => SLUG[o] === slug) ?? null;
}

export type Raw = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : undefined;
}

function parseDay(v: string | undefined): Date | undefined {
  if (!v) return undefined;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
}

export function filtersFromParams(p: Raw, object?: ObjectType): Filters {
  return {
    object,
    from: parseDay(first(p.from)),
    to: parseDay(first(p.to)),
    department: first(p.department),
    position: first(p.position),
    source: first(p.source),
  };
}

export function stageFromParam(v: string | undefined): Stage | undefined {
  return STAGES.find((s) => s === v);
}

export { OBJECT_LABELS };
