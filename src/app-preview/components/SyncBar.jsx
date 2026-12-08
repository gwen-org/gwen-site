import { CloudSlash } from './phosphor';
import { Label } from './Modal';

const RETRY_MS = 30_000;

export function SyncBarView({ down, lastError, count, busy, onSend, offline }) {
  const noNet = offline ?? (typeof navigator !== 'undefined' && navigator.onLine === false);
  return (
    <div className="flex items-center gap-3 px-6 min-h-10 py-1.5 border-b border-rule bg-[var(--c-surface-alt)] text-[13px] anim-fade" role="status">
      <CloudSlash size={16} className="text-muted shrink-0" />
      <span className="flex-1">
        {down ? (
          <>
            {noNet ? 'Sem internet.' : 'A nuvem não está respondendo.'} Tudo que você mudar fica guardado neste computador e
            segue sozinho quando ela voltar.
            {count > 0 && ` Esperando agora: ${count}.`}
            {lastError && <span className="text-muted"> (último erro: {lastError})</span>}
          </>
        ) : (
          <>
            {count} {count === 1 ? 'registro guardado' : 'registros guardados'} neste computador, esperando a nuvem.{' '}
            <span className="text-muted">Seguem sozinhos quando a conexão e o login voltarem.</span>
          </>
        )}
      </span>
      <button className="gbtn gbtn-ghost gbtn-sm" onClick={onSend} disabled={busy}>
        <Label>{busy ? 'Tentando' : down ? 'Tentar agora' : 'Enviar agora'}</Label>
      </button>
    </div>
  );
}
