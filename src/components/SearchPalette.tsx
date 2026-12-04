import { useEffect, useMemo, useRef, useState } from 'react';
import type { SideKey } from '../lib/matchupState';
import { search, type SearchEntry, type SearchResult } from '../lib/search';
import { useTooltip } from './Tooltip';

interface Props {
  index: SearchEntry[];
  onAssign: (id: string, side: SideKey) => void;
  onOpenPokemon: (id: string) => void;
}

const KIND_LABEL = { pokemon: 'Pokémon', move: 'Attaque', ability: 'Talent' } as const;

export function SearchPalette({ index, onAssign, onOpenPokemon }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { pin } = useTooltip();
  const results = useMemo(() => search(index, query, 10), [index, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function choose(r: SearchResult, mods: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) {
    if (r.kind === 'pokemon') {
      if (mods.ctrlKey || mods.metaKey) onOpenPokemon(r.id);
      else onAssign(r.id, mods.shiftKey ? 'me' : 'them');
    } else {
      pin({ kind: r.kind, id: r.id });
    }
    setQuery('');
    setSelected(0);
    setOpen(false);
    inputRef.current?.blur();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(s + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && results[selected]) { e.preventDefault(); choose(results[selected], e); }
    else if (e.key === 'Escape') { setQuery(''); setOpen(false); inputRef.current?.blur(); }
  }

  return (
    <div className="search">
      <input
        ref={inputRef}
        role="combobox"
        aria-label="Recherche"
        aria-expanded={open && !!query}
        aria-controls="search-results"
        placeholder="Rechercher un Pokémon, une attaque, un talent… (Ctrl+K)"
        title="Entrée = adversaire · Maj+Entrée = moi · Ctrl+Entrée = fiche"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setSelected(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && query.trim() && (
        <ul className="results" id="search-results" role="listbox">
          {results.length === 0 && <li className="muted">Aucun résultat</li>}
          {results.map((r, i) => (
            <li
              key={`${r.kind}:${r.id}`}
              role="option"
              aria-selected={i === selected}
              className={i === selected ? 'sel' : ''}
              onMouseEnter={() => setSelected(i)}
              onMouseDown={(e) => { e.preventDefault(); choose(r, e); }}
            >
              <span>{r.label}</span>
              <span className="kind">{KIND_LABEL[r.kind]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
