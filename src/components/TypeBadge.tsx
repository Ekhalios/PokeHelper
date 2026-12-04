import type { CSSProperties } from 'react';
import { TYPE_INFO } from '../lib/typeInfo';
import type { TeraType } from '../lib/types';

interface Props { type: TeraType; suffix?: string; onClick?: () => void; active?: boolean; small?: boolean; }

export function TypeBadge({ type, suffix, onClick, active, small }: Props) {
  const info = TYPE_INFO[type];
  const cls = `type-badge${small ? ' small' : ''}${active === false ? ' dim' : ''}${active === true ? ' on' : ''}`;
  const style = { '--t': info.color } as CSSProperties;
  const label = suffix ? `${info.name} ${suffix}` : info.name;
  if (onClick) {
    return <button type="button" className={cls} style={style} onClick={onClick} aria-pressed={active}>{label}</button>;
  }
  return <span className={cls} style={style}>{label}</span>;
}
