import { useEffect, useRef, useState } from 'react';
import { isFeedPayload, type BattleSnapshot, type FeedPayload } from '../lib/snapshot';

export type FeedState =
  | { status: 'waiting' }
  | { status: 'error' }
  | { status: 'battle'; snapshot: BattleSnapshot };

export function isExtensionMode(search: string = window.location.search): boolean {
  return new URLSearchParams(search).get('mode') === 'extension';
}

interface IncomingMessage { source: unknown; origin: string; data: unknown; }

/**
 * Filtre un message reçu : il doit venir du cadre parent (le panneau de
 * l'extension), d'une origine chrome-extension:// (ou localhost en dev),
 * et avoir la forme attendue. Renvoie undefined pour tout le reste.
 */
export function acceptMessage(e: IncomingMessage, parent: unknown, allowLocalhost: boolean): FeedPayload | undefined {
  if (e.source !== parent) return undefined;
  const okOrigin = e.origin.startsWith('chrome-extension://') || (allowLocalhost && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(e.origin));
  if (!okOrigin) return undefined;
  const d = e.data as { source?: unknown; payload?: unknown } | null;
  if (!d || d.source !== 'pokehelper') return undefined;
  return isFeedPayload(d.payload) ? d.payload : undefined;
}

export function toFeedState(p: FeedPayload): FeedState {
  if (p === null) return { status: 'waiting' };
  if ('error' in p) return { status: 'error' };
  return { status: 'battle', snapshot: p };
}

/** En mode extension, écoute les instantanés de combat envoyés par le panneau. */
export function useExtensionFeed(enabled: boolean): FeedState | null {
  const [state, setState] = useState<FeedState | null>(enabled ? { status: 'waiting' } : null);
  const last = useRef<string>('');
  useEffect(() => {
    if (!enabled) return;
    const onMessage = (e: MessageEvent) => {
      const payload = acceptMessage(e, window.parent, import.meta.env.DEV);
      if (payload === undefined) return;
      // L'extension renvoie le même instantané régulièrement : on ignore les doublons
      // pour ne pas redessiner (et faire clignoter) le panneau.
      const text = JSON.stringify(payload);
      if (text === last.current) return;
      last.current = text;
      setState(toFeedState(payload));
    };
    window.addEventListener('message', onMessage);
    // Prévient le panneau que le site est prêt (il renvoie alors le dernier instantané).
    window.parent.postMessage({ source: 'pokehelper-site', type: 'ready' }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, [enabled]);
  return state;
}
