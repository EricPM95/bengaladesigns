import { textoDeDistancia, puedeBoton, reglasDe } from '../../../../../shared/logros/dorados.js'

/**
 * (V95a; Design «Dorados de Roma», DR1-DR3) LA TARJETA DE UN DORADO QUE ANDA CERCA. Va sola, en su sitio de HOY (debajo de los avisos, fuera de su cola: nunca lleva «+1»). Dorada y cálida: no se parece a la azul
 * noche del emblema oculto. Toda ella se toca y abre el mapa con la zona («Buscarlo ›» es la señal); la cruz la esconde por hoy; de cerca sale [¡Lo tengo delante!] (en coche, [¡Lo hemos visto al pasar!]).
 * Es solo la pintura: la usan HOY y el estudio de sonidos.
 */
const FONDO = 'radial-gradient(120% 160% at 10% 0%,#FFF1BE 0%,#F2CB6C 45%,#C98F2E 100%)'
const OSCURO = 'linear-gradient(135deg,#4A3510,#2A1A06)'
const CLARITO = '#F8E4A0'
const ESTILOS = '@keyframes doradoBrillo{0%,55%{transform:translateX(-120px) skewX(-20deg)}100%{transform:translateX(520px) skewX(-20deg)}}@keyframes doradoChispa{0%,100%{opacity:0;transform:scale(.4) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(40deg)}}@media (prefers-reduced-motion: reduce){[data-dorado-tarjeta] [data-brilla]{animation:none!important;opacity:0}}'
const CHISPAS = [{ left: '46%', top: '18%', t: 10, d: 0 }, { left: '78%', top: '60%', t: 9, d: 0.8 }, { left: '24%', top: '70%', t: 8, d: 1.5 }]

export const unDoradoDe = (nombreDelConjunto: string) => nombreDelConjunto.replace(/^Dorados\b/, 'Un Dorado')

