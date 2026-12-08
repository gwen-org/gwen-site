import { useEffect, useRef, useState } from 'react';
import CloudDown from '../components/CloudDown';
import CloudDownPulse from '../components/CloudDownPulse';
import { CloudDownV2, NotFoundV2 } from '../components/CloudScreensV2';
import { V2_LOOK, V3_LOOK, V4_LOOK } from '../components/StatusScreen';
import { SyncBarView } from '../components/SyncBar';

/**
 * Prévia das telas de "nuvem fora do ar". SÓ EM DESENVOLVIMENTO: não entra no build.
 * Com o `yarn app` ou o `yarn dev` rodando, abra no navegador:
 *   http://localhost:1420/#preview-nuvem
 * Não usa o Supabase, não mexe em dado nenhum e não escreve no histórico de login:
 * as telas aparecem com valores de mentira.
 *
 * Teste A/B: cada rodada de ideias é uma guia e fica guardada. Ajuste novo vira guia nova, nada é apagado.
 * O efeito do pulso vale para qualquer guia com pulso. Na guia mais nova, cada escolha de visual
 * (digitação, caixa alta, código, prompt, fundo, contraste, tamanhos e larguras) é um controle à parte.
 */
const TABS = [
  {
    id: 'antigas',
    nome: 'Antigas',
    desc: 'Primeira rodada: tela cheia em coluna e as faixas dentro do app. Não têm pulso.',
    views: [
      { id: 'tela', label: 'Tela cheia · nuvem fora do ar' },
      { id: 'tela-vazia', label: 'Tela cheia · sem dados guardados' },
      { id: 'tela-offline', label: 'Tela cheia · sem internet' },
      { id: 'faixa', label: 'Faixa no app · fora do ar' },
      { id: 'faixa-fila', label: 'Faixa no app · fora do ar com 3 esperando' },
      { id: 'faixa-espera', label: 'Faixa no app · nuvem de pé, 3 esperando' },
    ],
  },
  {
    id: 'novas',
    nome: 'Novas · Pulso',
    desc: 'Segunda rodada: barra de janela, pulso, título com contorno e fila de alterações.',
    pulse: true,
    views: [
      { id: 'pulso', label: 'Fora do ar · 3 esperando' },
      { id: 'pulso-zero', label: 'Fora do ar · nada esperando' },
      { id: 'pulso-vazia', label: 'Sem dados guardados' },
      { id: 'pulso-offline', label: 'Sem internet' },
    ],
  },
  {
    id: 'novas2',
    nome: 'Novas 2 · Pulso 2',
    desc: 'Terceira rodada, congelada como estava: molde único, título grande, código do erro em etiqueta, fundo liso.',
    pulse: true,
    flash: true,
    views: [
      { id: 'v2-fora', label: 'Nuvem fora do ar' },
      { id: 'v2-vazia', label: 'Sem dados guardados' },
      { id: 'v2-offline', label: 'Sem internet' },
      { id: 'v2-404', label: '404' },
    ],
  },
  {
    id: 'novas3',
    nome: 'Novas 3 · Pulso 3',
    desc: 'Quarta rodada, no mesmo molde, com cada escolha de visual num controle separado para você testar à vontade.',
    pulse: true,
    look: true,
    flash: true,
    views: [
      { id: 'v2-fora', label: 'Nuvem fora do ar' },
      { id: 'v2-vazia', label: 'Sem dados guardados' },
      { id: 'v2-offline', label: 'Sem internet' },
      { id: 'v2-404', label: '404' },
    ],
  },
  {
    id: 'novas4',
    nome: 'Novas 4 · Pulso 4',
    desc: 'Quinta rodada: fundo em camadas separadas (cor, luz, grade, manchas), código no rodapé, rodapé fixo com a proporção do conteúdo, digitação no ritmo da landing com som e o círculo branco da abertura.',
    pulse: true,
    flash: true,
    look4: true,
    views: [
      { id: 'v2-fora', label: 'Nuvem fora do ar' },
      { id: 'v2-vazia', label: 'Sem dados guardados' },
      { id: 'v2-offline', label: 'Sem internet' },
      { id: 'v2-404', label: '404' },
    ],
  },
];

