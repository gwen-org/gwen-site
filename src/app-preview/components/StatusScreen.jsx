import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import PulseMark from './PulseMark';
import { KEYS, loadClick, loadTyping, playClick, playTyping } from '../lib/sounds';

/**
 * Molde das telas cheias de estado (nuvem fora do ar, sem dados, sem internet, 404...).
 * Mesma estrutura em todas: barra de janela no topo, símbolo com pulso, título cheio com a segunda parte
 * só em contorno (como o da landing), texto, botões e link para relatar o erro.
 *
 * O visual é controlado por `look` (ver V2_LOOK, V3_LOOK e V4_LOOK), para testar cada escolha à parte na prévia:
 *   titleSize, titleWidth, textSize, textWidth   tamanhos e larguras em px
 *   typing     digita o título, letra por letra
 *   typeSpeed  ritmo da digitação, 1 = o da landing (sem ele, o ritmo antigo de 60 ms por letra)
 *   typeSound  toca o som de teclado da landing e o clique do círculo branco
 *   upper      título em CAIXA ALTA
 *   codeStyle  'wordmark' número gigante só em contorno no rodapé, como o G.W.E.N. do rodapé da landing |
 *              'footer' texto pequeno no rodapé | 'big' número grande em cima do título | 'chip' etiqueta pequena
 *   wordmarkI, wordmarkS   força (% do contorno) e tamanho (%) do número gigante do rodapé
 *   promptPos  onde mostrar "$ gwen --algo": 'under' (abaixo do símbolo) | 'bar' (na barra de cima) | 'none'
 *   bg         fundo antigo: 'plain' liso | 'light' luz da landing (manchas e grade)
 *   fx         fundo novo, cada camada à parte: { color, luz, grid, blobs, blobsI }
 *   strong     contraste mais forte (texto e bordas)
 *   balance    equilibra as linhas do texto, sem palavra sozinha na última linha
 *   barAlways  mostra a barra de nova tentativa mesmo sem alterações esperando
 *   footerPinned, zoom, align   rodapé fixo embaixo; o conteúdo todo é reduzido para `zoom` % (como diminuir o zoom)
 */
export const V2_LOOK = { titleSize: 92, titleWidth: 1200, textSize: 15, textWidth: 500, typing: false, upper: false, codeStyle: 'chip', promptPos: 'under', bg: 'plain', strong: false, balance: false, barAlways: true };
export const V3_LOOK = { titleSize: 72, titleWidth: 900, textSize: 16, textWidth: 560, typing: false, upper: false, codeStyle: 'big', promptPos: 'none', bg: 'light', strong: true, balance: true, barAlways: false };
export const V4_LOOK = {
  titleSize: 72,
  titleWidth: 900,
  textSize: 16,
  textWidth: 560,
  typing: false,
  typeSpeed: 1,
  typeSound: false,
  upper: false,
  btnShape: 'app',
  codeDots: true,
  footerRow: 'landing',
  codeStyle: 'wordmark',
  wordmarkI: 22,
  wordmarkFill: 'outline',
  wordmarkS: 100,
  promptPos: 'none',
  fx: { color: 'dark', luz: 0, grid: 35, blobs: 1, blobsI: 35 },
  strong: true,
  balance: true,
  barAlways: false,
  footerPinned: true,
  zoom: 90,
  align: 'center',
};

/** Cores de fundo: as da landing, com texto e bordas trocados junto. 'tema' deixa as cores do app. */
const LANDING = { bone: '#EDEBE7', muted: '#8C8C94', rule: '#26262A', ruleLight: '#34343A' };
const THEMES = {
  deep: { bg: '#050506', ...LANDING },
  dark: { bg: '#0A0A0B', ...LANDING },
  light: { bg: '#EDEBE7', bone: '#0A0A0B', muted: '#55555C', rule: '#CFCBC4', ruleLight: '#B9B5AD' },
};
function themeStyle(color) {
  const t = THEMES[color];
  if (!t) return undefined;
  return {
    background: t.bg,
    color: t.bone,
    '--c-void': t.bg,
    '--color-void': t.bg,
    '--void': t.bg,
    '--surface': t.bg,
    '--c-bone': t.bone,
    '--color-bone': t.bone,
    '--bone': t.bone,
    '--c-muted': t.muted,
    '--color-muted': t.muted,
    '--muted': t.muted,
    '--c-rule': t.rule,
    '--color-rule': t.rule,
    '--rule': t.rule,
    '--c-rule-light': t.ruleLight,
    '--color-rule-light': t.ruleLight,
  };
}

const MASK = 'radial-gradient(ellipse 60% 55% at 50% 45%, #000 20%, transparent 75%)';
const BLOBS = [
  { width: 560, height: 560, left: -120, top: -80, o: 0.12 },
  { width: 460, height: 460, right: -140, top: '22%', o: 0.09, d: '26s' },
  { width: 380, height: 380, left: '32%', bottom: -180, o: 0.08, d: '30s' },
];

