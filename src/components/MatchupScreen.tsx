import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { isExtensionMode, useExtensionFeed, type FeedState } from '../hooks/useExtensionFeed';
import { useMatchupState } from '../hooks/useMatchupState';
import { computeMatchup } from '../lib/matchup';
import { buildIndex } from '../lib/search';
import { snapshotToState } from '../lib/snapshot';
import { evaluateTeam } from '../lib/team';
import { typeColors } from '../lib/theme';
import type { GameData } from '../lib/types';
import { DefenseSummaryCard } from './DefenseSummary';
import { ExtensionLayout } from './ExtensionLayout';
import { MoveList } from './MoveList';
import { PokemonCard } from './PokemonCard';
import { PokemonPanel } from './PokemonPanel';
import { SearchPalette } from './SearchPalette';
import { VsCore } from './VsCore';

interface Props { data: GameData; storage?: Storage; extension?: boolean; }

function LiveBanner({ feed }: { feed: FeedState }) {
  if (feed.status === 'waiting') {
    return <div className="live-banner waiting" role="status"><span className="dot" />En attente d'un combat Showdown… Ouvre un combat dans cet onglet.</div>;
  }
  if (feed.status === 'error') {
    return <div className="live-banner error" role="status">Lecture du combat impossible : Showdown a peut-être changé. La recherche manuelle reste disponible.</div>;
  }
  const { turn, field } = feed.snapshot;
  const extras = [field.weather && 'météo', field.terrain && 'terrain', field.screens && 'écrans'].filter(Boolean);
  return (
    <div className="live-banner on" role="status">
      <span className="dot" />Suivi du combat{turn > 0 ? ` · tour ${turn}` : ''}
      {extras.length > 0 && <small>{extras.join(', ')} actif{extras.length > 1 ? 's' : ''} : pris en compte dans les dégâts</small>}
    </div>
  );
}

export function MatchupScreen({ data, storage, extension = isExtensionMode() }: Props) {
  const [state, dispatch] = useMatchupState(data, storage);
  const feed = useExtensionFeed(extension);
  const snapshot = feed?.status === 'battle' ? feed.snapshot : null;
  useEffect(() => {
    if (snapshot) dispatch({ type: 'replace', state: snapshotToState(data, snapshot) });
  }, [snapshot, data, dispatch]);
  const index = useMemo(() => buildIndex(data), [data]);
  // Mon équipe (mode extension, mes propres combats) et aperçu d'un switch au clic.
  const team = useMemo(
    () => (snapshot?.team ? evaluateTeam(data, snapshot.team, state.them, state.field) : null),
    [snapshot, data, state.them, state.field],
  );
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const activeSpecies = snapshot?.me?.species ?? null;
  useEffect(() => { setPreviewIndex(null); }, [activeSpecies]);
  const preview = previewIndex !== null && team?.[previewIndex] && !team[previewIndex].mon.active ? team[previewIndex] : null;
  const shownState = useMemo(() => (preview ? { ...state, me: preview.side } : state), [state, preview]);
  const view = useMemo(() => computeMatchup(data, shownState), [data, shownState]);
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
    <div className={`app${extension ? ' in-extension' : ''}`} style={style}>
      <div className="backdrop" aria-hidden />
      {extension ? (
        <ExtensionLayout
          data={data} state={shownState} view={view} feed={feed} index={index} dispatch={dispatch} onOpen={setPanelId}
          team={team} previewIndex={preview ? previewIndex : null}
          onPreview={(i) => setPreviewIndex((cur) => (cur === i || team?.[i]?.mon.active ? null : i))}
        />
      ) : (<>
      {feed && <LiveBanner feed={feed} />}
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
        <DefenseSummaryCard title="Ta défense" summary={view.me.defense} warnNames={abilityNames(view.me.warnAbilities)} />
        <DefenseSummaryCard title="Sa défense" summary={view.them.defense} warnNames={abilityNames(view.them.warnAbilities)} />
      </section>

      <section className="duel">
        <MoveList
          title={`Tes attaques → sur ${view.them.pokemon ? themName : 'lui'}`}
          attack={view.myAttacks}
          data={data}
          pinnable
          pinned={state.me.pinned}
          onTogglePin={(moveId) => dispatch({ type: 'togglePin', moveId })}
          onClearPins={() => dispatch({ type: 'clearPins' })}
          emptyText="Choisis ton Pokémon et celui de l'adversaire."
        />
        <MoveList
          title="Ses attaques possibles → sur toi"
          subtitle={!view.them.set?.inRandbats ? undefined
            : view.them.live?.revealedMoves.length ? `Rôles filtrés d'après ses ${view.them.live.revealedMoves.length} attaque(s) déjà vue(s).`
              : 'En Random Battle, il en reçoit 4 parmi celles-ci.'}
          attack={view.theirAttacks}
          data={data}
          emptyText="Choisis le Pokémon adverse et le tien."
          note={view.them.set?.estimated ? 'Hors Random Battle : estimation à partir de ses attaques offensives de son type.' : undefined}
        />
      </section>

      </>)}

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
