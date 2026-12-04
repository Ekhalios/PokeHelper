import type { CSSProperties, Dispatch } from 'react';
import type { SideView } from '../lib/matchup';
import type { MatchupAction, Side, SideKey } from '../lib/matchupState';
import { typeColors } from '../lib/theme';
import { STAT_KEYS, STAT_SHORT, TERA_TYPES, TYPE_INFO, TYPES } from '../lib/typeInfo';
import type { GameData, TeraType, TypeId } from '../lib/types';
import { Sprite } from './Sprite';
import { Info } from './Tooltip';
import { TypeBadge } from './TypeBadge';

interface Props {
  label: string;
  sideKey: SideKey;
  side: Side;
  view: SideView;
  data: GameData;
  dispatch: Dispatch<MatchupAction>;
  onOpen: (pokemonId: string) => void;
}

/** Échelle des barres : 180 de base remplit la barre. */
const STAT_SCALE = 180;

export function PokemonCard({ label, sideKey, side, view, data, dispatch, onOpen }: Props) {
  const manual = side.manualTypes !== null;
  const p = view.pokemon;
  const set = view.set;
  const [c1, c2] = typeColors(view.defTypes.length ? view.defTypes : view.baseTypes);
  const style = { '--c1': c1, '--c2': c2 } as CSSProperties;

  function toggleManualType(t: TypeId) {
    const cur = side.manualTypes ?? [];
    const next = cur.includes(t) ? cur.filter((x) => x !== t) : cur.length >= 2 ? [cur[0], t] : [...cur, t];
    dispatch({ type: 'setManualTypes', side: sideKey, types: next });
  }
  const setTera = (tera: TeraType | null) => dispatch({ type: 'setTera', side: sideKey, tera });

  return (
    <section className={`side side-${sideKey}`} aria-label={label} style={style}>
      <div className="side-head">
        <span className="side-label">{label}</span>
        <button type="button" className="link" onClick={() => dispatch({ type: 'setManualTypes', side: sideKey, types: manual ? null : [] })}>
          {manual ? 'Revenir au Pokémon' : 'Types manuels'}
        </button>
      </div>

      {manual && (
        <div className="side-body manual" key="manual">
          <div className="manual-grid">
            {TYPES.map((t) => (
              <TypeBadge key={t} type={t} active={side.manualTypes!.includes(t)} onClick={() => toggleManualType(t)} />
            ))}
          </div>
          <div className="note">Choisis 1 ou 2 types pour voir leurs faiblesses.</div>
        </div>
      )}

      {!manual && !p && (
        <div className="side-body empty" key="empty">
          <div className="stage"><div className="platform" /><span className="sprite-missing big" aria-hidden>?</span></div>
          <p className="note">
            <span className="kbd">Ctrl K</span> puis {sideKey === 'me' ? <><span className="kbd">Maj</span> + <span className="kbd">Entrée</span></> : <span className="kbd">Entrée</span>}
          </p>
        </div>
      )}

      {!manual && p && set && view.stats && (
        <div className="side-body" key={p.id}>
          <div className="hero">
            <div className="stage">
              <div className="platform" />
              <Sprite className="sprite-big" src={sideKey === 'me' ? p.spriteBack : p.sprite} fallback={p.spriteStatic} />
            </div>
            <div className="identity">
              <button type="button" className="pk-name" onClick={() => onOpen(p.id)} title="Ouvrir la fiche">{p.name}</button>
              <div className="lvl">N.{set.level}{set.estimated && <span className="est">estimation</span>}</div>
              <div className="types">
                {p.types.map((t) => <TypeBadge key={t} type={t} active={side.tera && side.tera !== 'Stellar' ? false : undefined} />)}
                {side.tera && <span className="tera-on">Téra <TypeBadge type={side.tera} active /></span>}
              </div>
            </div>
          </div>

          <div className="field">
            <span className="lbl">{set.teraTypes.length ? 'Téra possibles' : 'Téra'}</span>
            <div className="chips">
              {set.teraTypes.map((t) => (
                <TypeBadge key={t} type={t} small active={side.tera === t ? true : undefined} onClick={() => setTera(side.tera === t ? null : t)} />
              ))}
              <select
                aria-label="Téra"
                className="tera-other"
                value={side.tera ?? ''}
                onChange={(e) => setTera((e.target.value || null) as TeraType | null)}
              >
                <option value="">{set.teraTypes.length ? 'Autre…' : 'Choisir…'}</option>
                {TERA_TYPES.map((t) => <option key={t} value={t}>{TYPE_INFO[t].name}</option>)}
              </select>
            </div>
          </div>

          <div className="field">
            <span className="lbl">{view.possibleAbilities.length > 1 ? 'Talents possibles' : 'Talent'}</span>
            <div className="chips">
              {view.possibleAbilities.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`chip${view.activeAbility === a ? ' active' : ''}`}
                  onClick={() => dispatch({ type: 'toggleAbility', side: sideKey, abilityId: a })}
                  title="Cliquer pour l'appliquer au calcul"
                >
                  <Info kind="ability" id={a} pinOnClick={false}>{data.abilities[a]?.name ?? a}</Info>
                  {view.warnAbilities.includes(a) && <span className="warn"> ⚠</span>}
                </button>
              ))}
            </div>
          </div>

          {set.items.length > 0 && (
            <div className="field">
              <span className="lbl">Objets possibles</span>
              <div className="chips">
                {set.items.map((i) => <span key={i} className="chip"><Info kind="item" id={i}>{data.items[i]?.name ?? i}</Info></span>)}
              </div>
            </div>
          )}

          <div className="stats" aria-label={`Stats au niveau ${set.level}`}>
            {STAT_KEYS.map((k, i) => (
              <div key={k} className={`stat${k === 'spe' ? ' spe' : ''}`}>
                <span>{STAT_SHORT[k]}</span>
                <div className="bar"><i style={{ width: `${Math.min(100, (p.baseStats[k] / STAT_SCALE) * 100)}%`, animationDelay: `${i * 50}ms` }} /></div>
                <b>{view.stats![k]}</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
