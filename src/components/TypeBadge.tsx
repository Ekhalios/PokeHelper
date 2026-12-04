import type { CSSProperties } from 'react';
import { typeIcon } from '../lib/typeIcons';
import { TYPE_INFO } from '../lib/typeInfo';
import type { TeraType } from '../lib/types';

interface Props { type: TeraType; suffix?: string; onClick?: () => void; active?: boolean; small?: boolean; }

/** Icône de type seule (pastille colorée), avec le nom au survol. */
export function TypeIcon({ type, className }: { type: TeraType; className?: string }) {
  const src = typeIcon(type);
  const style = { '--t': TYPE_INFO[type].color } as CSSProperties;
  return (
    <span className={`type-icon ${className ?? ''}`} style={style} title={TYPE_INFO[type].name}>
      {src && <img src={src} alt="" draggable={false} />}
    </span>
  );
}

export function TypeBadge({ type, suffix, onClick, active, small }: Props) {
  const info = TYPE_INFO[type];
  const src = typeIcon(type);
  const cls = `type-badge${small ? ' small' : ''}${active === false ? ' dim' : ''}${active === true ? ' on' : ''}`;
  const style = { '--t': info.color } as CSSProperties;
  const content = (
    <>
      {src && <img className="tb-icon" src={src} alt="" draggable={false} />}
      {suffix ? `${info.name} ${suffix}` : info.name}
    </>
  );
  if (onClick) {
    return <button type="button" className={cls} style={style} onClick={onClick} aria-pressed={active}>{content}</button>;
  }
  return <span className={cls} style={style}>{content}</span>;
}
