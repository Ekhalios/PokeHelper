import { useEffect, useMemo, useState } from 'react';
import { useMatchupState } from '../hooks/useMatchupState';
import { computeMatchup } from '../lib/matchup';
import { buildIndex } from '../lib/search';
import type { GameData } from '../lib/types';
import { DefenseSummaryCard } from './DefenseSummary';
import { MoveList } from './MoveList';
import { PokemonCard } from './PokemonCard';
import { PokemonPanel } from './PokemonPanel';
import { SearchPalette } from './SearchPalette';
import { SpeedBanner } from './SpeedBanner';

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

  return (
    <div className="app">
      <header className="topbar">
        <span className="logo">PokeHelper</span>
        <SearchPalette index={index} onAssign={(id, side) => dispatch({ type: 'assign', side, pokemonId: id })} onOpenPokemon={setPanelId} />
        <button type="button" className="btn" title="Échanger les deux côtés" onClick={() => dispatch({ type: 'swap' })}>⇄</button>
      </header>

      <div className="grid2">
        <PokemonCard label="Moi" sideKey="me" side={state.me} view={view.me} data={data} dispatch={dispatch} onOpen={setPanelId} />
        <PokemonCard label="Adversaire" sideKey="them" side={state.them} view={view.them} data={data} dispatch={dispatch} onOpen={setPanelId} />
      </div>

      {view.speed && <SpeedBanner speed={view.speed} meName={meName} themName={themName} />}

      <div className="grid2">
        <MoveList
          title={`Tes attaques → sur ${view.them.pokemon ? themName : 'lui'}`}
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
          attack={view.theirAttacks}
          data={data}
          emptyText="Choisis le Pokémon adverse et le tien."
          note={view.them.set?.estimated ? 'Hors Random Battle : estimation à partir de ses attaques offensives de son type.' : undefined}
        />
      </div>

      <div className="grid2">
        <DefenseSummaryCard title="Ta défense" summary={view.me.defense} warnNames={abilityNames(view.me.warnAbilities)} />
        <DefenseSummaryCard title="Sa défense" summary={view.them.defense} warnNames={abilityNames(view.them.warnAbilities)} />
      </div>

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
