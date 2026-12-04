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
function fromPanel(e: IncomingMessage, parent: unknown, allowLocalhost: boolean): boolean {
  if (e.source !== parent) return false;
  const okOrigin = e.origin.startsWith('chrome-extension://') || (allowLocalhost && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(e.origin));
  const d = e.data as { source?: unknown } | null;
  return okOrigin && !!d && d.source === 'pokehelper';
}

export function acceptMessage(e: IncomingMessage, parent: unknown, allowLocalhost: boolean): FeedPayload | undefined {
  if (!fromPanel(e, parent, allowLocalhost)) return undefined;
  const d = e.data as { type?: unknown; payload?: unknown };
  if (d.type !== undefined) return undefined;
  return isFeedPayload(d.payload) ? d.payload : undefined;
}

/** Résultat d'un switch demandé à Showdown. */
export interface ActionResult { species: string; ok: boolean; reason?: string; }

export function acceptActionResult(e: IncomingMessage, parent: unknown, allowLocalhost: boolean): ActionResult | undefined {
  if (!fromPanel(e, parent, allowLocalhost)) return undefined;
  const d = e.data as { type?: unknown; species?: unknown; result?: { ok?: unknown; reason?: unknown } };
  if (d.type !== 'action-result' || !d.result || typeof d.result.ok !== 'boolean') return undefined;
  return { species: String(d.species ?? ''), ok: d.result.ok, reason: typeof d.result.reason === 'string' ? d.result.reason : undefined };
}

/** Demande à Showdown (via le panneau) de switcher ; garde le dernier résultat quelques secondes. */
export function useSwitchAction(enabled: boolean) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onMessage = (e: MessageEvent) => {
      const r = acceptActionResult(e, window.parent, import.meta.env.DEV);
      if (!r) return;
      setPending(null);
      setResult(r);
      clearTimeout(timer);
      timer = setTimeout(() => setResult(null), 4000);
    };
    window.addEventListener('message', onMessage);
    return () => { window.removeEventListener('message', onMessage); clearTimeout(timer); };
  }, [enabled]);
  const requestSwitch = (index: number, species: string) => {
    if (!enabled) return;
    setPending(species);
    setResult(null);
    window.parent.postMessage({ source: 'pokehelper-site', type: 'switch', index, species }, '*');
    // Sans réponse (panneau d'une ancienne version…), on ne reste pas bloqué.
    setTimeout(() => setPending((cur) => (cur === species ? null : cur)), 3000);
  };
  return { pending, result, requestSwitch };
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
