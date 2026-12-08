import { useEffect, useRef, useState } from 'react';
import { ArrowClockwise, Cloud, HardDrive } from './phosphor';
import BrandArt from './BrandArt';
import { Label } from './Modal';
import { useCloudStatus } from '../lib/cloudStatus';

/**
 * Tela para quando a nuvem não responde ao abrir a G.W.E.N. no modo conta.
 * Não é tela de login: o login continua guardado neste computador e nada foi apagado.
 * Tenta de novo sozinha (o AccountGate chama `onRetry` e informa `nextAt`).
 * Se há dados guardados da última vez, deixa abrir com eles (`onOpenCached`).
 */
export default function CloudDown({ onRetry, retrying, nextAt, onOpenCached, onLocal, version, offline: offlineProp, lastError: lastErrorProp }) {
  const cloud = useCloudStatus();
  const [left, setLeft] = useState(0);
  const primary = useRef(null);
  // `offline` e `lastError` só são passados pela prévia (pages/PreviewCloud.jsx); no app vêm do navegador e do cloudStatus
  const offline = offlineProp ?? (typeof navigator !== 'undefined' && navigator.onLine === false);
  const lastError = lastErrorProp ?? cloud.lastError;

  useEffect(() => {
    primary.current?.focus();
  }, []);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.round((nextAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextAt]);

  return (
    <div className="h-full overflow-y-auto relative">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(50% 40% at 50% 28%, color-mix(in srgb, var(--c-phosphor) 12%, transparent), transparent 70%)' }}
      />
      <div className="relative min-h-full flex flex-col items-center justify-center gap-6 px-6 py-10">
        <div className="anim-fade">
          <BrandArt tagline={false} className="w-[200px]" />
        </div>

        <div className="w-full max-w-[400px] anim-rise" role="alert">
          <h1 className="font-display text-[24px] leading-tight font-bold mb-1.5 text-center">
            {offline ? 'Você está sem internet.' : 'A nuvem não está respondendo.'}
          </h1>
          <p className="text-muted text-[13px] leading-relaxed mb-3 text-center">
            Não consegui falar com o servidor. Pode ser instabilidade dele ou da sua conexão. Seu login continua guardado
            neste computador e nada foi apagado.
          </p>
          {onOpenCached ? (
            <p className="text-muted text-[13px] leading-relaxed mb-6 text-center">
              Dá para abrir com os últimos dados guardados aqui. Tudo que você mudar enquanto isso fica neste computador e
              segue sozinho para a nuvem quando ela voltar.
            </p>
          ) : (
            <p className="text-muted text-[13px] leading-relaxed mb-6 text-center">
              Ainda não há dados guardados neste computador para abrir sem a nuvem. Assim que ela responder, a G.W.E.N.
              abre sozinha.
            </p>
          )}

          <button ref={primary} type="button" className="gbtn gbtn-primary w-full" onClick={onRetry} disabled={retrying}>
            <ArrowClockwise size={14} />
            <Label>{retrying ? 'Tentando' : 'Tentar de novo'}</Label>
          </button>
          {onOpenCached && (
            <button type="button" className="gbtn gbtn-ghost w-full mt-2" onClick={onOpenCached}>
              <HardDrive size={14} />
              <Label>Abrir com os dados guardados</Label>
            </button>
          )}
          <button type="button" className="gbtn gbtn-ghost w-full mt-2" onClick={onLocal}>
            <Cloud size={14} />
            <Label>Usar o modo local neste computador</Label>
          </button>

          <p className="sr-only" role="status">
            {retrying ? 'Tentando falar com a nuvem.' : ''}
          </p>
          <p className="mono text-[12px] text-muted text-center mt-5" aria-hidden="true">
            {retrying ? 'tentando agora' : `nova tentativa em ${left} s`}
            <span className="blink">_</span>
          </p>
          {lastError && <p className="mono text-[11px] text-muted text-center mt-1.5">último erro: {lastError}</p>}
        </div>

        <p className="text-[12px] text-center leading-relaxed text-muted">G.W.E.N.{version ? ` · v${version}` : ''}</p>
      </div>
    </div>
  );
}
