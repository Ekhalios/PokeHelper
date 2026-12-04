import { useEffect, useState } from 'react';
import { loadGameData } from './data/loadData';
import type { GameData } from './lib/types';
import { TooltipProvider } from './components/Tooltip';
import { MatchupScreen } from './components/MatchupScreen';

export default function App() {
  const [data, setData] = useState<GameData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setError(null);
    loadGameData().then(setData).catch((e: Error) => setError(e.message));
  }, [attempt]);

  if (error) {
    return (
      <div className="fullscreen">
        <h1>Données indisponibles</h1>
        <p className="muted">{error}</p>
        <button type="button" className="btn" onClick={() => setAttempt((a) => a + 1)}>Réessayer</button>
      </div>
    );
  }
  if (!data) return <div className="fullscreen muted">Chargement des données…</div>;
  return (
    <TooltipProvider data={data}>
      <MatchupScreen data={data} />
    </TooltipProvider>
  );
}
