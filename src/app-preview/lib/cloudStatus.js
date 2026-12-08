import { useSyncExternalStore } from 'react';
import { logAuthEvent } from './cloudConfig';

/**
 * Estado da conexão com a nuvem (modo conta).
 *
 * O `fetch` do cliente Supabase (lib/supabase.js) avisa aqui cada resposta e cada falha.
 * Duas falhas seguidas marcam a nuvem como fora do ar; a primeira resposta boa tira o
 * aviso. A faixa do app (SyncBar) e a tela de entrada (AccountGate) leem este estado.
 * A queda e a volta entram no histórico de login (gwen.auth.log) como CLOUD_DOWN e CLOUD_UP.
 */
const DOWN_AFTER = 2;

let state = { down: false, failures: 0, since: null, lastError: '' };
const listeners = new Set();

const set = (next) => {
  state = next;
  listeners.forEach((l) => l());
};

export const getCloudStatus = () => state;

export function subscribeCloudStatus(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** `reason`: texto curto para mostrar, como "HTTP 526" ou "sem resposta do servidor" */
export function reportCloudFailure(reason) {
  const failures = state.failures + 1;
  const down = failures >= DOWN_AFTER;
  if (down && !state.down) logAuthEvent('CLOUD_DOWN');
  if (state.down === down && state.lastError === reason && failures > DOWN_AFTER) return; // nada novo para mostrar
  set({ down, failures, since: down ? state.since || new Date().toISOString() : null, lastError: reason });
}

export function reportCloudOk() {
  if (!state.failures && !state.down) return;
  if (state.down) logAuthEvent('CLOUD_UP');
  set({ down: false, failures: 0, since: null, lastError: '' });
}

export const useCloudStatus = () => useSyncExternalStore(subscribeCloudStatus, getCloudStatus);
