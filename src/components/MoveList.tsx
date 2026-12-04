import type { CSSProperties } from 'react';
import { formatMult } from '../lib/format';
import type { AttackView } from '../lib/matchup';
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
  pinnable?: boolean;
  pinned?: string[];
  onTogglePin?: (moveId: string) => void;
  onShowAll?: () => void;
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

export function MoveList({ title, subtitle, attack, data, pinnable = false, pinned = [], onTogglePin, onShowAll, emptyText, note }: Props) {
  const rows = attack
    ? [
      ...attack.damaging.map((l) => ({ moveId: l.moveId, multiplier: l.multiplier as number | null })),
      ...attack.status.map((id) => ({ moveId: id, multiplier: null as number | null })),
    ]
    : [];
  const listKey = rows.map((r) => `${r.moveId}:${r.multiplier}`).join('|');

  return (
    <section className="panel" aria-label={title}>
      <header className="panel-head">
        <h3>{title}</h3>
        {attack && subtitle && <p>{subtitle}</p>}
      </header>
      {!attack ? <div className="note">{emptyText}</div> : (
        <>
          <ol className="moves" key={listKey}>
            {rows.map(({ moveId, multiplier }, i) => {
              const mv = data.moves[moveId];
              const isPinned = pinned.includes(moveId);
              const style = { '--t': TYPE_INFO[mv.type].color, animationDelay: `${i * 35}ms` } as CSSProperties;
              return (
                <li
                  key={moveId}
                  className={`move ${multClass(multiplier)}${pinnable ? ' pinnable' : ''}${isPinned ? ' pinned' : ''}`}
                  style={style}
                  onClick={pinnable ? () => onTogglePin?.(moveId) : undefined}
                  title={pinnable ? (isPinned ? 'Retirer de mes attaques' : 'Marquer comme une de mes attaques') : undefined}
                >
                  <span className="move-name">
                    <Info kind="move" id={moveId} pinOnClick={!pinnable}>{mv.name}</Info>
                    {isPinned && <span className="pin" aria-label="épinglée">●</span>}
                    {multiplier === null && mv.effects[0] && <small>{mv.effects[0]}</small>}
                  </span>
                  <TypeBadge type={mv.type} small />
                  <CategoryIcon category={mv.category} />
                  <span className="pow">{mv.power || '—'}</span>
                  <span className="mult">{multiplier === null ? 'statut' : formatMult(multiplier)}</span>
                </li>
              );
            })}
          </ol>
          {note && <div className="note warn">{note}</div>}
          {attack.hiddenCount > 0 && (
            <button type="button" className="link note" onClick={onShowAll}>Tout afficher ({attack.hiddenCount} masquées)</button>
          )}
        </>
      )}
    </section>
  );
}
