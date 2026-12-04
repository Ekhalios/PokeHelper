import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { TYPE_ABILITY_TEXT } from '../lib/abilityEffects';
import { CATEGORY_FR } from '../lib/typeInfo';
import type { GameData } from '../lib/types';
import { TypeBadge } from './TypeBadge';

export type InfoRef = { kind: 'move' | 'ability' | 'item'; id: string };

interface Ctx { data: GameData; pinned: InfoRef | null; setPinned: (r: InfoRef | null) => void; }
const TooltipContext = createContext<Ctx | null>(null);

function useCtx(): Ctx {
  const ctx = useContext(TooltipContext);
  if (!ctx) throw new Error('TooltipProvider manquant');
  return ctx;
}

export function TooltipProvider({ data, children }: { data: GameData; children: ReactNode }) {
  const [pinned, setPinned] = useState<InfoRef | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPinned(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <TooltipContext.Provider value={{ data, pinned, setPinned }}>
      {children}
      {pinned && (
        <div className="pinned-tip" role="dialog" aria-label="Infobulle épinglée">
          <button type="button" className="close" aria-label="Fermer" onClick={() => setPinned(null)}>✕</button>
          <InfoCard kind={pinned.kind} id={pinned.id} />
        </div>
      )}
    </TooltipContext.Provider>
  );
}

export function useTooltip() {
  const { setPinned } = useCtx();
  return { pin: (ref: InfoRef) => setPinned(ref), unpin: () => setPinned(null) };
}

interface InfoProps { kind: InfoRef['kind']; id: string; children: ReactNode; pinOnClick?: boolean; className?: string; }

export function Info({ kind, id, children, pinOnClick = true, className }: InfoProps) {
  const { pinned, setPinned } = useCtx();
  const [hover, setHover] = useState(false);
  const isPinned = pinned?.kind === kind && pinned.id === id;
  return (
    <span
      className={`info ${className ?? ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={pinOnClick ? (e) => { e.stopPropagation(); setPinned(isPinned ? null : { kind, id }); } : undefined}
    >
      {children}
      {hover && !isPinned && <span className="tip"><InfoCard kind={kind} id={id} /></span>}
    </span>
  );
}

export function InfoCard({ kind, id }: InfoRef) {
  const { data } = useCtx();
  if (kind === 'move') {
    const mv = data.moves[id];
    if (!mv) return null;
    return (
      <span className="info-card" style={{ display: 'block' }}>
        <span className="info-title"><b>{mv.name}</b><TypeBadge type={mv.type} /><span className={`cat cat-${mv.category}`}>{CATEGORY_FR[mv.category]}</span></span>
        <span className="kv">
          <div><small>Puissance</small>{mv.power || '—'}</div>
          <div><small>Précision</small>{mv.accuracy === null ? '—' : `${mv.accuracy} %`}</div>
          <div><small>PP</small>{mv.pp}</div>
          <div><small>Priorité</small>{mv.priority > 0 ? `+${mv.priority}` : mv.priority}</div>
        </span>
        {mv.tags.length > 0 && <span style={{ display: 'block' }}>{mv.tags.map((t) => <span key={t} className="tag">{t}</span>)}</span>}
        {mv.effects.length > 0 && <span className="fx" style={{ display: 'block' }}><b>Effets :</b> {mv.effects.join(' · ')}</span>}
        {mv.description && <span className="fx muted" style={{ display: 'block' }}>« {mv.description} »</span>}
      </span>
    );
  }
  if (kind === 'ability') {
    const ab = data.abilities[id];
    if (!ab) return null;
    const precise = TYPE_ABILITY_TEXT[id];
    const holders = Object.entries(data.randbats)
      .filter(([, rb]) => rb.roles.some((r) => r.abilities.includes(id)))
      .map(([pid]) => data.pokemon[pid]?.name)
      .filter(Boolean)
      .slice(0, 8);
    return (
      <span className="info-card" style={{ display: 'block' }}>
        <span className="info-title"><b>{ab.name}</b></span>
        {precise && <span style={{ display: 'block', marginTop: 4 }}><span className="tag">Modifie le calcul des types</span> {precise}</span>}
        {ab.description && <span className="fx muted" style={{ display: 'block' }}>« {ab.description} »</span>}
        {holders.length > 0 && <span className="fx muted" style={{ display: 'block' }}>En Random Battle : {holders.join(', ')}</span>}
      </span>
    );
  }
  const it = data.items[id];
  if (!it) return null;
  return (
    <span className="info-card" style={{ display: 'block' }}>
      <span className="info-title"><b>{it.name}</b></span>
      {it.description && <span className="fx muted" style={{ display: 'block' }}>{it.description}</span>}
    </span>
  );
}
