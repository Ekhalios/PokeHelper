import { useEffect, useState, type CSSProperties } from 'react';
import { koLabel, type DamageResult } from '../lib/damage';
import { formatMult } from '../lib/format';
import type { AttackView } from '../lib/matchup';
import { MAX_PINS } from '../lib/matchupState';
import { TYPE_INFO } from '../lib/typeInfo';
import type { GameData } from '../lib/types';
import { CategoryIcon } from './CategoryIcon';
import { Info } from './Tooltip';
import { TypeBadge } from './TypeBadge';

interface Props {
  title: string;
  subtitle?: string;
  attack: AttackView | null;
  data: GameData;
  /** Liste de mes attaques : on peut y choisir les 4 de son set. */
  pinnable?: boolean;
  pinned?: string[];
  onTogglePin?: (moveId: string) => void;
  onClearPins?: () => void;
  emptyText: string;
  note?: string;
}

function multClass(m: number | null): string {
  if (m === null) return 'm-status';
  if (m === 0) return 'm0';
  if (m >= 4) return 'm-x4';
  if (m > 1) return 'm-high';
  if (m < 1) return 'm-low';
  return 'm1';
}

const pct = (n: number) => String(n).replace('.', ',');

function DamageCell({ damage }: { damage: DamageResult | null }) {
  if (!damage) return <span className="dmg muted">—</span>;
  if (damage.maxPct === 0) return <span className="dmg muted">aucun dégât</span>;
  const ko = koLabel(damage);
  const koClass = damage.koHits === 1 ? 'ko-1' : damage.koHits === 2 ? 'ko-2' : 'ko-n';
  const title = damage.details.length
    ? damage.details.map((d) => `${d.label} : ${pct(d.minPct)}–${pct(d.maxPct)} %`).join('\n')
    : undefined;
  return (
    <span className="dmg" title={title}>
      <span className="dmg-bar" aria-hidden>
        <i className="max" style={{ width: `${Math.min(100, damage.maxPct)}%` }} />
        <i className="min" style={{ width: `${Math.min(100, damage.minPct)}%` }} />
      </span>
      <b>{pct(damage.minPct)}–{pct(damage.maxPct)} %</b>
      {ko && <em className={`ko ${koClass}`}>{ko}</em>}
    </span>
  );
}

export function MoveList({ title, subtitle, attack, data, pinnable = false, pinned = [], onTogglePin, onClearPins, emptyText, note }: Props) {
  const complete = pinnable && pinned.length >= MAX_PINS;
  const [editing, setEditing] = useState(false);
  // Dès que le set est complet, on replie la liste sur les 4 attaques choisies.
  useEffect(() => { if (complete) setEditing(false); }, [complete]);
  const collapsed = complete && !editing;

  const allRows = attack
    ? [
      ...attack.damaging.map((l) => ({ moveId: l.moveId, multiplier: l.multiplier as number | null, damage: l.damage })),
      ...attack.status.map((id) => ({ moveId: id, multiplier: null as number | null, damage: undefined as DamageResult | null | undefined })),
    ]
    : [];
  const rows = collapsed ? allRows.filter((r) => pinned.includes(r.moveId)) : allRows;
  const withDamage = allRows.some((r) => r.damage !== undefined);
  const listKey = `${collapsed}|${allRows.map((r) => `${r.moveId}:${r.multiplier}`).join('|')}`;

  const pinSubtitle = !pinnable ? subtitle
    : complete
      ? (collapsed ? 'Ton set de 4 attaques.' : 'Retire une attaque pour en choisir une autre.')
      : `Sélectionne tes 4 attaques : ${pinned.length}/${MAX_PINS}`;

  return (
    <section className="panel" aria-label={title}>
      <header className="panel-head">
        <h3>{title}</h3>
        {attack && pinSubtitle && <p className={pinnable && !complete ? 'pin-count' : undefined}>{pinSubtitle}</p>}
      </header>
      {!attack ? <div className="note">{emptyText}</div> : (
        <>
          <ol className={`moves${withDamage ? ' has-dmg' : ''}`} key={listKey}>
            {rows.map(({ moveId, multiplier, damage }, i) => {
              const mv = data.moves[moveId];
              const isPinned = pinned.includes(moveId);
              const locked = pinnable && complete && !isPinned;
              const style = { '--t': TYPE_INFO[mv.type].color, animationDelay: `${i * 35}ms` } as CSSProperties;
              return (
                <li
                  key={moveId}
                  className={`move ${multClass(multiplier)}${pinnable ? ' pinnable' : ''}${isPinned ? ' pinned' : ''}${locked ? ' locked' : ''}`}
                  style={style}
                  onClick={pinnable && !locked ? () => onTogglePin?.(moveId) : undefined}
                  aria-pressed={pinnable ? isPinned : undefined}
                >
                  <span className="move-name">
                    {pinnable && <span className={`pick${isPinned ? ' on' : ''}`} aria-hidden>{isPinned ? '✓' : ''}</span>}
                    <Info kind="move" id={moveId} pinOnClick={!pinnable}>{mv.name}</Info>
                    {multiplier === null && mv.effects[0] && <small>{mv.effects[0]}</small>}
                  </span>
                  <TypeBadge type={mv.type} small />
                  <CategoryIcon category={mv.category} />
                  {withDamage
                    ? (multiplier === null ? <span className="dmg" /> : <DamageCell damage={damage ?? null} />)
                    : <span className="pow">{mv.power || '—'}</span>}
                  <span className="mult">{multiplier === null ? 'statut' : formatMult(multiplier)}</span>
                </li>
              );
            })}
          </ol>
          {note && <div className="note warn">{note}</div>}
          {pinnable && pinned.length > 0 && (
            <div className="pin-actions">
              {complete && (
                <button type="button" className="btn small" onClick={() => setEditing((e) => !e)}>
                  {collapsed ? 'Modifier mes attaques' : 'Terminé'}
                </button>
              )}
              <button type="button" className="link" onClick={onClearPins}>Effacer mon set</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
