import { useEffect, useRef, useState } from 'react';
import { ArrowClockwise, CloudSlash, HardDrive } from './phosphor';
import { Label } from './Modal';
import { useCloudStatus } from '../lib/cloudStatus';
import { OUTBOX_EVENT, pendingCount } from '../lib/outbox';
import PulseMark from './PulseMark';

/**
 * Tela cheia para quando a nuvem não responde (variante "pulso").
 * Mesma ideia e mesmas props da CloudDown, com outra cara: barra de topo de janela, pulso, título
 * com a segunda parte só em contorno (como na landing), fila de alterações e contagem para tentar de novo.
 * O login continua guardado e nada foi apagado. `pending` só é passado pela prévia.
 */
export default function CloudDownPulse({ onRetry, retrying, nextAt, onOpenCached, onLocal, version, offline: offlineProp, lastError: lastErrorProp, pending: pendingProp, effect = 'rings' }) {
  const cloud = useCloudStatus();
  const [left, setLeft] = useState(0);
  const [count, setCount] = useState(() => pendingCount());
  const primary = useRef(null);
  const offline = offlineProp ?? (typeof navigator !== 'undefined' && navigator.onLine === false);
  const lastError = lastErrorProp ?? cloud.lastError;
  const waiting = pendingProp ?? count;
  const total = Math.max(1, Math.round((nextAt - Date.now()) / 1000));

  useEffect(() => {
    primary.current?.focus();
  }, []);

  useEffect(() => {
    const onCount = () => setCount(pendingCount());
    window.addEventListener(OUTBOX_EVENT, onCount);
    return () => window.removeEventListener(OUTBOX_EVENT, onCount);
  }, []);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.round((nextAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextAt]);

  return (
    <div className="h-full flex flex-col" role="alert">
      <style>{`
        @keyframes cdp-ring{0%{transform:scale(1);opacity:.7}100%{transform:scale(3.2);opacity:0}}
        @keyframes cdp-ping{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--c-bone) 50%,transparent)}70%{box-shadow:0 0 0 8px transparent}100%{box-shadow:0 0 0 0 transparent}}
        @keyframes cdp-charge{from{transform:scaleX(.04)}to{transform:scaleX(1)}}
        @keyframes cdp-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        .cdp-ring{animation:cdp-ring 2.6s ease-out infinite}
        .cdp-ping{animation:cdp-ping 2.4s infinite}
        .cdp-in{animation:cdp-in .6s ease both}
        @media (prefers-reduced-motion:reduce){.cdp-ring,.cdp-ping,.cdp-in{animation:none}}
      `}</style>

      <div className="flex items-center justify-between gap-4 px-4 h-10 border-b border-rule mono text-[11.5px] text-muted shrink-0">
        <span>
          <span aria-hidden="true" className="tracking-[3px] mr-2.5">...</span>G.W.E.N. / Nuvem
        </span>
        <span aria-hidden="true" className="flex items-center">
          <span className="cdp-ping inline-block w-1.5 h-1.5 rounded-full bg-bone mr-2" />
          {retrying ? 'tentando agora' : `tentando de novo em ${left}s`}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <div className="relative isolate min-h-full flex flex-col items-center justify-center text-center px-6 py-10">
          <div className="mb-6">
            <PulseMark icon={CloudSlash} effect={effect} />
          </div>

          <p className="mono text-[12px] tracking-[.06em] text-muted mb-3" aria-hidden="true">
            $ gwen <b className="text-bone font-medium">--nuvem</b>
            <span className="blink">_</span>
          </p>

          <h1 className="font-display text-[56px] sm:text-[72px] leading-[.95] tracking-[.01em] cdp-in">
            {offline ? 'Sem ' : 'Nuvem fora '}
            <span className="text-transparent" style={{ WebkitTextStroke: '1px var(--c-bone)' }}>
              {offline ? 'internet.' : 'do ar.'}
            </span>
          </h1>

          <p className="text-muted text-[14px] leading-relaxed mt-5 max-w-[400px]">
            Seu login continua guardado neste computador e nada foi apagado.{' '}
            {onOpenCached
              ? 'O que você mudar agora fica aqui e sobe sozinho quando a nuvem voltar.'
              : 'Ainda não há dados guardados aqui. Assim que ela responder, a G.W.E.N. abre sozinha.'}
          </p>

          <div className="mt-6 w-full max-w-[340px]" aria-hidden="true">
            <div className="h-[2px] bg-rule">
              <div
                key={`${nextAt}-${retrying}`}
                className="h-[2px] bg-bone origin-left"
                style={retrying ? { transform: 'scaleX(1)' } : { animation: `cdp-charge ${total}s linear forwards` }}
              />
            </div>
            <p className="mono text-[12px] text-muted mt-2 text-left">
              {waiting > 0 ? `${waiting} ${waiting === 1 ? 'alteração esperando' : 'alterações esperando'} para subir` : 'nenhuma alteração esperando para subir'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {onOpenCached && (
              <button ref={primary} type="button" className="gbtn gbtn-primary" onClick={onOpenCached}>
                <HardDrive size={14} />
                <Label>Abrir a G.W.E.N.</Label>
              </button>
            )}
            <button ref={onOpenCached ? null : primary} type="button" className="gbtn gbtn-ghost" onClick={onRetry} disabled={retrying}>
              <ArrowClockwise size={14} />
              <Label>{retrying ? 'Tentando' : 'Tentar agora'}</Label>
            </button>
            <button type="button" className="gbtn gbtn-ghost" onClick={onLocal}>
              <Label>Usar local</Label>
            </button>
          </div>

          <p className="sr-only" role="status">
            {retrying ? 'Tentando falar com a nuvem.' : ''}
          </p>
          {lastError && <p className="mono text-[11px] text-muted mt-5">último erro: {lastError}</p>}
          <p className="text-[12px] text-muted mt-2">G.W.E.N.{version ? ` · v${version}` : ''}</p>
        </div>
      </div>
    </div>
  );
}
