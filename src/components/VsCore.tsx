import type { SpeedComparison } from '../lib/speed';

interface Props { speed: SpeedComparison | null; meName: string; themName: string; }

/** Médaillon central : VS + qui attaque en premier. */
export function VsCore({ speed, meName, themName }: Props) {
  const verdict = !speed ? null
    : speed.result === 'faster' ? `${meName} attaque en premier`
      : speed.result === 'slower' ? `${themName} attaque en premier`
        : 'Égalité de vitesse : 50/50';
  return (
    <div className={`vs-core${speed ? ` ${speed.result}` : ''}`}>
      <div className="vs-ring"><span>VS</span></div>
      {speed && (
        <div className="speed-meter" role="status" aria-label={verdict ?? undefined}>
          <div className="speed-vals">
            <b className={speed.result === 'faster' ? 'win' : ''}>{speed.mine}</b>
            <small>VIT</small>
            <b className={speed.result === 'slower' ? 'win' : ''}>{speed.theirs}</b>
          </div>
          <div className="speed-arrow" aria-hidden>{speed.result === 'faster' ? '◀' : speed.result === 'slower' ? '▶' : '◆'}</div>
          <div className="speed-verdict">{verdict}</div>
        </div>
      )}
    </div>
  );
}
