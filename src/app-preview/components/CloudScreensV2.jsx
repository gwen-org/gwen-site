import { useEffect, useMemo, useState } from 'react';
import { ArrowClockwise, ArrowSquareOut, Cloud, CloudSlash, Database, HardDrive, House, Question, WifiSlash } from './phosphor';
import StatusScreen, { V3_LOOK } from './StatusScreen';
import { Label } from './Modal';
import { useCloudStatus } from '../lib/cloudStatus';
import { OUTBOX_EVENT, pendingCount } from '../lib/outbox';
import { openLink } from '../lib/native';

const REPORT_URL = 'https://gwenapp.vercel.app/contato?assunto=problema';

/** Com contraste forte, o botão claro ganha uma borda que se vê sobre o fundo escuro */
const ghostStyle = (look) => ({
  ...(look.strong ? { borderColor: 'color-mix(in srgb, var(--c-bone) 40%, transparent)' } : null),
  ...btnShape(look),
});

/** Arredondamento dos botões (teste A/B). Sem `btnShape` o botão fica como o app, via .gbtn */
const SHAPES = { app: undefined, pill: '999px', round: '14px', square: '2px' };
const btnShape = (look) => (SHAPES[look.btnShape] ? { borderRadius: SHAPES[look.btnShape] } : null);

/** Link de texto para relatar o erro no site (abre o formulário de contato já em "Encontrei um problema") */
function ReportLink({ onReport }) {
  return (
    <button type="button" className="inline-flex items-center gap-1.5 text-[13px] text-muted underline hover:text-bone" onClick={onReport ?? (() => openLink(REPORT_URL))}>
      <ArrowSquareOut size={13} />
      Relatar este erro no site
    </button>
  );
}

/**
 * Pulso 2: tela cheia para a nuvem que não responde, no molde StatusScreen.
 *   kind 'down'     nuvem fora do ar, com dados guardados neste computador
 *   kind 'empty'    nuvem fora do ar e sem dados guardados
 *   kind 'offline'  sem internet
 * As props são as mesmas da CloudDown, mais `effect` e `pending` (só a prévia passa `pending`).
 */
export function CloudDownV2({ kind = 'down', effect = 'rings', look = V3_LOOK, onRetry, retrying, nextAt, onOpenCached, onLocal, onReport, version, lastError: lastErrorProp, pending: pendingProp }) {
  const cloud = useCloudStatus();
  const [left, setLeft] = useState(0);
  const [count, setCount] = useState(() => pendingCount());
  const lastError = lastErrorProp ?? cloud.lastError;
  const waiting = pendingProp ?? count;
  // a duração da barra é calculada uma vez por tentativa; recalcular a cada segundo reiniciaria a animação
  const total = useMemo(() => Math.max(1, Math.round((nextAt - Date.now()) / 1000)), [nextAt]);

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

  const T = {
    down: {
      icon: CloudSlash,
      title: 'Nuvem fora',
      outline: 'do ar.',
      text: 'Seu login continua guardado neste computador e nada foi apagado. O que você mudar agora fica aqui e sobe sozinho quando a nuvem voltar.',
    },
    empty: {
      icon: Database,
      title: 'Sem dados',
      outline: 'guardados.',
      text: 'A nuvem não está respondendo e ainda não há dados guardados neste computador. Assim que ela voltar, a G.W.E.N. abre sozinha.',
    },
    offline: {
      icon: WifiSlash,
      title: 'Sem',
      outline: 'internet.',
      text: 'Seu login continua guardado neste computador e nada foi apagado. Assim que a conexão voltar, a G.W.E.N. segue sozinha.',
    },
  }[kind];

  return (
    <StatusScreen
      icon={T.icon}
      effect={effect}
      barLeft="G.W.E.N. / Nuvem"
      barRight={retrying ? 'tentando agora' : `tentando de novo em ${left}s`}
      ping
      prompt="--nuvem"
      title={T.title}
      outline={T.outline}
      text={T.text}
      look={look}
      code={lastError}
      extra={
        look.barAlways || waiting > 0 ? (
          <div className="mt-7 w-full max-w-[360px]" aria-hidden="true">
            <div className="h-[2px] bg-rule">
              <div
                key={nextAt}
                className="h-[2px] bg-bone origin-left"
                style={retrying ? { transform: 'scaleX(1)' } : { animation: `cdv2-charge ${total}s linear forwards` }}
              />
            </div>
            <style>{'@keyframes cdv2-charge{from{transform:scaleX(.04)}to{transform:scaleX(1)}}'}</style>
            {waiting > 0 && (
              <p className="mono text-[12px] text-muted mt-2 text-left">
                {waiting} {waiting === 1 ? 'alteração esperando' : 'alterações esperando'} para subir
              </p>
            )}
          </div>
        ) : null
      }
      link={<ReportLink onReport={onReport} />}
      footer={`G.W.E.N.${version ? ` · ${/^\d/.test(version) ? 'v' : ''}${version}` : ''}`}
      version={version}
    >
      <button type="button" className="gbtn gbtn-primary gbtn-lg w-full" style={btnShape(look)} onClick={onRetry} disabled={retrying} autoFocus>
        <ArrowClockwise size={14} />
        <Label>{retrying ? 'Tentando' : 'Tentar de novo'}</Label>
      </button>
      {onOpenCached && (
        <button type="button" className="gbtn gbtn-ghost gbtn-lg w-full" style={ghostStyle(look)} onClick={onOpenCached}>
          <HardDrive size={14} />
          <Label>Abrir com os dados guardados</Label>
        </button>
      )}
      <button type="button" className="gbtn gbtn-ghost gbtn-lg w-full" style={ghostStyle(look)} onClick={onLocal}>
        <Cloud size={14} />
        <Label>Usar o modo local neste computador</Label>
      </button>
    </StatusScreen>
  );
}

/** Pulso 2: página não encontrada (404), no mesmo molde. Só na prévia por enquanto. */
export function NotFoundV2({ effect = 'rings', look = V3_LOOK, onHome, onReport, version }) {
  return (
    <StatusScreen
      icon={Question}
      effect={effect}
      look={look}
      barLeft="G.W.E.N. / 404"
      prompt="--404"
      title="Página"
      outline="não encontrada."
      code="404"
      codeLabel="erro"
      link={<ReportLink onReport={onReport} />}
      footer={`G.W.E.N.${version ? ` · ${/^\d/.test(version) ? 'v' : ''}${version}` : ''}`}
      version={version}
    >
      <button type="button" className="gbtn gbtn-primary gbtn-lg w-full" style={btnShape(look)} onClick={onHome} autoFocus>
        <House size={14} />
        <Label>Voltar ao início</Label>
      </button>
    </StatusScreen>
  );
}