const EFFECTS = [
  { id: 'rings', label: 'Anéis' },
  { id: 'breath', label: 'Respiração (luz branca)' },
  { id: 'ripple', label: 'Anéis abrindo (1ª tentativa)' },
  { id: 'flash', label: 'Círculo branco da landing' },
  { id: 'none', label: 'Sem efeito' },
];

/** Grupo de botões de uma escolha só, com nome à esquerda */
function Seg({ nome, value, onChange, options }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="mono text-[11px] text-muted">{nome}</span>
      <div className="flex items-center gap-1.5 flex-wrap">
        {options.map(([v, label]) => (
          <button key={String(v)} type="button" className={`gbtn gbtn-sm ${value === v ? 'gbtn-accent' : 'gbtn-ghost'}`} onClick={() => onChange(v)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Slider({ nome, value, onChange, min, max, step = 1, unit = 'px' }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="mono text-[11px] text-muted flex justify-between">
        {nome}
        <span className="text-bone tabular">
          {value}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
    </label>
  );
}

export default function PreviewCloud() {
  const [tabId, setTabId] = useState('novas4');
  const [view, setView] = useState('v2-fora');
  const [effect, setEffect] = useState('rings');
  const [look, setLook] = useState(V3_LOOK);
  const [look4, setLook4] = useState(V4_LOOK);
  const [replay, setReplay] = useState(0);
  const [panel, setPanel] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [nextAt, setNextAt] = useState(() => Date.now() + 15_000);
  const [said, setSaid] = useState('');
  const timer = useRef(null);

  const tab = TABS.find((t) => t.id === tabId);
  const set = (k) => (v) => setLook((l) => ({ ...l, [k]: v }));
  const set4 = (k) => (v) => setLook4((l) => ({ ...l, [k]: v }));
  const setFx = (k) => (v) => setLook4((l) => ({ ...l, fx: { ...l.fx, [k]: v } }));
  // a guia 2 fica com o visual de quando foi feita; a 3 e a 4 usam os controles de cada uma
  const activeLook = tab.look4 ? look4 : tab.look ? look : V2_LOOK;
  // o círculo branco só existe nas guias do molde novo; nas outras o pulso volta para os anéis
  const eff = effect === 'flash' && !tab.flash ? 'rings' : effect;

  // "Tentar de novo" de mentira: mostra o estado "tentando" por um instante e reinicia a contagem
  const fakeRetry = () => {
    setRetrying(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRetrying(false);
      setNextAt(Date.now() + 15_000);
    }, 1500);
  };

  // como no app: quando a contagem chega a zero, tenta sozinho de novo e a barra recomeça
  useEffect(() => {
    const id = setInterval(() => {
      if (!retrying && Date.now() >= nextAt) fakeRetry();
    }, 500);
    return () => clearInterval(id);
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  const pickTab = (t) => {
    setTabId(t.id);
    setView(t.views[0].id);
    setSaid('');
    setNextAt(Date.now() + 15_000);
  };

  const cached = () => setSaid('Prévia: aqui o app abriria com os dados guardados.');
  const local = () => setSaid('Prévia: aqui o app iria para o modo local.');
  const report = () => setSaid('Prévia: aqui abriria o site, no formulário de contato em "Encontrei um problema".');
  const home = () => setSaid('Prévia: aqui o app voltaria para o início.');

  let screen = null;
  if (view.startsWith('v2-')) {
    screen =
      view === 'v2-404' ? (
        <NotFoundV2 effect={eff} look={activeLook} onHome={home} onReport={report} version="prévia" />
      ) : (
        <CloudDownV2
          kind={view === 'v2-vazia' ? 'empty' : view === 'v2-offline' ? 'offline' : 'down'}
          effect={eff}
          look={activeLook}
          onRetry={fakeRetry}
          retrying={retrying}
          nextAt={nextAt}
          onOpenCached={view === 'v2-vazia' ? null : cached}
          onLocal={local}
          onReport={report}
          version="prévia"
          lastError={view === 'v2-offline' ? 'sem internet' : 'HTTP 526'}
          pending={view === 'v2-fora' ? 3 : 0}
        />
      );
  } else if (view.startsWith('pulso')) {
    screen = (
      <CloudDownPulse
        effect={eff}
        onRetry={fakeRetry}
        retrying={retrying}
        nextAt={nextAt}
        onOpenCached={view === 'pulso-vazia' ? null : cached}
        onLocal={local}
        version="prévia"
        offline={view === 'pulso-offline'}
        lastError={view === 'pulso-offline' ? 'sem internet' : 'HTTP 526'}
        pending={view === 'pulso-zero' ? 0 : 3}
      />
    );
  } else if (view.startsWith('tela')) {
    screen = (
      <CloudDown
        onRetry={fakeRetry}
        retrying={retrying}
        nextAt={nextAt}
        onOpenCached={view === 'tela-vazia' ? null : cached}
        onLocal={local}
        version="prévia"
        offline={view === 'tela-offline'}
        lastError={view === 'tela-offline' ? 'sem internet' : 'HTTP 526'}
      />
    );
  } else {
    screen = (
      <div className="h-full flex flex-col">
        <div className="px-6 h-12 flex items-center border-b border-rule text-muted text-[13px]">(topo do app, de mentira)</div>
        <SyncBarView
          down={view !== 'faixa-espera'}
          lastError={view === 'faixa-espera' ? '' : 'HTTP 526'}
          count={view === 'faixa' ? 0 : 3}
          busy={false}
          offline={false}
          onSend={() => setSaid('Prévia: aqui o app tentaria falar com a nuvem de novo.')}
        />
        <div className="flex-1 flex items-center justify-center text-muted text-[13px]">(conteúdo do app, de mentira)</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 flex-wrap px-4 py-2 border-b border-rule bg-[var(--c-surface-alt)] text-[12px] shrink-0">
        <span className="mono text-muted mr-1">prévia</span>
        {TABS.map((t) => (
          <button key={t.id} type="button" className={`gbtn gbtn-sm ${tabId === t.id ? 'gbtn-primary' : 'gbtn-ghost'}`} onClick={() => pickTab(t)}>
            {t.nome}
          </button>
        ))}
        <a className="gbtn gbtn-ghost gbtn-sm" href="/404?ab">Novas 5 · 404 (na landing)</a>
        <a className="gbtn gbtn-ghost gbtn-sm" href="/status/nuvem?ab">Novas 5 · nuvem (na landing)</a>
        <button type="button" className="gbtn gbtn-quiet gbtn-sm ml-auto" onClick={() => setPanel((p) => !p)}>
          {panel ? 'Esconder painel' : 'Mostrar painel'}
        </button>
      </div>

      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 relative">
          <div key={replay} className="h-full">
            {screen}
          </div>
          {said && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 card px-4 py-2 text-[13px] z-20" role="status">
              {said}
            </p>
          )}
        </div>

        {panel && (
          <aside className="w-[320px] shrink-0 border-l border-rule bg-[var(--c-surface-alt)] overflow-y-auto p-4 flex flex-col gap-4 text-[12px]">
            <p className="text-muted leading-relaxed">{tab.desc}</p>
            <Seg
              nome="tela"
              value={view}
              onChange={(v) => {
                setView(v);
                setSaid('');
              }}
              options={tab.views.map((v) => [v.id, v.label])}
            />
            {tab.pulse && <Seg nome="efeito do pulso" value={eff} onChange={setEffect} options={EFFECTS.filter((e) => tab.flash || e.id !== 'flash').map((e) => [e.id, e.label])} />}
            {(tab.look || tab.look4) && (
              <button type="button" className="gbtn gbtn-ghost gbtn-sm self-start" onClick={() => setReplay((r) => r + 1)}>
                Repetir animações
              </button>
            )}

            {tab.look4 && (
              <>
                <div className="flex items-center justify-between border-t border-rule pt-3">
                  <span className="mono text-[11px] text-muted">ajustes do visual</span>
                  <button type="button" className="gbtn gbtn-quiet gbtn-xs" onClick={() => setLook4(V4_LOOK)}>
                    Restaurar
                  </button>
                </div>
                <Seg nome="digitação do título" value={look4.typing} onChange={set4('typing')} options={[[false, 'Não'], [true, 'Sim']]} />
                <Seg nome="som (digitação e clique)" value={look4.typeSound} onChange={set4('typeSound')} options={[[false, 'Sem som'], [true, 'Com som']]} />
                <Slider nome="ritmo da digitação (1 = landing)" value={look4.typeSpeed} onChange={set4('typeSpeed')} min={0.4} max={2} step={0.1} unit="x" />
                <Seg nome="caixa do título" value={look4.upper} onChange={set4('upper')} options={[[false, 'Normal'], [true, 'CAIXA ALTA']]} />
                <Seg nome="código do erro" value={look4.codeStyle} onChange={set4('codeStyle')} options={[['wordmark', 'Gigante no rodapé'], ['behind', 'Gigante atrás do texto'], ['footer', 'Texto no rodapé'], ['big', 'Número grande em cima'], ['chip', 'Etiqueta']]} />
                {['wordmark', 'behind', 'big'].includes(look4.codeStyle) && (
                  <Seg nome="número com pontos (5.2.6)" value={look4.codeDots} onChange={set4('codeDots')} options={[[true, 'Com pontos'], [false, 'Colado (526)']]} />
                )}
                <Seg nome="linha de baixo do rodapé" value={look4.footerRow} onChange={set4('footerRow')} options={[['landing', '© 2026 e versão'], ['name', 'Nome e versão'], ['none', 'Sem texto']]} />
                {['wordmark', 'behind'].includes(look4.codeStyle) && (
                  <Seg nome="número gigante" value={look4.wordmarkFill} onChange={set4('wordmarkFill')} options={[['outline', 'Só contorno'], ['solid', 'Preenchido claro']]} />
                )}
                {['wordmark', 'behind', 'big'].includes(look4.codeStyle) && (
                  <>
                    <Slider nome="força do número (cor)" value={look4.wordmarkI} onChange={set4('wordmarkI')} min={5} max={70} unit="%" />
                    <Slider nome="tamanho do número" value={look4.wordmarkS} onChange={set4('wordmarkS')} min={40} max={160} unit="%" />
                  </>
                )}
                <Seg nome="arredondamento dos botões" value={look4.btnShape} onChange={set4('btnShape')} options={[['app', 'Como o app'], ['pill', 'Bem redondo'], ['round', 'Médio'], ['square', 'Quase reto']]} />
                <Seg nome="$ gwen --nuvem" value={look4.promptPos} onChange={set4('promptPos')} options={[['none', 'Sem'], ['under', 'Abaixo do símbolo'], ['bar', 'Na barra']]} />

                <div className="border-t border-rule pt-3 flex flex-col gap-4">
                  <span className="mono text-[11px] text-muted">fundo, cada camada à parte</span>
                  <Seg nome="cor de fundo" value={look4.fx.color} onChange={setFx('color')} options={[['tema', 'Tema do app'], ['deep', 'Escuro profundo'], ['dark', 'Dark da landing'], ['light', 'Light da landing']]} />
                  <Slider nome="luz (0 = desligada)" value={look4.fx.luz} onChange={setFx('luz')} min={0} max={100} unit="%" />
                  <Slider nome="grade (0 = desligada)" value={look4.fx.grid} onChange={setFx('grid')} min={0} max={100} unit="%" />
                  <Seg nome="quantidade de manchas" value={look4.fx.blobs} onChange={setFx('blobs')} options={[[0, '0'], [1, '1'], [2, '2'], [3, '3']]} />
                  <Slider nome="força das manchas" value={look4.fx.blobsI} onChange={setFx('blobsI')} min={0} max={100} unit="%" />
                </div>

                <div className="border-t border-rule pt-3 flex flex-col gap-4">
                  <span className="mono text-[11px] text-muted">layout</span>
                  <Seg nome="rodapé fixo embaixo" value={look4.footerPinned} onChange={set4('footerPinned')} options={[[true, 'Sim'], [false, 'Não']]} />
                  <Slider nome="zoom do conteúdo (zoom out)" value={look4.zoom} onChange={set4('zoom')} min={50} max={110} unit="%" />
                  <Seg nome="alinhamento do conteúdo" value={look4.align} onChange={set4('align')} options={[['center', 'Centro'], ['top', 'Topo']]} />
                  <Seg nome="contraste" value={look4.strong} onChange={set4('strong')} options={[[false, 'Padrão'], [true, 'Mais forte']]} />
                  <Seg nome="barra sem fila" value={look4.barAlways} onChange={set4('barAlways')} options={[[false, 'Esconder'], [true, 'Mostrar']]} />
                  <Seg nome="quebra do texto" value={look4.balance} onChange={set4('balance')} options={[[false, 'Normal'], [true, 'Equilibrada']]} />
                  <Slider nome="tamanho do título" value={look4.titleSize} onChange={set4('titleSize')} min={40} max={120} />
                  <Slider nome="largura do título" value={look4.titleWidth} onChange={set4('titleWidth')} min={360} max={1200} step={10} />
                  <Slider nome="tamanho do texto" value={look4.textSize} onChange={set4('textSize')} min={12} max={22} />
                  <Slider nome="largura do texto" value={look4.textWidth} onChange={set4('textWidth')} min={280} max={760} step={10} />
                </div>
              </>
            )}

            {tab.look && (
              <>
                <div className="flex items-center justify-between border-t border-rule pt-3">
                  <span className="mono text-[11px] text-muted">ajustes do visual</span>
                  <button type="button" className="gbtn gbtn-quiet gbtn-xs" onClick={() => setLook(V3_LOOK)}>
                    Restaurar
                  </button>
                </div>
                <Seg nome="digitação do título" value={look.typing} onChange={set('typing')} options={[[false, 'Não'], [true, 'Sim']]} />
                <Seg nome="caixa do título" value={look.upper} onChange={set('upper')} options={[[false, 'Normal'], [true, 'CAIXA ALTA']]} />
                <Seg nome="código do erro" value={look.codeStyle} onChange={set('codeStyle')} options={[['big', 'Número grande'], ['chip', 'Etiqueta']]} />
                <Seg nome="$ gwen --nuvem" value={look.promptPos} onChange={set('promptPos')} options={[['none', 'Sem'], ['under', 'Abaixo do símbolo'], ['bar', 'Na barra']]} />
                <Seg nome="fundo" value={look.bg} onChange={set('bg')} options={[['plain', 'Liso'], ['light', 'Luz da landing']]} />
                <Seg nome="contraste" value={look.strong} onChange={set('strong')} options={[[false, 'Padrão'], [true, 'Mais forte']]} />
                <Seg nome="barra sem fila" value={look.barAlways} onChange={set('barAlways')} options={[[false, 'Esconder'], [true, 'Mostrar']]} />
                <Seg nome="quebra do texto" value={look.balance} onChange={set('balance')} options={[[false, 'Normal'], [true, 'Equilibrada']]} />
                <Slider nome="tamanho do título" value={look.titleSize} onChange={set('titleSize')} min={40} max={120} />
                <Slider nome="largura do título" value={look.titleWidth} onChange={set('titleWidth')} min={360} max={1200} step={10} />
                <Slider nome="tamanho do texto" value={look.textSize} onChange={set('textSize')} min={12} max={22} />
                <Slider nome="largura do texto" value={look.textWidth} onChange={set('textWidth')} min={280} max={760} step={10} />
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
