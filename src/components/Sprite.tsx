import { useState } from 'react';
import { isPixelSprite } from '../lib/theme';

interface Props { src: string; fallback: string; className?: string; }

/** Sprite animé avec repli sur le sprite fixe, puis masquage si rien ne charge. */
export function Sprite({ src, fallback, className }: Props) {
  const [current, setCurrent] = useState(src || fallback);
  const [failed, setFailed] = useState(false);
  if (failed || !current) return <span className={`sprite-missing ${className ?? ''}`} aria-hidden>?</span>;
  return (
    <img
      key={current}
      className={`${className ?? ''}${isPixelSprite(current) ? ' pixel' : ''}`}
      src={current}
      alt=""
      draggable={false}
      onError={() => (current !== fallback && fallback ? setCurrent(fallback) : setFailed(true))}
    />
  );
}
