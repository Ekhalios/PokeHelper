import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { typeColors } from '../lib/theme';
import { Sprite } from './Sprite';
import { loadLearnsets } from '../data/loadData';
import { defenseSummary } from '../lib/defense';
import { evolutionStages } from '../lib/evolution';
import type { SideKey } from '../lib/matchupState';
import { getSetInfo } from '../lib/sets';
import { CATEGORY_FR, STAT_KEYS, STAT_LABELS, TYPE_INFO, TYPES } from '../lib/typeInfo';
import type { GameData, Learnsets, MoveCategory } from '../lib/types';
import { DefenseSummaryCard } from './DefenseSummary';
import { Info } from './Tooltip';
import { TypeBadge } from './TypeBadge';

interface Props {
  data: GameData;
  pokemonId: string;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onAssign: (id: string, side: SideKey) => void;
  learnsetsLoader?: () => Promise<Learnsets>;
}

type Tab = 'resume' | 'rb' | 'attaques';

function statColor(v: number): string {
  if (v < 60) return '#e57373';
  if (v < 90) return '#e3b25a';
  if (v < 120) return '#c9d36b';
  return '#7ee2a0';
}

export function PokemonPanel({ data, pokemonId, onClose, onNavigate, onAssign, learnsetsLoader = loadLearnsets }: Props) {
  const p = data.pokemon[pokemonId];
  const [tab, setTab] = useState<Tab>('resume');
  const [learnset, setLearnset] = useState<string[] | null>(null);
  const [learnError, setLearnError] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [byPower, setByPower] = useState(false);

  useEffect(() => {
    if (tab !== 'attaques') return;
    setLearnError(false);
    learnsetsLoader().then((ls) => setLearnset(ls[pokemonId] ?? [])).catch(() => setLearnError(true));
  }, [tab, pokemonId, learnsetsLoader]);

  const moves = useMemo(() => {
    let list = (learnset ?? []).map((id) => data.moves[id]).filter(Boolean);
    if (typeFilter) list = list.filter((m) => m.type === typeFilter);
    if (catFilter) list = list.filter((m) => m.category === catFilter);
    if (byPower) list = [...list].sort((a, b) => b.power - a.power);
    return list;
  }, [learnset, data.moves, typeFilter, catFilter, byPower]);

  if (!p) return null;
  const set = getSetInfo(data, pokemonId);
  const total = STAT_KEYS.reduce((s, k) => s + p.baseStats[k], 0);
  const stages = evolutionStages(data, pokemonId);

  return (
    <aside className="sheet" aria-label={`Fiche de ${p.name}`} style={{ '--c1': typeColors(p.types)[0], '--c2': typeColors(p.types)[1] } as CSSProperties}>
      <button type="button" className="close" aria-label="Fermer la fiche" onClick={onClose}>✕</button>
      <div className="sheet-head">
        <div className="stage small"><div className="platform" /><Sprite key={p.id} className="sprite-big" src={p.sprite} fallback={p.spriteStatic} /></div>
        <div>
          <div className="muted">N° {p.num} · {p.genus} · Gén. {p.gen}</div>
          <h2>{p.name}</h2>
          <div>{p.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
          <div className="muted" style={{ fontSize: 12 }}>{String(p.heightm).replace('.', ',')} m · {String(p.weightkg).replace('.', ',')} kg</div>
          <div className="sheet-actions">
            <button type="button" className="btn" onClick={() => onAssign(p.id, 'me')}>→ Moi</button>{' '}
            <button type="button" className="btn" onClick={() => onAssign(p.id, 'them')}>→ Adversaire</button>
          </div>
        </div>
      </div>

      {p.formes.length > 1 && (
        <div style={{ marginTop: 8 }}>
          {p.formes.map((f) => (
            <button key={f} type="button" className={`chip${f === p.id ? ' active' : ''}`} onClick={() => onNavigate(f)}>
              {data.pokemon[f]?.name ?? f}
            </button>
          ))}
        </div>
      )}

      <div className="tabs" role="tablist">
        <button type="button" className={tab === 'resume' ? 'on' : ''} onClick={() => setTab('resume')}>Résumé</button>
        <button type="button" className={tab === 'rb' ? 'on' : ''} onClick={() => setTab('rb')}>Random Battle</button>
        <button type="button" className={tab === 'attaques' ? 'on' : ''} onClick={() => setTab('attaques')}>Attaques</button>
      </div>

      {tab === 'resume' && (
        <>
          <span className="lbl">Stats de base · <span>Total {total}</span></span>
          {STAT_KEYS.map((k) => (
            <div key={k} className="stat-row">
              <span>{STAT_LABELS[k]}</span><b>{p.baseStats[k]}</b>
              <div className="stat-bar" style={{ width: `${Math.min(100, (p.baseStats[k] / 200) * 100)}%`, background: statColor(p.baseStats[k]) }} />
            </div>
          ))}

          <span className="lbl">Talents</span>
          {[...p.abilities, ...(p.hiddenAbility ? [p.hiddenAbility] : [])].map((a) => (
            <div key={a} className="ability-box">
              <b><Info kind="ability" id={a}>{data.abilities[a]?.name ?? a}</Info></b>
              {a === p.hiddenAbility && <span className="chip" style={{ marginLeft: 6 }}>caché</span>}
              <div className="muted">{data.abilities[a]?.description}</div>
            </div>
          ))}

          <div style={{ marginTop: 8 }}>
            <DefenseSummaryCard title="Faiblesses / résistances" summary={defenseSummary(p.types)} warnNames={[]} />
          </div>

          {stages.length > 1 && (
            <>
              <span className="lbl">Évolutions</span>
              <div className="evo">
                {stages.map((stage, i) => (
                  <Fragment key={i}>
                    {i > 0 && <span className="muted">→ <span>{stage.map((s) => s.evoLabel).filter(Boolean).join(' / ')}</span> →</span>}
                    {stage.map((s) => (
                      <button key={s.id} type="button" className={`chip${s.id === p.id ? ' active' : ''}`} onClick={() => onNavigate(s.id)}>{s.name}</button>
                    ))}
                  </Fragment>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'rb' && (
        set.inRandbats ? set.roles.map((r) => (
          <div key={r.name} className="role">
            <b>{r.name}</b> · N.{set.level}
            <div><span className="muted">Attaques : </span>{r.moves.map((m, i) => <span key={m}>{i > 0 && ', '}<Info kind="move" id={m}>{data.moves[m]?.name ?? m}</Info></span>)}</div>
            <div><span className="muted">Talents : </span>{r.abilities.map((a, i) => <span key={a}>{i > 0 && ', '}<Info kind="ability" id={a}>{data.abilities[a]?.name ?? a}</Info></span>)}</div>
            {r.items.length > 0 && <div><span className="muted">Objets : </span>{r.items.map((it, i) => <span key={it}>{i > 0 && ', '}<Info kind="item" id={it}>{data.items[it]?.name ?? it}</Info></span>)}</div>}
            {r.teraTypes.length > 0 && <div><span className="muted">Téra : </span>{r.teraTypes.map((t) => <TypeBadge key={t} type={t} />)}</div>}
          </div>
        )) : <div className="note">Ce Pokémon n'apparaît pas en Random Battle gén. 9.</div>
      )}

      {tab === 'attaques' && (
        <>
          <div className="filters">
            <select aria-label="Filtrer par type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">Tous les types</option>
              {TYPES.map((t) => <option key={t} value={t}>{TYPE_INFO[t].name}</option>)}
            </select>
            <select aria-label="Filtrer par catégorie" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="">Toutes catégories</option>
              {(Object.keys(CATEGORY_FR) as MoveCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_FR[c]}</option>)}
            </select>
            <button type="button" className="btn" aria-pressed={byPower} onClick={() => setByPower((b) => !b)}>Trier par puissance</button>
          </div>
          {learnError && <div className="note">Impossible de charger les attaques. Réessaie plus tard.</div>}
          {!learnError && learnset === null && <div className="note">Chargement…</div>}
          <ul className="moves">
            {moves.map((m) => (
              <li key={m.id} className="move-line">
                <span><Info kind="move" id={m.id}>{m.name}</Info></span>
                <span><TypeBadge type={m.type} /></span>
                <span className="muted">{m.power || '—'}</span>
                <span className={`cat cat-${m.category}`}>{CATEGORY_FR[m.category]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
