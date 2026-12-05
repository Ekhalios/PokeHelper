import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type ReactNode } from 'react';
import type { FeedState, useSwitchAction } from '../hooks/useExtensionFeed';
import { createPortal } from 'react-dom';
import { koLabel, type DamageResult } from '../lib/damage';
import type { DefenseSummary } from '../lib/defense';
import { formatMult } from '../lib/format';
import type { AttackView, MatchupView, SideView } from '../lib/matchup';
import type { MatchupAction, MatchupState, Side, SideKey } from '../lib/matchupState';
import type { SearchEntry } from '../lib/search';
import { typeColors } from '../lib/theme';
import { STAT_KEYS, STAT_SHORT, TYPE_INFO } from '../lib/typeInfo';
import type { GameData, TeraType } from '../lib/types';
import { CategoryIcon } from './CategoryIcon';
import { SearchPalette } from './SearchPalette';
import { Sprite } from './Sprite';
import { Info } from './Tooltip';
import { TypeBadge, TypeIcon } from './TypeBadge';
import { typeIcon } from '../lib/typeIcons';
import { assessView, type Assessment, type TeamOption } from '../lib/team';
import { fieldChips } from '../lib/fieldLabels';

const STATUS_FR: Record<string, string> = { brn: 'Brûlé', par: 'Paralysé', psn: 'Empoisonné', tox: 'Gr. empoisonné', slp: 'Endormi', frz: 'Gelé' };
const BOOST_FR: Record<string, string> = { atk: 'Atq', def: 'Déf', spa: 'AtqS', spd: 'DéfS', spe: 'Vit' };
const pct = (n: number) => String(n).replace('.', ',');

/** Échelle bornée : on réduit pour tenir, et on agrandit (un peu) pour remplir l'espace. */
const MIN_SCALE = 0.6;
const MAX_SCALE = 1.35;

/**
 * Ajuste le contenu (transform: scale) à la hauteur du panneau.
 * La hauteur dépend de l'échelle (la largeur de mise en page change avec elle, et des lignes
 * peuvent passer à la ligne) : pour ne jamais osciller, on réduit toujours en cas de
 * débordement, mais on n'agrandit qu'au changement de contenu ou de taille du panneau,
 * jamais en réaction à notre propre changement d'échelle.
 */
function useFitToHeight(contentKey: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  const canGrow = useRef(true);

  const measure = useRef(() => {});
  measure.current = () => {
    const el = ref.current;
    if (!el) return;
    const h = el.offsetHeight;
    if (!h) return;
    const ideal = Math.min(MAX_SCALE, Math.max(MIN_SCALE, (window.innerHeight - 4) / h));
    const grow = canGrow.current;
    canGrow.current = false;
    setFit((prev) => {
      let scale = prev.scale;
      if (ideal < prev.scale - 0.002) scale = ideal; // déborde : on réduit
      else if (grow && ideal > prev.scale + 0.01) scale = ideal; // place libre après un vrai changement
      return scale !== prev.scale || Math.abs(prev.height - h) > 1 ? { scale, height: h } : prev;
    });
  };

  // Contenu changé : un ajustement libre (dans les deux sens).
  useLayoutEffect(() => {
    canGrow.current = true;
    measure.current();
  }, [contentKey]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => measure.current());
    ro.observe(el);
    const onResize = () => { canGrow.current = true; measure.current(); };
    window.addEventListener('resize', onResize);
    return () => { ro.disconnect(); window.removeEventListener('resize', onResize); };
  }, []);
  return { ref, ...fit };
}

function Status({ feed }: { feed: FeedState | null }) {
  if (!feed || feed.status === 'waiting') return <span className="x-status waiting" title="En attente d'un combat Showdown"><i />En attente</span>;
  if (feed.status === 'error') return <span className="x-status error" title="Lecture du combat impossible : Showdown a peut-être changé"><i />Lecture impossible</span>;
  return <span className="x-status on"><i />Tour {Math.max(0, feed.snapshot.turn)}</span>;
}