/** Camadas de fundo. Cada uma é independente: luz, grade e manchas, com a força de cada uma */
function Backdrop({ look }) {
  const fx = look.fx;
  let luz = 0;
  let grid = 0;
  let blobs = 0;
  let blobsI = 0;
  let gridAlpha = 4;
  if (fx) {
    ({ luz, grid, blobs, blobsI } = fx);
    gridAlpha = (grid / 100) * 12;
  } else if (look.bg === 'light') {
    luz = 0;
    grid = 1;
    blobs = 3;
    blobsI = 50;
  }
  const gridColor = `color-mix(in srgb, var(--c-bone) ${gridAlpha}%, transparent)`;
  if (!luz && !grid && !blobs) return null;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {luz > 0 && (
        <span
          className="absolute inset-0"
          style={{ background: `radial-gradient(70% 55% at 50% 0%, color-mix(in srgb, var(--c-bone) ${(luz / 100) * 18}%, transparent), transparent 70%)` }}
        />
      )}
      {BLOBS.slice(0, blobs).map((b, i) => (
        <span
          key={i}
          className="ss-blob"
          style={{ width: b.width, height: b.height, left: b.left, right: b.right, top: b.top, bottom: b.bottom, opacity: b.o * (blobsI / 50), animationDuration: b.d }}
        />
      ))}
      {grid > 0 && (
        <span
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
            backgroundSize: '64px 64px',
            maskImage: MASK,
            WebkitMaskImage: MASK,
          }}
        />
      )}
    </div>
  );
}

/**
 * Título que se digita sozinho. O texto inteiro ocupa o lugar desde o começo, então nada pula de linha.
 * Com `speed`, cada letra aparece no instante de uma tecla do som da landing (e o som toca junto, se `sound`).
 */
function TypedTitle({ title, outline, typing, speed, sound }) {
  const total = title.length + 1 + outline.length;
  const [n, setN] = useState(total);

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!typing || reduced) {
      setN(total);
      return undefined;
    }
    setN(0);

    if (speed === undefined) {
      let i = 0;
      const id = setInterval(() => {
        i += 1;
        setN(i);
        if (i >= total) clearInterval(id);
      }, 60);
      return () => clearInterval(id);
    }

    let cancelled = false;
    const timers = [];
    let stop = () => {};
    (async () => {
      if (sound) await loadTyping();
      if (cancelled) return;
      if (sound) stop = playTyping(speed);
      const base = sound ? 0 : KEYS[0];
      const at = (i) => ((KEYS[Math.min(i, KEYS.length - 1)] - base) * 1000) / speed;
      for (let i = 0; i < total; i += 1) timers.push(setTimeout(() => setN(i + 1), at(i)));
      timers.push(setTimeout(() => stop(), at(total - 1) + 250));
    })();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      stop();
    };
  }, [typing, speed, sound, title, outline, total]);

  const filled = title.slice(0, Math.min(n, title.length));
  const outN = Math.max(0, n - title.length - 1);
  const outShown = outline.slice(0, outN);
  const hidden = { visibility: 'hidden' };
  const caret = (
    <span
      className="blink"
      style={{ display: 'inline-block', width: '.06em', height: '.8em', background: 'var(--c-bone)', marginLeft: '.05em', verticalAlign: '-.04em' }}
    />
  );
  const typingNow = typing && n < total;

  return (
    <>
      <span>
        {filled}
        {typingNow && n <= title.length && caret}
        <span style={hidden}>{title.slice(filled.length)}</span>
      </span>{' '}
      <span className="text-transparent" style={{ WebkitTextStroke: '2px color-mix(in srgb, var(--c-bone) 90%, transparent)' }}>
        {outShown}
        {typingNow && n > title.length && caret}
        <span style={hidden}>{outline.slice(outN)}</span>
      </span>
    </>
  );
}

