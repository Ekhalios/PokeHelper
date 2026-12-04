import { TYPE_INFO } from '../lib/typeInfo';
import type { TeraType } from '../lib/types';

interface Props { type: TeraType; suffix?: string; onClick?: () => void; active?: boolean; }

export function TypeBadge({ type, suffix, onClick, active }: Props) {
  const info = TYPE_INFO[type];
  const cls = `type-badge${active === false ? ' dim' : ''}`;
  const label = suffix ? `${info.name} ${suffix}` : info.name;
  if (onClick) {
    return <button type="button" className={cls} style={{ background: info.color }} onClick={onClick} aria-pressed={active}>{label}</button>;
  }
  return <span className={cls} style={{ background: info.color }}>{label}</span>;
}
