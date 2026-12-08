import { useEffect, useMemo, useState } from 'react'
import Nav from '../components/Nav'
import Footer from '../components/Footer'
import ToTop from '../components/ToTop'
import Duvidas from '../sections/Duvidas'
import Final from '../sections/Final'
import { KEYS, loadTyping, playTyping } from '../app-preview/lib/sounds'
import '../styles/status.css'

/**
 * Páginas de status do site: 404 e "nuvem fora do ar".
 * Em /status/nuvem?codigo=526 o app abre esta página quando a nuvem não responde.
 * O painel de testes (A/B) aparece no dev ou com ?ab no endereço.
 */
const PARAMS = new URLSearchParams(location.search)
// o painel de testes só aparece com ?ab no endereço (as escolhas finais já são o padrão)
const SHOW_AB = PARAMS.has('ab')

const SCREENS = {
  nf: { code: '404', title: 'Página', outline: 'não encontrada.', text: 'Esse endereço não existe ou mudou de lugar. Nada foi apagado, é só voltar ao início ou seguir pelas perguntas abaixo.' },
  nuvem: {
    code: '526',
    title: 'Nuvem fora',
    outline: 'do ar.',
    text: 'A nuvem não respondeu agora. O que você fez continua guardado no seu computador e sobe sozinho quando ela voltar.',
  },
}

export const DEFAULT_LOOK = {
  num: 'big', // behind = gigante atrás, big = grande em cima, none = sem número
  dots: false,
  fill: 'solid', // solid = preenchido claro, outline = só contorno
  numI: 9,
  numS: 100,
  numY: 0,
  contentY: 0,
  zoom: 90,
  upper: false,
  titleSize: 76,
  textSize: 17,
  textWidth: 520,
  showText: true,
  btn: 'site', // site = pílula do site, round, square
  grid: 25,
  luz: 0,
  typing: true,
  typeSound: true,
  typeSpeed: 1,
  mid: 'dark', // dark = tudo escuro, light = só o meio claro (topo e rodapé seguem escuros)
  round: false, // cantos de cima do rodapé arredondados
  pattern: 'none', // none, rings (anéis do pulso), topo (curvas de nível), wave (onda de energia)
  patI: 22,
  patPos: 'all', // onde o desenho aparece
  patS: 100,
  arrow: true, // seta para rolar, como a do topo da home
  padTop: 130,
  padBot: 90,
  midH: 100, // altura do meio, em % da altura da janela
}

const fade = (shape) => ({ WebkitMaskImage: shape, maskImage: shape })
const lin = (dir) => `linear-gradient(${dir}, #000 35%, transparent 100%)`
const rad = (at) => `radial-gradient(ellipse 70% 70% at ${at}, #000 25%, transparent 78%)`
/** Caixa e esmaecimento do desenho em cada posição */
const PAT_BOX = {
  all: {},
  center: { ...fade(rad('50% 50%')) },
  left: { right: '40%', ...fade(lin('to right')) },
  right: { left: '40%', ...fade(lin('to left')) },
  top: { bottom: '45%', ...fade(lin('to bottom')) },
  bottom: { top: '45%', ...fade(lin('to top')) },
  tl: { left: '-30%', top: '-40%', right: '45%', bottom: '25%', ...fade(rad('50% 50%')) },
  br: { right: '-30%', bottom: '-40%', left: '45%', top: '25%', ...fade(rad('50% 50%')) },
}

// sempre os quatro lados e a máscara, para trocar de posição sem sobrar valor da anterior
const PAT_BASE = { top: 0, left: 0, right: 0, bottom: 0, WebkitMaskImage: 'none', maskImage: 'none' }
const patBox = (pos) => ({ ...PAT_BASE, ...PAT_BOX[pos] })

const RADIUS = { site: undefined, round: '14px', square: '3px' }