export function TarjetaDorado({ conjunto, metros, enCoche, enviando = false, onAbrir, onCerrar, onDelante }: { /** «Dorados de Roma» */ conjunto: string; metros: number; enCoche: boolean; enviando?: boolean; onAbrir: () => void; onCerrar: () => void; onDelante: () => void }) {
  const alLado = puedeBoton(metros, enCoche)
  const texto = textoDeDistancia(metros, enCoche)
  const partes = /^A unos ([\d,]+) (m|km)$/.exec(texto)
  // Cuanto más cerca, más nítida la estrella y más fuerte el brillo.
  const { aviso_m, boton_m } = reglasDe(enCoche)
  const cerca = alLado ? 1 : Math.min(1, Math.max(0, (aviso_m - metros) / (aviso_m - boton_m)))
  const titulo = unDoradoDe(conjunto)
  return (
    <div data-dorado-tarjeta={alLado ? 'al-lado' : 'cerca'} data-dorado-texto={texto} className="relative flex-none overflow-hidden" style={{ borderRadius: 22, background: FONDO, border: '1px solid rgba(255,244,200,.8)', boxShadow: `0 14px 24px -14px rgba(160,100,10,.8),0 0 ${Math.round(10 + 18 * cerca)}px rgba(255,205,90,${(0.26 + 0.49 * cerca).toFixed(2)}),inset 0 1px 0 rgba(255,255,255,.8)`, color: '#3A2508' }}>
      <style>{ESTILOS}</style>
      <span data-brilla aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0" style={{ width: 70, background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0))', animation: 'doradoBrillo 4.4s ease-in-out infinite' }} />
      {CHISPAS.map((c) => (
        <svg key={c.left} data-brilla aria-hidden="true" width={c.t} height={c.t} viewBox="0 0 24 24" fill="#FFF6CF" className="pointer-events-none absolute" style={{ left: c.left, top: c.top, opacity: 0, animation: `doradoChispa 2.6s ${c.d}s ease-in-out infinite` }}>
          <path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6z" />
        </svg>
      ))}
      {/* Toda la tarjeta se toca: abre el mapa con la zona. */}
      <button type="button" data-dorado-abrir aria-label={`${titulo}. ${texto}. Buscarlo en el mapa`} onClick={onAbrir} className="absolute inset-0 border-0 bg-transparent p-0" />
      <div className="pointer-events-none relative flex items-center" style={{ gap: 11, padding: `11px 44px ${alLado ? 8 : 26}px 12px` }}>
        <span className="flex flex-none items-center justify-center overflow-hidden rounded-full" style={{ width: 46, height: 46, background: 'radial-gradient(circle at 40% 30%,#6A4A18,#2A1A06)', boxShadow: `0 0 0 2px #F8E4A0,0 0 ${Math.round(14 + 10 * cerca)}px rgba(255,230,140,.9)` }}>
          <svg width="30" height="30" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#F8DE88" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `blur(${(2.8 * (1 - cerca)).toFixed(1)}px)`, opacity: Number((0.58 + 0.42 * cerca).toFixed(2)) }}>
            <path d="M50 12L58 42L88 50L58 58L50 88L42 58L12 50L42 42Z" fill="#F8DE88" fillOpacity=".9" />
          </svg>
        </span>
        {alLado ? (
          <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 3 }}>
            <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#6A4710', textTransform: 'uppercase' }}>{titulo}</span>
            <b style={{ font: "italic 400 17px/1.1 'Instrument Serif',serif", color: '#2A1A06' }}>{texto}</b>
          </span>
        ) : (
          <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 3 }}>
            <b style={{ font: "italic 400 17px/1.15 'Instrument Serif',serif", textWrap: 'balance' as never }}>{titulo} anda cerca</b>
            <span className="flex items-baseline" style={{ gap: 5, color: '#2A1A06' }}>
              <span style={{ font: "600 11px 'Geist'", opacity: 0.8 }}>A unos</span>
              <b data-dorado-metros style={{ font: "400 26px/1 'Instrument Serif',serif" }}>{partes?.[1]}</b>
              <span style={{ font: "700 13px 'Geist'" }}>{partes?.[2]}</span>
            </span>
          </span>
        )}
      </div>
      {alLado ? (
        <div className="relative" style={{ padding: '0 12px 12px' }}>
          <button type="button" data-dorado-delante disabled={enviando} onClick={onDelante} className="flex w-full items-center justify-center border-0" style={{ height: 42, borderRadius: 14, gap: 8, font: "700 14px 'Geist'", color: CLARITO, background: OSCURO, boxShadow: '0 8px 14px -8px rgba(60,35,0,.8),inset 0 0 0 1px rgba(248,228,160,.35)', opacity: enviando ? 0.7 : 1 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            {enCoche ? '¡Lo hemos visto al pasar!' : '¡Lo tengo delante!'}
          </button>
        </div>
      ) : (
        <span aria-hidden="true" className="pointer-events-none absolute flex items-center" style={{ right: 10, bottom: 8, height: 28, padding: '0 4px 0 12px', borderRadius: 999, gap: 7, font: "700 12px 'Geist'", color: CLARITO, background: OSCURO, boxShadow: '0 6px 10px -6px rgba(60,35,0,.8),inset 0 0 0 1px rgba(248,228,160,.35)' }}>
          Buscarlo
          <span className="flex items-center justify-center rounded-full" style={{ width: 20, height: 20, background: 'linear-gradient(135deg,#F9EFCB,#D8BD7C)' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
          </span>
        </span>
      )}
      <button type="button" data-dorado-cerrar aria-label="Esconder el Dorado por hoy" onClick={onCerrar} className="zona-toque absolute flex items-center justify-center rounded-full border-0 p-0" style={{ right: 8, top: 8, width: 26, height: 26, background: 'rgba(255,253,248,.55)', zIndex: 2 }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#3A2508" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )
}