function CompactSide({ sideKey, side, view, data, dispatch, onOpen, fair = false }: {
  sideKey: SideKey; side: Side; view: SideView; data: GameData; dispatch: Dispatch<MatchupAction>; onOpen: (id: string) => void;
  /** Mode équitable : stats de base, et objet adverse seulement s'il a été révélé. */
  fair?: boolean;
}) {
  const [c1, c2] = typeColors(view.defTypes.length ? view.defTypes : view.baseTypes);
  const style = { '--c1': c1, '--c2': c2 } as CSSProperties;
  const p = view.pokemon;
  const label = sideKey === 'me' ? 'Moi' : 'Adversaire';
  if (!p || !view.set) {
    return (
      <section className={`x-side x-${sideKey}`} aria-label={label} style={style}>
        <span className="x-label">{label}</span>
        <p className="x-empty">{side.live?.unknownSpecies ? `Non reconnu : ${side.live.unknownSpecies}` : 'En attente…'}</p>
      </section>
    );
  }
  const live = side.live;
  const hp = live?.hpPercent ?? 100;
  const itemIds = live?.item ? [live.item] : fair && sideKey === 'them' ? [] : view.set.items;
  const abilities = live && view.activeAbility ? [view.activeAbility] : view.possibleAbilities;
  const setTera = (t: TeraType) => dispatch({ type: 'setTera', side: sideKey, tera: side.tera === t ? null : t });
  return (
    <section className={`x-side x-${sideKey}`} aria-label={label} style={style}>
      <div className="x-top">
        <div className="x-stage"><Sprite key={p.id} className="x-sprite" src={sideKey === 'me' ? p.spriteBack : p.sprite} fallback={p.spriteStatic} /></div>
        <div className="x-id">
          <button type="button" className="x-name" onClick={() => onOpen(p.id)} title="Ouvrir la fiche">{p.name}</button>
          <span className="x-lvl">N.{view.set.level}{view.set.estimated ? ' · estimation' : ''}</span>
          <div className={`x-hp ${hp > 50 ? 'ok' : hp > 20 ? 'mid' : 'low'}`}><span><i style={{ width: `${hp}%` }} /></span><b>{pct(hp)} %</b></div>
        </div>
      </div>
      <div className="x-types">
        {p.types.map((t) => <TypeBadge key={t} type={t} small active={side.tera && side.tera !== 'Stellar' ? false : undefined} />)}
        {side.tera && <><span className="x-arrow">→</span><TypeBadge type={side.tera} small active /></>}
        {live?.status && <span className={`cond st-${live.status}`}>{STATUS_FR[live.status] ?? live.status}</span>}
        {live && Object.entries(live.boosts).map(([k, n]) => (
          <span key={k} className={`cond ${n! > 0 ? 'up' : 'down'}`}>{n! > 0 ? '+' : ''}{n} {BOOST_FR[k] ?? k}</span>
        ))}
      </div>
      <div className="x-line">
        <span className="x-k">Talent</span>
        {abilities.map((a) => (
          <button key={a} type="button" className={`x-chip${view.activeAbility === a ? ' active' : ''}`} onClick={() => dispatch({ type: 'toggleAbility', side: sideKey, abilityId: a })}>
            <Info kind="ability" id={a} pinOnClick={false}>{data.abilities[a]?.name ?? a}</Info>{view.warnAbilities.includes(a) && <span className="warn">⚠</span>}
          </button>
        ))}
      </div>
      {itemIds.length > 0 && (
        <div className="x-line">
          <span className="x-k">Objet</span>
          {itemIds.map((i) => <span key={i} className={`x-chip${live?.item ? ' active' : ''}`}><Info kind="item" id={i}>{data.items[i]?.name ?? i}</Info></span>)}
        </div>
      )}
      {view.stats && (
        <div className="x-stats" aria-label={fair ? 'Stats de base' : `Stats au niveau ${view.set.level}`}>
          {STAT_KEYS.map((k) => (
            <span key={k} className={`x-stat${k === 'spe' ? ' spe' : ''}`} title={fair ? `${STAT_SHORT[k]} de base` : `${STAT_SHORT[k]} de base : ${p.baseStats[k]}`}>
              <span className="x-stat-k">{STAT_SHORT[k]}</span>
              <b>{fair ? p.baseStats[k] : view.stats![k]}</b>
              <i style={{ width: `${Math.min(100, (p.baseStats[k] / 180) * 100)}%` }} />
            </span>
          ))}
        </div>
      )}
      {!side.tera && view.set.teraTypes.length > 0 && (
        <div className="x-line">
          <span className="x-k">Téra</span>
          {view.set.teraTypes.map((t) => <TypeBadge key={t} type={t} small onClick={() => setTera(t)} />)}
        </div>
      )}
    </section>
  );
}