export default function StatusScreen({ icon: Icon, effect = 'rings', barLeft, barRight, ping = false, prompt, title, outline, text, code, codeLabel = 'último erro', extra, children, link, footer, version, alert = true, look = V3_LOOK }) {
  const rootRef = useRef(null);
  const iconRef = useRef(null);
  const [flash, setFlash] = useState({ x: 0, y: 0, s: 80 });

  const number = code ? (String(code).match(/\d{3}/) || [])[0] : undefined;
  const bigNumber = look.codeStyle === 'big' && number;
  const chip = look.codeStyle === 'chip' && code;
  const footerCode = look.codeStyle === 'footer' && code;
  const wordmark = look.codeStyle === 'wordmark';
  const behind = look.codeStyle === 'behind';
  const noRow = look.footerRow === 'none' && !footerCode;
  const titleFont = `min(${look.titleSize}px, 14vw)`;
  const pinned = !!look.footerPinned;
  const root = look.fx ? themeStyle(look.fx.color) : undefined;
  const flashOn = effect === 'flash';

  // o círculo branco nasce no símbolo e cresce até cobrir a tela inteira: precisa saber onde o símbolo está
  const measure = useCallback(() => {
    const r = rootRef.current;
    const i = iconRef.current;
    if (!r || !i) return;
    const rb = r.getBoundingClientRect();
    const ib = i.getBoundingClientRect();
    const x = ib.left + ib.width / 2 - rb.left;
    const y = ib.top + ib.height / 2 - rb.top;
    const far = Math.hypot(Math.max(x, rb.width - x), Math.max(y, rb.height - y));
    setFlash({ x, y, s: Math.ceil(far / 12) + 2 });
  }, []);

  useLayoutEffect(() => {
    if (!flashOn) return undefined;
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [flashOn, measure]);

  useEffect(() => {
    if (flashOn && look.typeSound) loadClick();
  }, [flashOn, look.typeSound]);

  const onFlash = () => {
    measure();
    if (look.typeSound) playClick();
  };

  const footerText = footer;

  // o número (ou G.W.E.N., quando não há número) gigante e só em contorno, igual ao do rodapé da landing
  const shown = number ? (look.codeDots ? number.split('').join('.') : number) : 'G.W.E.N.';
  const ink = `color-mix(in srgb, var(--c-bone) ${look.wordmarkI ?? 22}%, transparent)`;
  const inkStyle = look.wordmarkFill === 'solid' ? { color: ink } : { color: 'transparent', WebkitTextStroke: `1px ${ink}` };

  // o número gigante atrás do conteúdo, no meio da tela, como nas páginas 404 de referência
  const behindEl = behind && (
    <div className="absolute inset-0 -z-10 flex items-center justify-center overflow-hidden select-none pointer-events-none" aria-hidden="true">
      <p
        className="font-display font-bold text-center whitespace-nowrap leading-[.8] tracking-[-.05em]"
        style={{
          fontSize: `calc(clamp(140px, min(${number ? 42 : 24}vw, 58vh), 560px) * ${(look.wordmarkS ?? 100) / 100})`,
          ...inkStyle,
        }}
      >
        {shown}
      </p>
    </div>
  );

  const wordmarkEl = wordmark && (
    <div aria-hidden={!code} className="select-none">
      <p
        aria-hidden="true"
        className="font-display font-bold text-center whitespace-nowrap leading-[.8] tracking-[-.06em]"
        style={{
          fontSize: `calc(clamp(80px, min(22vw, 30vh), 300px) * ${(look.wordmarkS ?? 100) / 100})`,
          ...inkStyle,
        }}
      >
        {shown}
      </p>
      {code && <span className="sr-only">{`${codeLabel} ${code}`}</span>}
    </div>
  );

  const main = (
    <div className={`relative isolate min-h-full flex flex-col items-center ${look.align === 'top' ? 'justify-start pt-6' : 'justify-center'} px-6 ${pinned ? 'py-6' : 'py-10'}`}>
      {behindEl}
      <div className="relative w-full flex flex-col items-center text-center" style={{ zoom: look.zoom ? look.zoom / 100 : undefined }}>
      <div ref={iconRef}>
        <PulseMark icon={Icon} effect={effect} />
      </div>

      {look.promptPos === 'under' && (
        <p className="mono text-[13px] tracking-[.06em] text-muted mt-6" aria-hidden="true">
          $ gwen <b className="text-bone font-medium">{prompt}</b>
          <span className="blink">_</span>
        </p>
      )}

      {bigNumber && (
        <p className="font-display font-bold leading-[.9] tracking-[-.04em] text-bone mt-6" style={{ fontSize: `calc(${titleFont} * ${(look.wordmarkS ?? 100) / 100})` }}>
          {look.codeDots ? number.split('').join('.') : number}
        </p>
      )}

      <h1
        className={`ss-in font-display font-bold leading-[.92] tracking-[-.04em] ${look.upper ? 'uppercase' : ''} ${bigNumber ? 'mt-1' : 'mt-5'}`}
        style={{ fontSize: titleFont, maxWidth: look.titleWidth }}
      >
        <TypedTitle title={title} outline={outline} typing={look.typing} speed={look.typeSpeed} sound={look.typeSound} />
      </h1>

      <p
        className={`${look.strong ? 'text-bone' : 'text-bone/80'} leading-relaxed mt-6 ${look.balance ? '[text-wrap:balance]' : ''}`}
        style={{ fontSize: look.textSize, maxWidth: look.textWidth }}
      >
        {text}
      </p>

      {chip && (
        <p className="mono text-[12px] text-muted mt-5 flex items-center justify-center gap-2">
          {codeLabel}
          <span className="px-2 py-0.5 border border-[var(--c-rule-light)] text-bone font-medium tracking-wide">{code}</span>
        </p>
      )}

      {extra}

      <div className="w-full max-w-[360px] flex flex-col gap-2 mt-7">{children}</div>
      {link && <div className="mt-5">{link}</div>}
      {!pinned && wordmarkEl && <div className="mt-10 w-full">{wordmarkEl}</div>}
      {!pinned && footerText && <p className="text-[12px] text-muted mt-6">{footerText}</p>}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className="relative h-full flex flex-col overflow-hidden" role={alert ? 'alert' : undefined} style={root}>
      <style>{`
        @keyframes ss-ping{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--c-bone) 50%,transparent)}70%{box-shadow:0 0 0 8px transparent}100%{box-shadow:0 0 0 0 transparent}}
        @keyframes ss-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        @keyframes ss-blob{0%{transform:translate(0,0) scale(1)}50%{transform:translate(60px,40px) scale(1.12)}100%{transform:translate(-40px,70px) scale(.95)}}
        @keyframes ss-flash{0%{transform:scale(0);opacity:1;animation-timing-function:cubic-bezier(.7,0,.2,1)}18%{transform:scale(var(--rs));opacity:1}28%{transform:scale(var(--rs));opacity:1;animation-timing-function:ease}46%{transform:scale(var(--rs));opacity:0}100%{transform:scale(var(--rs));opacity:0}}
        @keyframes ss-flash-icon{0%,16%{opacity:0}20%,28%{opacity:1}40%,100%{opacity:0}}
        .ss-ping{animation:ss-ping 2.4s infinite}
        .ss-in{animation:ss-in .6s ease both}
        .ss-blob{position:absolute;border-radius:50%;filter:blur(90px);background:var(--c-bone);animation:ss-blob 22s ease-in-out infinite alternate}
        .ss-flash{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:var(--c-bone);transform:scale(0);animation:ss-flash 6s infinite}
        .ss-flash-icon{position:absolute;transform:translate(-50%,-50%);line-height:0;opacity:0;animation:ss-flash-icon 6s infinite}
        @media (prefers-reduced-motion:reduce){.ss-ping,.ss-in,.ss-blob,.ss-flash,.ss-flash-icon{animation:none}}
      `}</style>

      <Backdrop look={look} />

      <div className="relative z-10 flex items-center justify-between gap-4 px-5 h-12 border-b border-rule mono text-[13px] shrink-0">
        <span className="text-bone">
          <span aria-hidden="true" className="tracking-[3px] mr-3 text-muted">...</span>
          {look.promptPos === 'bar' ? (
            <>
              $ gwen <b className="font-medium">{prompt}</b>
              <span className="blink">_</span>
            </>
          ) : (
            barLeft
          )}
        </span>
        {barRight && (
          <span className={`flex items-center ${look.strong ? 'text-bone/80' : 'text-muted'}`} aria-hidden="true">
            {ping && <span className="ss-ping inline-block w-1.5 h-1.5 rounded-full bg-bone mr-2.5" />}
            {barRight}
          </span>
        )}
      </div>

      {pinned ? (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">{main}</div>
          <div className={`shrink-0 px-5 flex flex-col gap-4 ${noRow ? 'pb-0' : 'pb-3'}`} style={noRow ? { transform: 'translateY(8%)' } : undefined}>
            {wordmarkEl}
            {!noRow && <div className={`flex items-end justify-between gap-4 mono ${look.strong ? 'text-[13px]' : 'text-[12px]'}`}>
              {look.footerRow === 'landing' ? (
                <>
                  <span className={look.strong ? 'text-bone/70' : 'text-muted'}>© 2026 Samara Silvia Sabino · todos os direitos reservados</span>
                  <span className={look.strong ? 'text-bone/70' : 'text-muted'}>{version ? `${/^\d/.test(version) ? 'v' : ''}${version}` : ''}</span>
                </>
              ) : (
                <span className={look.strong ? 'text-bone/70' : 'text-muted'}>{footerText}</span>
              )}
              {footerCode && (
                <span className="flex items-baseline gap-2">
                  <span className={look.strong ? 'text-bone/70' : 'text-muted'}>{codeLabel}</span>
                  <span className="text-bone font-medium tracking-wide">{code}</span>
                </span>
              )}
            </div>}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">{main}</div>
      )}

      {flashOn && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-30" aria-hidden="true" style={{ '--rs': flash.s }}>
          <span className="ss-flash" style={{ left: flash.x, top: flash.y }} onAnimationStart={onFlash} onAnimationIteration={onFlash} />
          <span className="ss-flash-icon" style={{ left: flash.x, top: flash.y }}>
            <Icon size={28} color="var(--c-void)" />
          </span>
        </div>
      )}
    </div>
  );
}
