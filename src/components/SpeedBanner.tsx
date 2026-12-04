import type { SpeedComparison } from '../lib/speed';

export function SpeedBanner({ speed, meName, themName }: { speed: SpeedComparison; meName: string; themName: string }) {
  const text = speed.result === 'faster'
    ? `⚡ ${meName} est plus rapide (${speed.mine} contre ${speed.theirs})`
    : speed.result === 'slower'
      ? `⚡ ${themName} est plus rapide (${speed.theirs} contre ${speed.mine})`
      : `⚖ Égalité de vitesse (${speed.mine}) : 50/50`;
  return (
    <div className="speed" role="status">
      {text}
      {speed.notes.length > 0 && <small>{speed.notes.join(' · ')}</small>}
    </div>
  );
}