/** Desenhos de fundo em traço fino, no estilo das curvas das referências, mas com a cara da G.W.E.N. */
function Pattern({ kind }) {
  const paths = useMemo(() => {
    if (kind === 'rings') {
      return Array.from({ length: 18 }, (_, i) => ({ c: [600, 340, 50 + i * 56] }))
    }
    if (kind === 'topo') {
      return Array.from({ length: 15 }, (_, k) => {
        const sc = 26 + k * 34
        const pts = []
        for (let a = 0; a <= 96; a++) {
          const t = (a / 96) * Math.PI * 2
          const r = sc * (1 + 0.1 * Math.sin(3 * t + 0.6) + 0.06 * Math.sin(5 * t + 1.3) + 0.04 * Math.sin(2 * t))
          pts.push(`${(600 + r * 1.75 * Math.cos(t)).toFixed(1)},${(340 + r * 0.95 * Math.sin(t)).toFixed(1)}`)
        }
        return { d: `M${pts.join('L')}Z` }
      })
    }
    if (kind === 'wave') {
      return Array.from({ length: 20 }, (_, i) => {
        const pts = []
        for (let x = 0; x <= 1200; x += 20) {
          const y = 30 + i * 34 + 22 * Math.sin(x / 150 + i * 0.4) * (1 - Math.abs(x - 600) / 900)
          pts.push(`${x},${y.toFixed(1)}`)
        }
        return { d: `M${pts.join('L')}` }
      })
    }
    return []
  }, [kind])
  if (!paths.length) return null
  return (
    <svg viewBox="0 0 1200 680" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.1" style={{ position: 'absolute', inset: 0 }}>
      {paths.map((p, i) => (p.c ? <circle key={i} cx={p.c[0]} cy={p.c[1]} r={p.c[2]} vectorEffect="non-scaling-stroke" /> : <path key={i} d={p.d} vectorEffect="non-scaling-stroke" />))}
    </svg>
  )
}

function Typed({ title, outline, on, speed, sound }) {
  const full = title + ' ' + outline
  const total = full.length
  const [n, setN] = useState(total)
  useEffect(() => {
    if (!on || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(total); return undefined }
    setN(0)
    let cancelled = false
    const timers = []
    let stop = () => {}
    ;(async () => {
      // cada letra aparece no instante da sua tecla, igual à digitação da abertura do site
      if (sound) await loadTyping()
      if (cancelled) return
      if (sound) stop = playTyping(speed)
      const base = sound ? 0 : KEYS[0]
      const at = (i) => ((KEYS[Math.min(i, KEYS.length - 1)] - base) * 1000) / speed
      for (let i = 0; i < total; i += 1) timers.push(setTimeout(() => setN(i + 1), at(i)))
      timers.push(setTimeout(() => stop(), at(total - 1) + 250))
    })()
    return () => { cancelled = true; timers.forEach(clearTimeout); stop() }
  }, [on, speed, sound, total])
  const a = full.slice(0, Math.min(n, title.length + 1))
  const b = full.slice(title.length + 1, n)
  return (
    <>
      {a}
      {n > title.length && <span className="out">{b}</span>}
      {on && n < total && <span className="sx-cursor" aria-hidden="true"></span>}
    </>
  )
}

const Seg = ({ nome, value, onChange, options }) => (
  <label>
    {nome}
    <span className="sxp-seg">
      {options.map(([v, t]) => <button type="button" key={String(v)} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{t}</button>)}
    </span>
  </label>
)
const Slider = ({ nome, value, onChange, min, max, step = 1, unit = '' }) => (
  <label>
    <span className="sxp-row"><span>{nome}</span><span>{value}{unit}</span></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
  </label>
)