function Dmg({ damage }: { damage: DamageResult | null | undefined }) {
  if (damage === undefined) return <span className="x-dmg" />;
  if (!damage || damage.maxPct === 0) return <span className="x-dmg muted">—</span>;
  const ko = koLabel(damage);
  const title = damage.details.length ? damage.details.map((d) => `${d.label} : ${pct(d.minPct)}–${pct(d.maxPct)} %`).join('\n') : undefined;
  return (
    <span className="x-dmg" title={title}>
      <b>{pct(Math.round(damage.minPct))}–{pct(Math.round(damage.maxPct))}%</b>
      {ko && <em className={`ko ${damage.koHits === 1 ? 'ko-1' : damage.koHits === 2 ? 'ko-2' : 'ko-n'}`}>{ko.replace('KO en ', 'KO ').replace('KO possible', 'KO?')}</em>}
    </span>
  );
}

function multClass(m: number): string {
  if (m === 0) return 'm0';
  if (m >= 4) return 'm-x4';
  if (m > 1) return 'm-high';
  if (m < 1) return 'm-low';
  return 'm1';
}

function CompactMoves({ title, attack, data, onlyIds, statusAsRows, note }: {
  title: ReactNode; attack: AttackView | null; data: GameData; onlyIds?: string[]; statusAsRows: boolean; note?: string;
}) {
  if (!attack) return null;
  const keep = (id: string) => !onlyIds || !onlyIds.length || onlyIds.includes(id);
  const damaging = attack.damaging.filter((l) => keep(l.moveId));
  const status = attack.status.filter(keep);
  return (
    <section className="x-panel" aria-label={typeof title === 'string' ? title : undefined}>
      <h3>{title}</h3>
      <ol className="x-moves">
        {damaging.map((l, i) => {
          const mv = data.moves[l.moveId];
          return (
            <li key={l.moveId} className={`x-move ${multClass(l.multiplier)}`} style={{ '--t': TYPE_INFO[mv.type].color, animationDelay: `${i * 25}ms` } as CSSProperties}>
              <span className="x-mname"><Info kind="move" id={l.moveId}>{mv.name}</Info></span>
              <TypeIcon type={mv.type} className="x-tdot" />
              <TypeBadge type={mv.type} small />
              <CategoryIcon category={mv.category} />
              <span className="x-pow">{mv.power || '—'}</span>
              <Dmg damage={l.damage} />
              <span className="x-mult">{formatMult(l.multiplier)}</span>
            </li>
          );
        })}
        {statusAsRows && status.map((id) => {
          const mv = data.moves[id];
          return (
            <li key={id} className="x-move m-status" style={{ '--t': TYPE_INFO[mv.type].color } as CSSProperties}>
              <span className="x-mname"><Info kind="move" id={id}>{mv.name}</Info>{mv.effects[0] && <small>{mv.effects[0]}</small>}</span>
              <TypeIcon type={mv.type} className="x-tdot" />
              <TypeBadge type={mv.type} small />
              <CategoryIcon category={mv.category} />
              <span className="x-pow">—</span>
              <span className="x-dmg muted">statut</span>
              <span className="x-mult" />
            </li>
          );
        })}
      </ol>
      {!statusAsRows && status.length > 0 && (
        <p className="x-status-moves">Statut : {status.map((id, i) => <span key={id}>{i > 0 && ', '}<Info kind="move" id={id}>{data.moves[id].name}</Info></span>)}</p>
      )}
      {note && <p className="x-note">{note}</p>}
    </section>
  );
}

