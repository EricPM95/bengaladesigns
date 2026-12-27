import '../../../../../shared/textos/idiomas/es/perfil.vitrina_del_perfil.js'
import { t } from '../../../../../shared/textos/index.js'
import type { CSSProperties, ReactNode } from 'react'
import { PiezaDeVitrina } from './PiezaDeVitrina'
import { SiluetaDeVitrina } from './SiluetaDeVitrina'
import type { PiezaReciente } from './api'

/**
 * (V83, Design «Perfil Vuelta Mundo» PV1 y PV3) «MI VITRINA» DEL PERFIL, mucho más grande: las 3 medallas llenan su luz, cada una sobre su peana, sin franja vacía debajo.
 *  · Las medallas son las REALES de los logros elegidos (los que se llevan a la vitrina desde la ficha de cada logro; si no ha elegido ninguno, los últimos que ganó), con el mismo dibujo que en «Todos mis logros» y el nivel que toca.
 *    Sin nombre debajo y sin «+»: la vitrina se llena desde la ficha de cada logro.
 *  · (V96c) Las piezas, para mirar: al tocar una se abre su ficha en grande (`onAbrirPieza`, con su clave).
 *  · (V99, cambia la V96c) El título y su flecha «›» (como la de «Mis logros») abren «Todos mis logros» con la pastilla «Mi vitrina» (`onAbrir`). Las piezas, un 15 % más grandes, con aire entre ellas.
 *  · Vacía (PV3): las 3 luces sin medalla y, debajo de las luces, «Elige los logros que quieres presumir». Sin otro botón.
 *  · (V102b) Sin ningún logro ganado todavía: una silueta apagada en cada hueco y «Tus primeros logros brillarán aquí».
 */
export const TAM_MEDALLA_DE_VITRINA = 118
/** En una pantalla estrecha, lo que quepa en su tercio dejando aire (el dibujo llena el 90 % de su caja). */
const tamDeMedalla = (): number => (typeof window === 'undefined' ? TAM_MEDALLA_DE_VITRINA : Math.min(TAM_MEDALLA_DE_VITRINA, Math.floor((window.innerWidth - 66) / 3 / 0.9)))

/** Las insignias de colección y «Viajero fundador» llenan su caja de lado a lado: un poco menores, para que no toquen a la vecina (8 px de aire a 390 px). */
const tamDePieza = (p: PiezaReciente, tam: number): number => (p.logro === 'coleccion' || p.logro === 'coleccion_dorados' || p.logro === 'viajero:fundador' ? Math.round(tam * 0.92) : tam)

export function VitrinaDelPerfil({ recientes, nueva = false, onAbrirPieza, onAbrir }: { recientes: PiezaReciente[]; /** (V102b §2) Aún no ha ganado ningún logro: siluetas en los huecos. */ nueva?: boolean; onAbrirPieza: (clave: string) => void; onAbrir: () => void }): ReactNode {
  const tam = tamDeMedalla()
  const CAJA: CSSProperties = { position: 'relative', flex: 'none', marginTop: 8, width: tam, height: tam, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.55))' }
  const huecos = Array.from({ length: 3 }, (_, i) => recientes[i] ?? null)
  const vacia = recientes.length === 0
  const sinNada = vacia && nueva
  return (
    <section data-vitrina-del-perfil data-vitrina-vacia={vacia ? '1' : undefined} aria-label={t('perfil.vitrina_del_perfil.mi_vitrina')} style={{ position: 'relative', flex: 'none', borderRadius: 34, overflow: 'hidden', background: 'radial-gradient(120% 90% at 50% 0%,#2B3158 0%,#171B30 55%,#0E1120 100%)', boxShadow: '0 24px 36px -26px rgba(14,17,32,.9),inset 0 0 0 1px rgba(243,213,154,.25)', color: '#FFFDF8', padding: '16px 5px 12px' }}>
      <button type="button" data-abrir-vitrina aria-label={t('perfil.vitrina_del_perfil.abrir_mi_vitrina')} onClick={onAbrir} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '0 11px', border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ font: "400 30px/1 'Instrument Serif',serif" }}>{t('perfil.vitrina_del_perfil.mi_vitrina')}</span>
        <span aria-hidden="true" style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', background: 'rgba(243,213,154,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F3D59A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </button>
      <div data-luces-de-vitrina style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', columnGap: 8, marginTop: 8 }}>
        {huecos.map((p, i) => (
          <div key={p ? p.clave : `hueco${i}`} data-hueco-de-vitrina={p ? 'pieza' : 'vacio'} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', height: vacia ? 164 : tam + 48 }}>
            {/* La luz de arriba: el foco que cae sobre la medalla. */}
            <span aria-hidden="true" style={{ position: 'absolute', top: -4, width: 100, height: 130, background: 'linear-gradient(180deg,rgba(243,213,154,.34),rgba(243,213,154,0))', clipPath: 'polygon(34% 0,66% 0,100% 100%,0 100%)' }} />
            {/* (V96c, V69) Un hueco sin pieza no es un botón (no haría nada); una pieza abre su ficha en grande. */}
            {p ? (
              <button type="button" data-pieza-de-vitrina-caja data-clave-de-pieza={p.clave} aria-label={t('perfil.vitrina_del_perfil.ver_su_ficha')} onClick={() => onAbrirPieza(p.clave)} style={{ ...CAJA, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit' }}>
                <PiezaDeVitrina pieza={p} tam={tamDePieza(p, tam)} />
              </button>
            ) : (
              <span data-pieza-de-vitrina-caja style={sinNada ? { ...CAJA, filter: undefined } : CAJA}>{sinNada && <SiluetaDeVitrina i={i} tam={tam} />}</span>
            )}
            {/* La peana: donde se apoya cada medalla. */}
            <span aria-hidden="true" style={{ position: 'relative', marginTop: -2, width: 92, height: 14, borderRadius: '50%', background: 'radial-gradient(ellipse,rgba(243,213,154,.55),rgba(243,213,154,.08) 60%,transparent 72%)', borderBottom: '1px solid rgba(243,213,154,.5)' }} />
          </div>
        ))}
        {vacia && (
          <p data-elige-tus-logros style={{ position: 'absolute', left: 0, right: 0, bottom: 4, margin: 0, textAlign: 'center', font: `italic 400 ${sinNada ? 19 : 17}px/1.2 'Instrument Serif',serif`, color: sinNada ? 'rgba(255,253,248,.88)' : '#FFFDF8' }}>
            {sinNada ? t('perfil.vitrina_del_perfil.tus_primeros_logros_brillaran_aqui') : t('perfil.vitrina_del_perfil.elige_los_logros_que_quieres')}
          </p>
        )}
      </div>
    </section>
  )
}