export default function Status({ release, kind = 'nf' }) {
  const base = SCREENS[kind] || SCREENS.nf
  const code = kind === 'nf' ? '404' : (PARAMS.get('codigo') || base.code).replace(/\D/g, '').slice(0, 3)
  // todas as páginas de estado levam a explicação
  const initial = DEFAULT_LOOK
  const [look, setLook] = useState(initial)
  const [open, setOpen] = useState(true)
  const [replay, setReplay] = useState(0)
  const set = (k) => (v) => setLook((l) => ({ ...l, [k]: v }))
  const l = look

  useEffect(() => {
    const nav = document.getElementById('nav')
    const on = () => nav?.classList.toggle('solid', look.mid === 'light' || scrollY > 40)
    on(); addEventListener('scroll', on, { passive: true })
    document.title = `${kind === 'nf' ? 'Página não encontrada' : 'Nuvem fora do ar'} · G.W.E.N.`
    return () => removeEventListener('scroll', on)
  }, [kind, look.mid])

  // as seções de baixo (dúvidas e "comece pelo próximo projeto") entram com o mesmo efeito de aparecer da landing
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.14 })
    document.querySelectorAll('.rv').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const shown = useMemo(() => (l.dots ? code.split('').join('.') : code), [l.dots, code])
  const ink = `color-mix(in srgb, var(--bone) ${l.numI}%, transparent)`
  const inkStyle = l.fill === 'solid' ? { color: ink } : { color: 'transparent', WebkitTextStroke: `1px ${ink}` }
  const radius = RADIUS[l.btn]
  const btnStyle = radius ? { borderRadius: radius } : undefined
  const text = l.showText ? base.text : ''
  const title = l.upper ? base.title.toUpperCase() : base.title
  const outline = l.upper ? base.outline.toUpperCase() : base.outline
  const titleSize = `min(${l.titleSize}px, 13vw)`

  return (
    <>
      <Nav release={release} />
      <main className={l.round ? 'sx-round' : ''}>
        <section className={`sx${l.mid === 'light' ? ' light' : ''}`} key={replay} style={{ minHeight: `${l.midH}vh`, paddingTop: l.padTop, paddingBottom: l.padBot + (l.round ? 50 : 0) }}>
          <div className="sx-bg" aria-hidden="true">
            {l.pattern !== 'none' && (
              <div key={l.patPos} style={{ position: 'absolute', color: 'var(--bone)', opacity: l.patI / 100 * 0.5, ...patBox(l.patPos) }}>
                <div style={{ position: 'absolute', inset: 0, transform: `scale(${l.patS / 100})` }}><Pattern kind={l.pattern} /></div>
              </div>
            )}
            {l.luz > 0 && <div className="sx-luz" style={{ background: `radial-gradient(ellipse 60% 50% at 50% 40%, rgba(237,235,231,${l.luz / 100 * 0.16}), transparent 70%)` }} />}
            {l.grid > 0 && <div className="sx-grid" style={{ opacity: l.grid / 100 * 0.12 }} />}
            {l.num === 'behind' && (
              <div className="sx-num" style={{ transform: `translateY(${l.numY}px)` }}>
                <span style={{ fontSize: `calc(clamp(160px, min(42vw, 58vh), 560px) * ${l.numS / 100})`, ...inkStyle }}>{shown}</span>
              </div>
            )}
          </div>

          <div className="sx-in" style={{ zoom: l.zoom / 100, transform: `translateY(${l.contentY}px)` }}>
            {l.num === 'big' && (
              <p className="sx-big" style={{ fontSize: `calc(clamp(110px, 17vw, 240px) * ${l.numS / 100})`, transform: `translateY(${l.numY}px)`, color: 'var(--bone)' }}>{shown}</p>
            )}
            <h1 className="sx-title" style={{ fontSize: titleSize }}>
              <Typed title={title} outline={outline} on={l.typing} speed={l.typeSpeed} sound={l.typing && l.typeSound} />
            </h1>
            {text && <p className="sx-text" style={{ fontSize: l.textSize, maxWidth: l.textWidth }}>{text}</p>}
            {kind === 'nuvem' && l.num === 'none' && <p className="sx-code">último erro <b>{code}</b></p>}
            <div className="sx-btns">
              <a href="/" className={`btn ${l.mid === 'light' ? 'btn-ink' : 'btn-solid'}`} style={btnStyle}><i className="ph-bold ph-house"></i>Voltar ao início</a>
              {kind === 'nuvem' && <a href="/contato?assunto=problema" className={`btn ${l.mid === 'light' ? 'btn-line-ink' : 'btn-ghost'}`} style={btnStyle}><i className="ph ph-chat-circle-text"></i>Relatar este erro</a>}
            </div>
            {kind === 'nf' && <a className="sx-link" href="/contato?assunto=problema"><i className="ph ph-arrow-square-out"></i>Relatar este erro</a>}
          </div>
          {l.arrow && (
            <a href="#baixo" className="hero-arrow sx-arrow" aria-label="Rolar para baixo" onClick={(e) => { e.preventDefault(); scrollTo({ top: e.currentTarget.closest('.sx').offsetHeight - 60, behavior: 'smooth' }) }}>
              <i className="ph ph-arrow-down"></i>
            </a>
          )}
        </section>
        <div className="z90"><Duvidas /></div>
      </main>
      <Final release={release} />
      <Footer release={release} />
      <ToTop />

      {SHOW_AB && (
        <aside className={`sxp${open ? '' : ' closed'}`}>
          <button type="button" className="sxp-tog" onClick={() => setOpen(!open)} aria-label={open ? 'Recolher testes' : 'Abrir testes'}><i className={`ph ${open ? 'ph-caret-right' : 'ph-flask'}`}></i></button>
          <div className="sxp-in">
            <h6>página</h6>
            <div className="sxp-seg">
              <button type="button" className={kind === 'nf' ? 'on' : ''} onClick={() => { location.href = '/404?ab' }}>404</button>
              <button type="button" className={kind === 'nuvem' ? 'on' : ''} onClick={() => { location.href = '/status/nuvem?ab' }}>nuvem fora do ar</button>
            </div>
            <div className="sxp-seg"><button type="button" onClick={() => { location.href = '/preview-nuvem?ab' }}>← Novas 1 a 4 (como no app)</button></div>
            <div className="sxp-seg"><button type="button" onClick={() => setReplay((v) => v + 1)}>Repetir animações</button><button type="button" onClick={() => setLook(initial)}>Voltar ao padrão</button></div>

            <h6>número</h6>
            <Seg nome="posição" value={l.num} onChange={set('num')} options={[['behind', 'Gigante atrás'], ['big', 'Grande em cima'], ['none', 'Sem número']]} />
            <Seg nome="pontos" value={l.dots} onChange={set('dots')} options={[[true, '4.0.4'], [false, '404']]} />
            <Seg nome="estilo do gigante" value={l.fill} onChange={set('fill')} options={[['solid', 'Preenchido claro'], ['outline', 'Só contorno']]} />
            <Slider nome="força da cor" value={l.numI} onChange={set('numI')} min={3} max={60} unit="%" />
            <Slider nome="tamanho do número" value={l.numS} onChange={set('numS')} min={40} max={160} unit="%" />
            <Slider nome="subir / descer o número" value={l.numY} onChange={set('numY')} min={-300} max={300} step={5} unit="px" />

            <h6>conteúdo</h6>
            <Slider nome="subir / descer o conteúdo" value={l.contentY} onChange={set('contentY')} min={-300} max={300} step={5} unit="px" />
            <Slider nome="zoom do conteúdo (zoom out)" value={l.zoom} onChange={set('zoom')} min={50} max={110} unit="%" />
            <Seg nome="caixa do título" value={l.upper} onChange={set('upper')} options={[[false, 'Normal'], [true, 'CAIXA ALTA']]} />
            <Seg nome="digitação do título" value={l.typing} onChange={set('typing')} options={[[false, 'Não'], [true, 'Sim']]} />
            <Seg nome="som da digitação" value={l.typeSound} onChange={set('typeSound')} options={[[false, 'Sem som'], [true, 'Com som']]} />
            <Slider nome="ritmo da digitação" value={l.typeSpeed} onChange={set('typeSpeed')} min={0.4} max={2} step={0.1} unit="x" />
            <Slider nome="tamanho do título" value={l.titleSize} onChange={set('titleSize')} min={40} max={140} />
            <Seg nome="texto de explicação" value={l.showText} onChange={set('showText')} options={[[true, 'Com'], [false, 'Sem']]} />
            <Slider nome="tamanho do texto" value={l.textSize} onChange={set('textSize')} min={12} max={24} />
            <Slider nome="largura do texto" value={l.textWidth} onChange={set('textWidth')} min={280} max={800} step={10} />

            <h6>botões</h6>
            <Seg nome="arredondamento" value={l.btn} onChange={set('btn')} options={[['site', 'Como o site'], ['round', 'Médio'], ['square', 'Quase reto']]} />

            <h6>cores e forma</h6>
            <Seg nome="fundo da página" value={l.mid} onChange={set('mid')} options={[['dark', 'Tudo escuro'], ['light', 'Só o meio claro']]} />
            <Seg nome="seta para rolar" value={l.arrow} onChange={set('arrow')} options={[[true, 'Com seta'], [false, 'Sem seta']]} />
            <Slider nome="espaço acima do conteúdo" value={l.padTop} onChange={set('padTop')} min={60} max={260} step={5} unit="px" />
            <Slider nome="espaço abaixo do conteúdo" value={l.padBot} onChange={set('padBot')} min={20} max={260} step={5} unit="px" />
            <Slider nome="altura do meio (empurra o rodapé)" value={l.midH} onChange={set('midH')} min={60} max={160} step={5} unit="%" />
            <Seg nome="cantos de cima do rodapé" value={l.round} onChange={set('round')} options={[[false, 'Retos'], [true, 'Arredondados']]} />
            <Seg nome="desenho de fundo" value={l.pattern} onChange={set('pattern')} options={[['none', 'Nenhum'], ['rings', 'Anéis do pulso'], ['topo', 'Curvas de nível'], ['wave', 'Onda de energia']]} />
            <Seg nome="onde fica o desenho" value={l.patPos} onChange={set('patPos')} options={[['all', 'Fundo todo'], ['center', 'Só no centro'], ['left', 'Lado esquerdo'], ['right', 'Lado direito'], ['top', 'Em cima'], ['bottom', 'Embaixo'], ['tl', 'Canto de cima'], ['br', 'Canto de baixo']]} />
            <Slider nome="tamanho do desenho" value={l.patS} onChange={set('patS')} min={50} max={220} unit="%" />
            <Slider nome="força do desenho" value={l.patI} onChange={set('patI')} min={5} max={100} unit="%" />

            <h6>fundo</h6>
            <Slider nome="grade (0 = desligada)" value={l.grid} onChange={set('grid')} min={0} max={100} unit="%" />
            <Slider nome="luz (0 = desligada)" value={l.luz} onChange={set('luz')} min={0} max={100} unit="%" />
          </div>
        </aside>
      )}
    </>
  )
}