function Tiles({ items, kind }: { items: { type: keyof typeof TYPE_INFO; mult: number }[]; kind: string }) {
  if (!items.length) return <span className="muted">—</span>;
  return (
    <>
      {items.map((w) => (
        <span key={w.type} className={`x-tile ${kind}${w.mult >= 4 ? ' x4' : ''}`} style={{ '--t': TYPE_INFO[w.type].color } as CSSProperties} aria-label={`${TYPE_INFO[w.type].name} ${formatMult(w.mult)}`}>
          {typeIcon(w.type) && <img className="tb-icon" src={typeIcon(w.type)} alt="" draggable={false} />}{TYPE_INFO[w.type].name}{kind !== 'immune' && <b>{formatMult(w.mult)}</b>}
        </span>
      ))}
    </>
  );
}

function CompactDefense({ title, summary }: { title: string; summary: DefenseSummary | null }) {
  return (
    <section className="x-panel x-def" aria-label={title}>
      <h3>{title}</h3>
      {!summary ? <span className="muted">—</span> : (
        <>
          <div className="x-def-row"><span className="x-k weak">Faible</span><div><Tiles items={summary.weak} kind="weak" /></div></div>
          <div className="x-def-row"><span className="x-k resist">Résiste</span><div><Tiles items={summary.resist} kind="resist" /></div></div>
          <div className="x-def-row"><span className="x-k immune">Immun.</span><div><Tiles items={summary.immune.map((t) => ({ type: t, mult: 0 }))} kind="immune" /></div></div>
        </>
      )}
    </section>
  );
}

const VERDICT_FR = { good: 'Bon switch', ok: 'Moyen', bad: 'Risqué' } as const;

const MATCHUP_FR = { good: 'Bon matchup', ok: 'Matchup moyen', bad: 'Mauvais matchup' } as const;
const SHORT_FR = { good: 'Bon', ok: 'Moyen', bad: 'Risqué' } as const;
const dmgText = (n: number) => (n >= 100 ? 'KO' : `${Math.round(n)} %`);

/** Bilan du Pokémon en jeu : dégâts max reçus / infligés et verdict du matchup. */
function MatchupVerdict({ a, meName, themName }: { a: Assessment; meName: string; themName: string }) {
  if (!a.verdict || a.taken === null || a.dealt === null) return null;
  return (
    <div className={`x-verdict v-${a.verdict}`} role="status" aria-label={`${MATCHUP_FR[a.verdict]} pour ${meName}`}>
      <b className="x-verdict-tag">{MATCHUP_FR[a.verdict]}</b>
      <span className="x-verdict-n" title={`Le pire coup de ${themName} sur ${meName}`}>
        <i className="in">Reçoit</i> jusqu'à <b>{dmgText(a.taken)}</b>
      </span>
      <span className="x-verdict-n" title={`Le meilleur coup de ${meName} sur ${themName}`}>
        <i className="out">Inflige</i> jusqu'à <b>{dmgText(a.dealt)}</b>
      </span>
    </div>
  );
}

const SWITCH_ERRORS: Record<string, string> = {
  notnow: "Showdown n'attend pas de choix (attends ton tour)",
  trapped: 'ton Pokémon est piégé',
  active: 'il est déjà en jeu',
  fainted: 'il est K.O.',
  changed: "l'équipe a changé, réessaie",
  nobattle: 'aucun combat à toi dans cet onglet',
  noresponse: "recharge l'onglet Showdown (extension mise à jour)",
};

