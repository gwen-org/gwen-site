/**
 * Símbolo central das telas de estado (nuvem fora do ar, sem internet, 404...), com o efeito de pulso.
 * `effect`:
 *   'rings'  anéis que saem do ícone e somem (o pulso original)
 *   'breath' luz branca que sai do ícone como uma respiração
 *   'ripple' anéis com o movimento da abertura da landing: nascem pequenos e abrem rápido até passar da tela
 *   'none'   só o ícone, parado
 * Quem usa precisa de um pai com `relative isolate` (a luz e os anéis ficam atrás do texto) e `overflow-x-hidden`.
 */
export default function PulseMark({ icon: Icon, effect = 'rings' }) {
  return (
    <div className="relative w-16 h-16 flex items-center justify-center" aria-hidden="true">
      <style>{`
        @keyframes pm-ring{0%{transform:scale(1);opacity:.7}100%{transform:scale(3.2);opacity:0}}
        @keyframes pm-breath{0%{transform:scale(.4);opacity:0}45%{transform:scale(3.6);opacity:.13}100%{transform:scale(6.5);opacity:0}}
        @keyframes pm-icon{0%,100%{transform:scale(1)}45%{transform:scale(1.14)}}
        @keyframes pm-ripple{0%{transform:scale(.35);opacity:0;animation-timing-function:cubic-bezier(.7,0,.2,1)}5%{opacity:.95;animation-timing-function:cubic-bezier(.7,0,.2,1)}32%{transform:scale(26);opacity:.45;animation-timing-function:ease-out}100%{transform:scale(26);opacity:0}}
        .pm-ring{animation:pm-ring 2.6s ease-out infinite}
        .pm-glow{position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:var(--c-bone);filter:blur(26px);opacity:0;z-index:-1;pointer-events:none;animation:pm-breath 6s ease-in-out infinite}
        .pm-icon{animation:pm-icon 6s ease-in-out infinite}
        .pm-ripple{position:absolute;inset:0;width:100%;height:100%;opacity:0;z-index:-1;pointer-events:none;animation:pm-ripple 3.6s infinite}
        @media (prefers-reduced-motion:reduce){.pm-ring,.pm-glow,.pm-icon,.pm-ripple{animation:none}}
      `}</style>
      {effect === 'rings' && (
        <>
          <span className="pm-ring absolute inset-0 rounded-full border border-bone" />
          <span className="pm-ring absolute inset-0 rounded-full border border-bone" style={{ animationDelay: '.9s' }} />
        </>
      )}
      {effect === 'breath' && (
        <>
          <span className="pm-glow" />
          <span className="pm-glow" style={{ animationDelay: '3s' }} />
        </>
      )}
      {effect === 'ripple' && (
        <>
          {[0, 0.45].map((delay) => (
            <svg key={delay} className="pm-ripple" viewBox="0 0 64 64" style={{ animationDelay: `${delay}s` }}>
              <circle cx="32" cy="32" r="31.5" fill="none" stroke="var(--c-bone)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            </svg>
          ))}
        </>
      )}
      <span className={`relative ${effect === 'breath' ? 'pm-icon' : ''}`}>
        <Icon size={28} className="text-bone" />
      </span>
    </div>
  );
}
