import type { Dispatch } from 'react';
import type { SideView } from '../lib/matchup';
import type { MatchupAction, Side, SideKey } from '../lib/matchupState';
import { STAT_KEYS, STAT_LABELS, TERA_TYPES, TYPE_INFO, TYPES } from '../lib/typeInfo';
import type { GameData, TeraType, TypeId } from '../lib/types';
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

export function PokemonCard({ label, sideKey, side, view, data, dispatch, onOpen }: Props) {
  const manual = side.manualTypes !== null;

  function toggleManualType(t: TypeId) {
    const cur = side.manualTypes ?? [];
    const next = cur.includes(t) ? cur.filter((x) => x !== t) : cur.length >= 2 ? [cur[0], t] : [...cur, t];
    dispatch({ type: 'setManualTypes', side: sideKey, types: next });
  }

  return (
    <section className="card" aria-label={label}>
      <div className="card-head">
        <span className="lbl">{label}</span>
        <button type="button" className="link" onClick={() => dispatch({ type: 'setManualTypes', side: sideKey, types: manual ? null : [] })}>
          {manual ? 'Revenir au Pokémon' : 'Types manuels'}
        </button>
      </div>

      {manual && (
        <div>
          {TYPES.map((t) => (
            <TypeBadge key={t} type={t} active={side.manualTypes!.includes(t)} onClick={() => toggleManualType(t)} />
          ))}
          <div className="note">Choisis 1 ou 2 types.</div>
        </div>
      )}

      {!manual && !view.pokemon && <div className="note">Cherche un Pokémon avec <span className="kbd">Ctrl K</span>.</div>}

      {!manual && view.pokemon && view.set && view.stats && (
        <>
          <div className="pk">
            <img className="sprite" src={view.pokemon.sprite} alt="" loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <button type="button" className="pk-name" onClick={() => onOpen(view.pokemon!.id)}>{view.pokemon.name}</button>
              <span className="pk-level">N.{view.set.level}{view.set.estimated ? ' · hors Random Battle' : ''}</span>
              <div>{view.pokemon.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
            </div>
            <label className="tera">
              <select
                aria-label="Téra"
                value={side.tera ?? ''}
                onChange={(e) => dispatch({ type: 'setTera', side: sideKey, tera: (e.target.value || null) as TeraType | null })}
              >
                <option value="">Téra : aucun</option>
                {TERA_TYPES.map((t) => (
                  <option key={t} value={t}>{view.set!.teraTypes.includes(t) ? '★ ' : ''}{TYPE_INFO[t].name}</option>
                ))}
              </select>
            </label>
          </div>

          <span className="lbl">{view.possibleAbilities.length > 1 ? 'Talents possibles' : 'Talent'}</span>
          {view.possibleAbilities.map((a) => (
            <button
              key={a}
              type="button"
              className={`chip${view.activeAbility === a ? ' active' : ''}`}
              onClick={() => dispatch({ type: 'toggleAbility', side: sideKey, abilityId: a })}
            >
              <Info kind="ability" id={a} pinOnClick={false}>{data.abilities[a]?.name ?? a}</Info>
              {view.warnAbilities.includes(a) && <span className="warn"> ⚠</span>}
            </button>
          ))}

          {view.set.items.length > 0 && (
            <>
              <span className="lbl">Objets possibles</span>
              {view.set.items.map((i) => <span key={i} className="chip"><Info kind="item" id={i}>{data.items[i]?.name ?? i}</Info></span>)}
            </>
          )}

          <span className="lbl">Stats au N.{view.set.level}</span>
          <div className="statline">
            {STAT_KEYS.map((k, i) => (
              <span key={k}>{i > 0 && ' · '}{STAT_LABELS[k]} <b>{view.stats![k]}</b></span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
