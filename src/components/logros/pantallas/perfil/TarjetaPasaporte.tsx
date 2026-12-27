import '../../../../../shared/textos/idiomas/es/comun.js'
import '../../../../../shared/textos/idiomas/es/perfil.tarjeta_pasaporte.js'
import { t } from '../../../../../shared/textos/index.js'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Globo } from '../mundo/Globo'
import { mapaDeVisitados } from '../mundo/mapaDeVisitados'
import { usePaisesYTierra } from '../mundo/paises'
import { SelloPasaporte } from '../mundo/SelloPasaporte'
import { SelloDeDestino } from '../../sello/SelloDeDestino'
import { TINTAS, aspectoDeSello, fechaDeSello, type FormaDeSello } from '../mundo/selloDatos'
import { cargarGloboDeLaCuenta, guardarGlobo, leerGloboLocal, type PosicionDelGlobo } from '../../../../lib/globoDelPasaporte'
import { useMiPerfil } from '../../../../store/useMiPerfil'

import type { PerfilLogros } from './api'

/**
 * LA TARJETA «MI PASAPORTE» DEL PERFIL (`Piezas/Perfil`, P1 de Design): el círculo con el mapa a la izquierda, «Mi pasaporte» y SOLO «6 países · 9 destinos» (los días viajando van dentro), y los sellos
 * asomando a la derecha. Todo es lo VISITADO y sale del mismo sitio que el pasaporte por dentro (`perfil.pasaporte`): el viaje planeado no cuenta. Al tocarla se abre el pasaporte.
 */
/** (V34) Colocación de los dos sellos dentro de la parte de la hoja que SE VE (la hoja asoma por la esquina: lo que cae fuera de la tarjeta se corta, así que los sellos caben enteros en lo visible). */
const COLOCACION = [
  { left: 2, top: 0, giro: -9 },
  { left: 40, top: 20, giro: 7 },
]
const TAM_SELLO = 46
/** (V34, V102b §2) Los dos sellos de EJEMPLO, iguales para todos: París y Nueva York. Salen SOLO cuando no hay ningún sello propio, un poco más claros que uno de verdad y sin ninguna palabra encima. */
const SELLOS_DE_EJEMPLO: { ciudad: string; fecha: string; forma: FormaDeSello; tinta: string }[] = [
  { ciudad: t('perfil.tarjeta_pasaporte.paris'), fecha: '2025-03-14', forma: 'round', tinta: TINTAS[3] },
  { ciudad: t('perfil.tarjeta_pasaporte.nueva_york'), fecha: '2025-09-02', forma: 'rect', tinta: TINTAS[0] },
]

/**
 * (V34) Los sellos de la esquina: SIEMPRE dos. Los DOS ÚLTIMOS estampados del viajero (cada uno con su aspecto de Design: el de Lanzarote, ovalado en tinta de lava con el volcán) y, si tiene menos de dos, los de ejemplo
 * (sin ninguno, los dos de ejemplo; con uno, el suyo y uno de ejemplo). Los quitó la V14 («ya no hay sellos de muestra») y dejó la hoja en blanco y cortada en el Perfil de un viajero nuevo. Pura: la prueba la usa.
 */
export function sellosDeLaEsquina(recientes: { ciudad: string; fecha: string; destino?: string }[] | undefined): { ciudad: string; fecha: string; destino?: string; forma: FormaDeSello; tinta: string; ejemplo: boolean }[] {
  const suyos = (recientes ?? []).slice(0, 2).map((s) => ({ ...s, ...aspectoDeSello(s.ciudad, s.fecha), ejemplo: false }))
  // (V34B) Los de ejemplo, SOLO si no tiene ningún sello; en cuanto tiene uno propio, solo los suyos.
  if (suyos.length > 0) return suyos
  return SELLOS_DE_EJEMPLO.map((s) => ({ ...s, ejemplo: true }))
}

