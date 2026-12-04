import type { AttackView } from '../lib/matchup';
import { formatMult } from '../lib/format';
import { CATEGORY_FR } from '../lib/typeInfo';
import type { GameData } from '../lib/types';
import { Info } from './Tooltip';

interface Props {
  title: string;
  attack: AttackView | null;
  data: GameData;
  pinnable?: boolean;
  pinned?: string[];
  onTogglePin?: (moveId: string) => void;
  onShowAll?: () => void;
  emptyText: string;
  note?: string;
}

function multClass(m: number): string {
  if (m === 0) return 'm0';
  if (m >= 4) return 'm-x4';
  if (m > 1) return 'm-high';
  if (m < 1) return 'm-low';
  return 'm1';
}

export function MoveList({ title, attack, data, pinnable = false, pinned = [], onTogglePin, onShowAll, emptyText, note }: Props) {
  return (
    <section className="card" aria-label={title}>
      <span className="lbl">{title}</span>
      {!attack ? <div className="note">{emptyText}</div> : (
        <>
          <ul className="moves">
            {attack.damaging.map(({ moveId, multiplier }) => {
              const mv = data.moves[moveId];
              const isPinned = pinned.includes(moveId);
              return (
                <li
                  key={moveId}
                  className={`move-line ${multClass(multiplier)}${pinnable ? ' pinnable' : ''}${isPinned ? ' pinned' : ''}`}
                  onClick={pinnable ? () => onTogglePin?.(moveId) : undefined}
                  title={pinnable ? (isPinned ? 'Retirer de mes attaques' : 'Marquer comme une de mes attaques') : undefined}
                >
                  <span><Info kind="move" id={moveId} pinOnClick={!pinnable}>{mv.name}</Info>{isPinned ? ' 📌' : ''}</span>
                  <span className={`cat cat-${mv.category}`}>{CATEGORY_FR[mv.category]}</span>
                  <span className="muted">{mv.power || '—'}</span>
                  <span className="mult">{formatMult(multiplier)}</span>
                </li>
              );
            })}
          </ul>
          {attack.status.length > 0 && (
            <div className="note">
              Statut :{' '}
              {attack.status.map((id, i) => (
                <span key={id}>
                  {i > 0 && ', '}
                  <span
                    className={pinnable ? 'pinnable' : undefined}
                    onClick={pinnable ? () => onTogglePin?.(id) : undefined}
                  >
                    <Info kind="move" id={id} pinOnClick={!pinnable}>{data.moves[id].name}</Info>{pinned.includes(id) ? ' 📌' : ''}
                  </span>
                </span>
              ))}
            </div>
          )}
          {note && <div className="note warn">{note}</div>}
          {attack.hiddenCount > 0 && (
            <button type="button" className="link note" onClick={onShowAll}>Tout afficher ({attack.hiddenCount} masquées)</button>
          )}
          {pinnable && pinned.length === 0 && (
            <div className="note">Clique sur tes vraies attaques (4 max) pour masquer les autres.</div>
          )}
        </>
      )}
    </section>
  );
}
