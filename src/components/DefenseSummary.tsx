import type { CSSProperties } from 'react';
import type { DefenseSummary } from '../lib/defense';
import { formatMult } from '../lib/format';
import { typeIcon } from '../lib/typeIcons';
import { TYPE_INFO } from '../lib/typeInfo';
import type { TypeId } from '../lib/types';

interface Props { title: string; summary: DefenseSummary | null; warnNames: string[]; }

function Tile({ type, mult, kind, index }: { type: TypeId; mult: number; kind: string; index: number }) {
  const label = `${TYPE_INFO[type].name} ${formatMult(mult)}`;
  const style = { '--t': TYPE_INFO[type].color, animationDelay: `${index * 30}ms` } as CSSProperties;
  return (
    <span className={`tile ${kind}${mult >= 4 ? ' x4' : ''}${mult > 0 && mult <= 0.25 ? ' x025' : ''}`} style={style} aria-label={label} title={label}>
      {typeIcon(type) && <img className="tb-icon" src={typeIcon(type)} alt="" draggable={false} />}
      <span className="tile-name">{TYPE_INFO[type].name}</span>
      <b>{formatMult(mult)}</b>
    </span>
  );
}

export function DefenseSummaryCard({ title, summary, warnNames }: Props) {
  return (
    <section className="panel" aria-label={title}>
      <header className="panel-head"><h3>{title}</h3></header>
      {!summary ? <div className="note">—</div> : (
        <div className="def" key={JSON.stringify(summary)}>
          <div className="def-group">
            <span className="def-label weak">Faible</span>
            <div className="tiles">
              {summary.weak.length ? summary.weak.map((w, i) => <Tile key={w.type} type={w.type} mult={w.mult} kind="weak" index={i} />) : <span className="muted">aucune</span>}
            </div>
          </div>
          <div className="def-group">
            <span className="def-label resist">Résiste</span>
            <div className="tiles">
              {summary.resist.length ? summary.resist.map((r, i) => <Tile key={r.type} type={r.type} mult={r.mult} kind="resist" index={i} />) : <span className="muted">aucune</span>}
            </div>
          </div>
          <div className="def-group">
            <span className="def-label immune">Immunisé</span>
            <div className="tiles">
              {summary.immune.length ? summary.immune.map((t, i) => <Tile key={t} type={t} mult={0} kind="immune" index={i} />) : <span className="muted">aucune</span>}
            </div>
          </div>
          {warnNames.length > 0 && <div className="note warn">⚠ Talent possible qui change ce calcul : {warnNames.join(', ')}. Clique dessus sur la carte pour l'appliquer.</div>}
        </div>
      )}
    </section>
  );
}
