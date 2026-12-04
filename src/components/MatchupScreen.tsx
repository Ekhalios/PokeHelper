import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useMatchupState } from '../hooks/useMatchupState';
import { computeMatchup } from '../lib/matchup';
import { buildIndex } from '../lib/search';
import { typeColors } from '../lib/theme';
import type { GameData } from '../lib/types';
import { DefenseSummaryCard } from './DefenseSummary';
import { MoveList } from './MoveList';
import { PokemonCard } from './PokemonCard';
import { PokemonPanel } from './PokemonPanel';
import { SearchPalette } from './SearchPalette';
import { VsCore } from './VsCore';

interface Props { data: GameData; storage?: Storage; }

export function MatchupScreen({ data, storage }: Props) {
  const [state, dispatch] = useMatchupState(data, storage);
  const index = useMemo(() => buildIndex(data), [data]);
  const view = useMemo(() => computeMatchup(data, state), [data, state]);
  const [panelId, setPanelId] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanelId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const meName = view.me.pokemon?.name ?? 'Toi';
  const themName = view.them.pokemon?.name ?? "L'adversaire";
  const abilityNames = (ids: string[]) => ids.map((a) => data.abilities[a]?.name ?? a);
  const [me1, me2] = typeColors(view.me.defTypes);
  const [them1, them2] = typeColors(view.them.defTypes);
  const style = { '--me': me1, '--me2': me2, '--them': them1, '--them2': them2 } as CSSProperties;

  return (
    <div className="app" style={style}>
      <div className="backdrop" aria-hidden />
      <header className="topbar">
        <div className="logo" aria-label="PokeHelper"><span className="logo-mark" aria-hidden /><span>Poke<b>Helper</b></span></div>
        <SearchPalette index={index} onAssign={(id, side) => dispatch({ type: 'assign', side, pokemonId: id })} onOpenPokemon={setPanelId} />
        <button type="button" className="icon-btn" title="Échanger les deux côtés" aria-label="Échanger les deux côtés" onClick={() => dispatch({ type: 'swap' })}>⇄</button>
      </header>

      <section className="arena">
        <PokemonCard label="Moi" sideKey="me" side={state.me} view={view.me} data={data} dispatch={dispatch} onOpen={setPanelId} />
        <VsCore speed={view.speed} meName={meName} themName={themName} />
        <PokemonCard label="Adversaire" sideKey="them" side={state.them} view={view.them} data={data} dispatch={dispatch} onOpen={setPanelId} />
      </section>

      {view.speed && view.speed.notes.length > 0 && (
        <div className="alerts">
          {view.speed.notes.map((n) => <div key={n} className="alert">⚡ {n}</div>)}
        </div>
      )}

      <section className="duel">
        <MoveList
          title={`Tes attaques → sur ${view.them.pokemon ? themName : 'lui'}`}
          subtitle={state.me.pinned.length ? undefined : 'Clique sur tes 4 vraies attaques pour masquer les autres.'}
          attack={view.myAttacks}
          data={data}
          pinnable
          pinned={state.me.pinned}
          onTogglePin={(moveId) => dispatch({ type: 'togglePin', moveId })}
          onShowAll={() => dispatch({ type: 'clearPins' })}
          emptyText="Choisis ton Pokémon et celui de l'adversaire."
        />
        <MoveList
          title="Ses attaques possibles → sur toi"
          subtitle={view.them.set?.inRandbats ? 'En Random Battle, il en reçoit 4 parmi celles-ci.' : undefined}
          attack={view.theirAttacks}
          data={data}
          emptyText="Choisis le Pokémon adverse et le tien."
          note={view.them.set?.estimated ? 'Hors Random Battle : estimation à partir de ses attaques offensives de son type.' : undefined}
        />
      </section>

      <section className="duel">
        <DefenseSummaryCard title="Ta défense" summary={view.me.defense} warnNames={abilityNames(view.me.warnAbilities)} />
        <DefenseSummaryCard title="Sa défense" summary={view.them.defense} warnNames={abilityNames(view.them.warnAbilities)} />
      </section>

      {panelId && (
        <PokemonPanel
          data={data}
          pokemonId={panelId}
          onClose={() => setPanelId(null)}
          onNavigate={setPanelId}
          onAssign={(id, side) => dispatch({ type: 'assign', side, pokemonId: id })}
        />
      )}
    </div>
  );
}