export function TarjetaPasaporte({ pasaporte, onAbrir }: { pasaporte: PerfilLogros['pasaporte']; onAbrir?: () => void }): ReactNode {
  const { paises, tierra } = usePaisesYTierra()
  const vista = useMemo(() => mapaDeVisitados(paises, pasaporte.paises_iso ?? []), [paises, pasaporte.paises_iso])
  const sellos = sellosDeLaEsquina(pasaporte.sellos_recientes)
  // (V14) El globo se mueve con el dedo y se acuerda de dónde lo dejaste: en este móvil al instante y, con cuenta, en la cuenta (así sale igual en otro móvil). Arrastrar NO abre el pasaporte; tocar sí.
  const uid = useMiPerfil((x) => x.uid)
  const [guardada, setGuardada] = useState<PosicionDelGlobo | null>(() => leerGloboLocal())
  const arrastrado = useRef(false)
  useEffect(() => {
    if (!uid) return
    let vivo = true
    void cargarGloboDeLaCuenta(uid).then((p) => vivo && p && setGuardada((g) => (g && g.lat === p.lat && g.lng === p.lng ? g : p)))
    return () => {
      vivo = false
    }
  }, [uid])
  // (V34) En móviles estrechos (320) todo se encoge un poco para que el texto no quede bajo la hoja.
  const estrecho = typeof window !== 'undefined' && window.innerWidth < 350
  const lado = estrecho ? 76 : 104
  // (V102b) A 360 px «0 destinos» quedaba encima de la hoja de los sellos: en dos líneas.
  const enDosLineas = typeof window !== 'undefined' && window.innerWidth < 380
  const tamSello = estrecho ? 40 : TAM_SELLO
  const colocacion = estrecho ? [{ left: 2, top: 0, giro: -9 }, { left: 34, top: 16, giro: 7 }] : COLOCACION
  const inicial = guardada ? { lat: guardada.lat, lng: guardada.lng, z: vista.inicial.z } : vista.inicial
  return (
    <button
      type="button"
      onPointerDownCapture={() => { arrastrado.current = false }}
      onClick={() => { if (arrastrado.current) { arrastrado.current = false; return } onAbrir?.() }}
      disabled={!onAbrir}
      data-abrir-pasaporte
      aria-label={t('perfil.tarjeta_pasaporte.mi_pasaporte')}
      className="relative flex flex-none items-center gap-3.5 overflow-hidden rounded-[24px] border-0 text-left"
      style={{ background: 'linear-gradient(150deg,#7A2034,#3E0E18)', color: '#F3D59A', boxShadow: 'inset 0 0 0 1.5px rgba(243,213,154,.3),0 14px 26px -18px rgba(62,14,24,.8)', padding: estrecho ? '12px 14px 12px 12px' : '14px 16px 14px 14px' }}
    >
      <span data-mapa-pasaporte className="relative block flex-none overflow-hidden rounded-full" style={{ width: lado, height: lado, boxShadow: '0 0 0 2px rgba(243,213,154,.55),0 8px 16px -8px rgba(0,0,0,.6)', background: '#F1E9D6' }}>
        {tierra && <Globo key={`${inicial.lat}-${inicial.lng}-${inicial.z}`} tierra={tierra} rellenos={vista.rellenos} inicial={inicial} estilo="papel" lado={lado} interactivo onArrastrado={() => { arrastrado.current = true }} onGiro={(c) => { void guardarGlobo(uid, c) }} etiqueta={t('perfil.tarjeta_pasaporte.el_mapa_de_los_paises')} />}
      </span>
      <span aria-hidden="true" className="absolute" style={{ right: estrecho ? -12 : -14, bottom: estrecho ? -14 : -16, width: estrecho ? 92 : 108, height: estrecho ? 72 : 84, borderRadius: 8, background: '#F3EBDB', transform: 'rotate(-8deg)', boxShadow: '-6px 6px 16px -6px rgba(0,0,0,.5)' }}>
        {sellos.map((s, i) => (
          <span key={`${s.ciudad}-${s.fecha}-${i}`} data-sello-asomando={s.ejemplo ? 'ejemplo' : 'suyo'} className="absolute" style={{ left: colocacion[i].left, top: colocacion[i].top, transform: `rotate(${colocacion[i].giro}deg)`, ...(s.ejemplo ? { opacity: 0.65 } : {}) }}>
            {s.ejemplo ? <SelloPasaporte forma={s.forma} sitio={s.ciudad} fecha={fechaDeSello(s.fecha)} tinta={s.tinta} tam={tamSello} /> : <SelloDeDestino destino={s.destino} ciudad={s.ciudad} fecha={s.fecha} tam={tamSello} />}
          </span>
        ))}
      </span>
      <span className="relative flex flex-1 flex-col items-start gap-1.5" style={{ paddingRight: estrecho ? 40 : 52 }}>
        <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.18em', color: 'rgba(243,213,154,.7)' }}>{t('perfil.tarjeta_pasaporte.pasaporte')}</span>
        <span style={{ font: `400 ${estrecho ? 21 : 24}px/1 'Instrument Serif',serif` }}>{t('perfil.tarjeta_pasaporte.mi_pasaporte')}</span>
        <span data-numeros-pasaporte style={{ font: "500 12px/1.4 'Geist'", color: 'rgba(255,241,214,.85)' }}>
          {t('comun.paises', { n: pasaporte.paises })}{enDosLineas ? <br /> : ' · '}{t('comun.destinos', { n: pasaporte.ciudades })}
        </span>
      </span>
    </button>
  )
}
