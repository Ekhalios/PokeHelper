import type { DefenseSummary } from '../lib/defense';
import { formatMult } from '../lib/format';
import { TypeBadge } from './TypeBadge';

interface Props { title: string; summary: DefenseSummary | null; warnNames: string[]; }

export function DefenseSummaryCard({ title, summary, warnNames }: Props) {
  return (
    <section className="card" aria-label={title}>
      <span className="lbl">{title}</span>
      {!summary ? <div className="note">—</div> : (
        <>
          <div className="def-row"><span>Faible</span>{summary.weak.length ? summary.weak.map((w) => <TypeBadge key={w.type} type={w.type} suffix={formatMult(w.mult)} />) : <span className="muted">aucune</span>}</div>
          <div className="def-row"><span>Résiste</span>{summary.resist.length ? summary.resist.map((r) => <TypeBadge key={r.type} type={r.type} suffix={formatMult(r.mult)} />) : <span className="muted">aucune</span>}</div>
          <div className="def-row"><span>Immunisé</span>{summary.immune.length ? summary.immune.map((t) => <TypeBadge key={t} type={t} />) : <span className="muted">aucune</span>}</div>
          {warnNames.length > 0 && <div className="note warn">⚠ Talent possible qui change ce calcul : {warnNames.join(', ')}. Clique dessus sur la carte pour l'appliquer.</div>}
        </>
      )}
    </section>
  );
}
