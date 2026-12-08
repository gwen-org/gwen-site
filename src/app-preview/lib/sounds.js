/**
 * Sons das telas de estado (digitação do título e clique do círculo branco), os mesmos da landing.
 * Os arquivos ficam em public/sounds (click.mp3 e typing.mp3). Se não existirem, ou se o sistema ainda
 * não liberou áudio (precisa de um clique ou tecla antes), tudo fica em silêncio e nada quebra.
 */
let ctx;
const buffers = {};

const audio = () => {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
};

function load(name) {
  if (buffers[name]) return Promise.resolve(buffers[name]);
  try {
    return fetch(`/sounds/${name}.mp3`)
      .then((r) => {
        if (!r.ok) throw new Error('sem arquivo');
        return r.arrayBuffer();
      })
      .then((b) => audio().decodeAudioData(b))
      .then((buf) => {
        buffers[name] = buf;
        return buf;
      })
      .catch(() => null);
  } catch {
    return Promise.resolve(null);
  }
}

export const loadTyping = () => load('typing');
export const loadClick = () => load('click');

/** Instante (em segundos) de cada tecla dentro de typing.mp3: cada letra aparece no instante da sua tecla */
export const KEYS = [0.426, 0.52, 0.66, 0.749, 0.799, 0.881, 1.123, 1.216, 1.305, 1.369, 1.548, 1.695, 1.811, 1.962, 2.118, 2.205, 2.336, 2.396, 2.464, 2.543, 2.599, 2.716, 2.803, 2.903, 3.058, 3.148, 3.221, 3.371, 3.431, 3.524, 3.596, 3.664, 3.877, 3.958, 4.06, 4.154, 4.253, 4.323, 4.432, 4.507, 4.6, 4.739, 4.8, 4.893, 5.024, 5.162, 5.251, 5.343, 5.44, 5.503, 5.575, 5.685, 5.776, 5.878, 5.958];

export function playClick() {
  try {
    const buf = buffers.click;
    if (!buf) return;
    const a = audio();
    const src = a.createBufferSource();
    const g = a.createGain();
    src.buffer = buf;
    g.gain.value = 0.9;
    src.connect(g).connect(a.destination);
    src.start();
  } catch {
    /* sem áudio */
  }
}

/** Toca a digitação (`rate` muda o ritmo e as teclas acompanham) e devolve uma função que encerra com um fade curto */
export function playTyping(rate = 1) {
  try {
    const buf = buffers.typing;
    if (!buf) return () => {};
    const a = audio();
    const src = a.createBufferSource();
    const g = a.createGain();
    src.buffer = buf;
    src.playbackRate.value = rate;
    g.gain.value = 0.85;
    src.connect(g).connect(a.destination);
    src.start();
    return () => {
      try {
        const t = a.currentTime;
        g.gain.setTargetAtTime(0, t, 0.05);
        src.stop(t + 0.3);
      } catch {
        /* já parou */
      }
    };
  } catch {
    return () => {};
  }
}