const CARD_WIDTH = 340;
type CardPos = { left: number; top?: number; bottom?: number };

/** Place la carte sous la vignette, ou au-dessus s'il y a plus de place, sans sortir de la fenêtre. */
function cardPosition(rect: DOMRect): CardPos {
  const left = Math.max(6, Math.min(rect.left + rect.width / 2 - CARD_WIDTH / 2, window.innerWidth - CARD_WIDTH - 6));
  const below = window.innerHeight - rect.bottom;
  return below >= rect.top ? { left, top: rect.bottom + 6 } : { left, bottom: window.innerHeight - rect.top + 6 };
}

/** Carte d'aperçu d'un Pokémon de mon équipe contre l'adversaire actuel. */
function MateCard({ t, data, themName, pos }: { t: TeamOption; data: GameData; themName: string; pos: CardPos }) {
  const v = t.view;
  const p = t.pokemonId ? data.pokemon[t.pokemonId] : null;
  if (!v || !p) return null;
  const [c1, c2] = typeColors(p.types);
  const mine = v.myAttacks ? v.myAttacks.damaging.filter((l) => !t.side.pinned.length || t.side.pinned.includes(l.moveId)) : [];
  const status = v.myAttacks ? v.myAttacks.status.filter((id) => !t.side.pinned.length || t.side.pinned.includes(id)) : [];
  const threats = v.theirAttacks
    ? [...v.theirAttacks.damaging].filter((l) => (l.damage?.maxPct ?? 0) > 0).sort((a, b) => (b.damage?.maxPct ?? 0) - (a.damage?.maxPct ?? 0)).slice(0, 2)
    : [];
  const ability = t.side.activeAbility ?? v.me.activeAbility;
  const item = t.side.live?.item;
  const tera = t.mon.teraType && t.mon.teraType in TYPE_INFO ? (t.mon.teraType as keyof typeof TYPE_INFO) : null;
  const hp = t.mon.hpPercent;
  return createPortal(
    <div className={`x-mcard v-${t.verdict ?? 'none'}`} style={{ ...pos, width: CARD_WIDTH, '--c1': c1, '--c2': c2 } as CSSProperties} role="tooltip">
      <div className="x-mcard-head">
        <Sprite className="x-mcard-sprite" src={p.sprite} fallback={p.spriteStatic} />
        <div className="x-mcard-id">
          <b>{p.name}</b> <small>N.{t.mon.level}</small>
          <div className="x-mcard-types">
            {p.types.map((ty) => <TypeBadge key={ty} type={ty} small />)}
            {tera && <span className="x-mcard-tera">Téra <TypeBadge type={tera} small /></span>}
          </div>
          <div className={`x-hp ${hp > 50 ? 'ok' : hp > 20 ? 'mid' : 'low'}`}><span><i style={{ width: `${hp}%` }} /></span><b>{pct(hp)} %</b>
            {t.mon.status && <span className={`cond st-${t.mon.status}`}>{STATUS_FR[t.mon.status] ?? t.mon.status}</span>}
          </div>
        </div>
      </div>

      {t.verdict && t.taken !== null && t.dealt !== null && (
        <div className={`x-verdict v-${t.verdict}`}>
          <b className="x-verdict-tag">{VERDICT_FR[t.verdict]}</b>
          <span className="x-verdict-n"><i className="in">Reçoit</i> <b>{dmgText(t.taken)}</b></span>
          <span className="x-verdict-n"><i className="out">Inflige</i> <b>{dmgText(t.dealt)}</b></span>
        </div>
      )}
      {v.speed && (
        <p className={`x-mcard-speed ${v.speed.result}`}>
          ⚡ {v.speed.result === 'faster' ? 'Plus rapide' : v.speed.result === 'slower' ? 'Plus lent' : 'Même vitesse'} que {themName} ({v.speed.mine} contre {v.speed.theirs})
        </p>
      )}

      <div className="x-mcard-kv">
        {ability && <span><small>Talent</small>{data.abilities[ability]?.name ?? ability}</span>}
        {item && <span><small>Objet</small>{data.items[item]?.name ?? item}</span>}
      </div>

      {mine.length > 0 && (
        <>
          <h4>Ses attaques <span>→ {themName}</span></h4>
          <ul className="x-mcard-moves">
            {mine.map((l) => {
              const mv = data.moves[l.moveId];
              const ko = l.damage ? koLabel(l.damage) : null;
              return (
                <li key={l.moveId} className={multClass(l.multiplier)} style={{ '--t': TYPE_INFO[mv.type].color } as CSSProperties}>
                  <TypeIcon type={mv.type} className="x-tdot" />
                  <span className="n">{mv.name}</span>
                  <span className="d">{l.damage && l.damage.maxPct > 0 ? `${Math.round(l.damage.minPct)}–${Math.round(l.damage.maxPct)} %` : '—'}</span>
                  <em>{ko ? ko.replace('KO en ', 'KO ').replace('KO possible', 'KO?') : ''}</em>
                  <span className="m">{formatMult(l.multiplier)}</span>
                </li>
              );
            })}
          </ul>
          {status.length > 0 && <p className="x-mcard-note">Statut : {status.map((id) => data.moves[id]?.name ?? id).join(', ')}</p>}
        </>
      )}

      {threats.length > 0 && (
        <>
          <h4>Danger <span>← {themName}</span></h4>
          <ul className="x-mcard-moves threat">
            {threats.map((l) => {
              const mv = data.moves[l.moveId];
              const ko = l.damage ? koLabel(l.damage) : null;
              return (
                <li key={l.moveId} className={multClass(l.multiplier)} style={{ '--t': TYPE_INFO[mv.type].color } as CSSProperties}>
                  <TypeIcon type={mv.type} className="x-tdot" />
                  <span className="n">{mv.name}</span>
                  <span className="d">{`${Math.round(l.damage!.minPct)}–${Math.round(l.damage!.maxPct)} %`}</span>
                  <em>{ko ? ko.replace('KO en ', 'KO ').replace('KO possible', 'KO?') : ''}</em>
                  <span className="m">{formatMult(l.multiplier)}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {v.me.defense && (v.me.defense.weak.length > 0 || v.me.defense.immune.length > 0) && (
        <div className="x-mcard-def">
          {v.me.defense.weak.length > 0 && <div><span className="x-k weak">Faible</span><Tiles items={v.me.defense.weak} kind="weak" /></div>}
          {v.me.defense.immune.length > 0 && <div><span className="x-k immune">Immun.</span><Tiles items={v.me.defense.immune.map((ty) => ({ type: ty, mult: 0 }))} kind="immune" /></div>}
        </div>
      )}
      <p className="x-mcard-hint">Clic : switcher sur {p.name}</p>
    </div>,
    document.body,
  );
}

type Switcher = ReturnType<typeof useSwitchAction>;

function TeamBar({ data, team, themName, activeAssess, switcher }: {
  data: GameData; team: TeamOption[]; themName: string; activeAssess: Assessment; switcher?: Switcher;
}) {
  const [hover, setHover] = useState<{ index: number; pos: CardPos } | null>(null);
  const nameOf = (species: string) => {
    const t = team.find((m) => m.mon.species === species);
    return (t?.pokemonId && data.pokemon[t.pokemonId]?.name) || species;
  };
  const r = switcher?.result;
  return (
    <section className="x-panel x-team" aria-label="Ton équipe">
      <h3>
        Ton équipe <span>→ contre {themName}</span>
        {switcher?.pending && <em className="x-switch-note pending">Switch vers {nameOf(switcher.pending)}…</em>}
        {!switcher?.pending && r && (r.ok
          ? <em className="x-switch-note ok">✓ Switch envoyé : {nameOf(r.species)}</em>
          : <em className="x-switch-note err">Switch impossible : {SWITCH_ERRORS[r.reason ?? ''] ?? r.reason ?? 'erreur'}</em>)}
      </h3>
      <div className="x-mates" onMouseLeave={() => setHover(null)}>
        {team.map((raw) => {
          // Le Pokémon en jeu : bilan avec son état réel (boosts, objet révélé…).
          const t = raw.mon.active ? { ...raw, ...activeAssess } : raw;
          const p = t.pokemonId ? data.pokemon[t.pokemonId] : null;
          const name = p?.name ?? t.mon.species;
          const canSwitch = !t.mon.active && !t.mon.fainted && !!switcher;
          const label = t.mon.fainted ? 'K.O.' : t.mon.active ? `En jeu${t.verdict ? ` · ${SHORT_FR[t.verdict]}` : ''}` : t.verdict ? VERDICT_FR[t.verdict] : '—';
          const cls = `x-mate v-${t.mon.fainted ? 'ko' : t.mon.active ? 'active' : t.verdict ?? 'none'}${switcher?.pending === t.mon.species ? ' pending' : ''}`;
          return (
            <button
              key={t.index}
              type="button"
              className={cls}
              disabled={t.mon.fainted}
              aria-label={canSwitch ? `Switcher sur ${name}` : name}
              onClick={() => { if (canSwitch) { setHover(null); switcher!.requestSwitch(t.index, t.mon.species); } }}
              onMouseEnter={(e) => { if (!t.mon.active && !t.mon.fainted) setHover({ index: t.index, pos: cardPosition(e.currentTarget.getBoundingClientRect()) }); else setHover(null); }}
            >
              {p && <Sprite key={p.id} className="x-mate-sprite" src={p.spriteStatic} fallback={p.spriteStatic} />}
              <span className="x-mate-name">{name}</span>
              <span className="x-mate-hp"><i style={{ width: `${t.mon.hpPercent}%` }} /></span>
              <span className="x-mate-v">{label}</span>
              {!t.mon.fainted && t.taken !== null && t.dealt !== null && (
                <small>−{dmgText(t.taken)} · +{dmgText(t.dealt)}{t.faster ? ' · ⚡' : ''}</small>
              )}
            </button>
          );
        })}
      </div>
      {hover && team[hover.index] && <MateCard t={team[hover.index]} data={data} themName={themName} pos={hover.pos} />}
    </section>
  );
}

interface Props {
  data: GameData;
  state: MatchupState;
  view: MatchupView;
  feed: FeedState | null;
  index: SearchEntry[];
  dispatch: Dispatch<MatchupAction>;
  onOpen: (id: string) => void;
  team?: TeamOption[] | null;
  switcher?: Switcher;
}

const MODE_KEY = 'pokehelper:mode';

/** Mode « Équitable » (contre un ami) : pas d'équipe ni d'attaques/dégâts détaillés. Mémorisé. */
function useFairMode(): [boolean, (v: boolean) => void] {
  const [fair, setFair] = useState(() => {
    try { return localStorage.getItem(MODE_KEY) === 'fair'; } catch { return false; }
  });
  const set = (v: boolean) => {
    setFair(v);
    try { localStorage.setItem(MODE_KEY, v ? 'fair' : 'full'); } catch { /* stockage indisponible */ }
  };
  return [fair, set];
}

function ModeToggle({ fair, onChange }: { fair: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="x-mode" role="group" aria-label="Mode d'affichage">
      <button type="button" aria-pressed={!fair} className={!fair ? 'on' : ''} onClick={() => onChange(false)} title="Toutes les infos : équipe, attaques, dégâts">Complet</button>
      <button type="button" aria-pressed={fair} className={fair ? 'on' : ''} onClick={() => onChange(true)} title="Moins d'infos, pour jouer à égalité contre un ami">Équitable</button>
    </div>
  );
}

/** Mise en page compacte du panneau de l'extension : tout tient sans défiler. */
export function ExtensionLayout({ data, state, view, feed, index, dispatch, onOpen, team, switcher }: Props) {
  const [fair, setFair] = useFairMode();
  const fitKey = useMemo(() => ({ view, fair }), [view, fair]);
  const { ref, scale, height } = useFitToHeight(fitKey);
  const meName = view.me.pokemon?.name ?? 'Toi';
  const themName = view.them.pokemon?.name ?? "L'adversaire";
  const speed = view.speed;
  const chips = fieldChips(state.field);
  const assess = assessView(view, state.me);
  const verdict = !speed ? null
    : speed.result === 'faster' ? `${meName} attaque en premier`
      : speed.result === 'slower' ? `${themName} attaque en premier` : 'Égalité de vitesse : 50/50';

  return (
    <div className="x-fit">
    <div className="x-sizer" style={scale !== 1 ? { height: height * scale } : undefined}>
    <div
      className="x-root"
      ref={ref}
      style={scale !== 1 ? { transform: `scale(${scale})`, transformOrigin: 'top left', width: `${100 / scale}%` } : undefined}
    >
      <header className="x-bar">
        <Status feed={feed} />
        <SearchPalette index={index} onAssign={(id, side) => dispatch({ type: 'assign', side, pokemonId: id })} onOpenPokemon={onOpen} />
        <ModeToggle fair={fair} onChange={setFair} />
        <button type="button" className="icon-btn x-swap" title="Échanger les deux côtés" aria-label="Échanger les deux côtés" onClick={() => dispatch({ type: 'swap' })}>⇄</button>
      </header>

      <div className="x-sides">
        <CompactSide sideKey="me" side={state.me} view={view.me} data={data} dispatch={dispatch} onOpen={onOpen} fair={fair} />
        <CompactSide sideKey="them" side={state.them} view={view.them} data={data} dispatch={dispatch} onOpen={onOpen} fair={fair} />
      </div>

      {!fair && team && team.length > 0 && (
        <TeamBar data={data} team={team} themName={themName} activeAssess={assess} switcher={switcher} />
      )}

      {!fair && <MatchupVerdict a={assess} meName={meName} themName={themName} />}

      {speed && (
        <div className={`x-speed ${speed.result}`} role="status" aria-label={verdict ?? undefined}>
          <b>⚡ {verdict}</b> {!fair && <span>({speed.mine} contre {speed.theirs})</span>}
          {speed.notes.map((n) => <small key={n}>{n}</small>)}
        </div>
      )}
      {chips.length > 0 && (
        <div className="x-field" title="Pris en compte dans les dégâts">
          {chips.map((c) => (
            <span key={`${c.label}-${c.side ?? ''}`} className={`x-fchip f-${c.kind}${c.side ? ` f-${c.side}` : ''}`}>
              {c.label}{c.side ? <small>{c.side === 'me' ? ' · toi' : ' · lui'}</small> : null}
            </span>
          ))}
        </div>
      )}

      <div className="x-defs">
        <CompactDefense title="Ta défense" summary={view.me.defense} />
        <CompactDefense title="Sa défense" summary={view.them.defense} />
      </div>

      {!fair && <>
      <CompactMoves
        title={<>Tes attaques <span>→ {view.them.pokemon ? themName : 'lui'}</span></>}
        attack={view.myAttacks}
        data={data}
        onlyIds={state.me.pinned}
        statusAsRows
      />
      <CompactMoves
        title={<>Ses attaques possibles <span>→ toi{view.them.live?.revealedMoves.length ? ' · filtrées' : ''}</span></>}
        attack={view.theirAttacks}
        data={data}
        statusAsRows={false}
        note={view.them.set?.estimated ? 'Hors Random Battle : estimation.' : undefined}
      />
      </>}

    </div>
    </div>
    </div>
  );
}
