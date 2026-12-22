import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { sonar } from '../../../lib/sonidos'
import { ICONOS } from '../../../lib/iconos'
import { datosDePrueba, pedirEstado } from './api'
import { demoActivo } from '../../../lib/logros'
import { hoyDelViaje } from '../../../lib/diasPasados'
import { Chapa, Insignia, Sello, type GradoDeSello } from '../dibujos'
import { EscudoDorado } from '../dorados/Escudo'
import { CirculoMarmol, ESTILO_TARJETA } from '../../ui/marmol'
import { textosDeFilaDePrimerDia, type FilaDePrimerDia } from '../../../lib/coleccionCrece'
import TuDiaDeHoy, { diaDeHoyDe, fechaLarga, rutaEsDeEsteViaje } from './primerDia/TuDiaDeHoy'
import { llamar } from '../../../lib/logros'
import { useSyncStore } from '../../../store/useSyncStore'
import { textoDeKm } from '../../../../shared/logros/kilometros.js'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'
import { useRouteStore } from '../../../store/useRouteStore'
import { CLAVE_PRIMER_DIA_DE_ANTES, CLAVE_PRIMER_DIA_MIGRADO, decidirPrimerDia, hoyEstaAbierto } from '../../../lib/primerDia'
import { estadoDelPaseParaPintar } from '../../../lib/pago'
import { estadoDelPaseAhora } from '../../../lib/paseEstado'
import { BOTON_ORO } from '../../ui/botonesOro'
import { marcarUsoDelDia } from '../../../lib/usoDelDiaDePrueba'

/**
 * «HOY EMPIEZAS A GANAR LOGROS» (Tanda 8B, pantalla L0 de «Ayudas»). Sale una sola vez, al empezar el primer día del viaje con logros; se recuerda en el móvil.
 * Los textos son los del diseño.
 */
export const CLAVE_PRIMER_DIA = 'trazo:logros:primerdia'

const leer = (k: string): boolean => {
  try {
    return window.localStorage.getItem(k) === 'si'
  } catch {
    return false
  }
}
/** (V86i) ¿Ya salió en el viaje abierto? Va dentro del viaje (`route.primerDiaVisto`). */
export function yaVisto(): boolean {
  return Boolean(useRouteStore.getState().route?.primerDiaVisto)
}

/**
 * Mira si hoy es un día del viaje y aún no se ha enseñado EN ESTE VIAJE; si toca, lo abre. (V86i) Una vez por viaje, apuntado dentro del viaje: el segundo viaje lo vuelve a enseñar.
 * Consulta: la de siempre (`pedirEstado`, una vez al abrir el viaje mientras no se haya enseñado); en cuanto sale, ninguna más.
 */
/** (P2b, 4) Las fechas del viaje ABIERTO y el «hoy» de su destino (o el simulado del modo de pruebas), en el formato del estado del servidor. Sin fechas, null. */
export function fechasDelViajeAbierto(): { viaje: { inicio: string; fin: string; hoy: string } } | null {
  const ruta = useRouteStore.getState().route
  const rango = ruta?.answers?.dateRange
  return ruta && rango?.start && rango?.end ? { viaje: { inicio: rango.start, fin: rango.end, hoy: hoyDelViaje(ruta, useRouteStore.getState().dev_simulated_today_iso) } } : null
}

export async function comprobarPrimerDia(tripId: string, estadoDado?: { viaje: { inicio: string; fin: string; hoy: string } }): Promise<void> {
  if (yaVisto()) return
  // (P2b, 4) Las fechas son las del viaje ABIERTO y el «hoy» el de su destino (los mismos que usa DÍAS): ya no se espera a que el servidor pueda leer el viaje. Antes, al CREAR un viaje que empezaba hoy, la primera
  // pregunta llegaba antes de que el viaje estuviera guardado, no contestaba y nadie volvía a preguntar: «Tu primer día» no salía. (`estadoDado` solo lo usan las pruebas.)
  // (En el modo demo de desarrollo, que no tiene Supabase, se sigue usando el estado de mentira de la demo.)
  const e = estadoDado ?? (demoActivo() ? await pedirEstado(tripId) : fechasDelViajeAbierto())
  if (!e) return
  const { inicio, fin, hoy } = e.viaje
  const d = decidirPrimerDia({ visto: yaVisto(), antiguoMarcado: leer(CLAVE_PRIMER_DIA_DE_ANTES), migrado: leer(CLAVE_PRIMER_DIA_MIGRADO), hoy, inicio, fin })
  if (d === 'migrar') {
    try {
      window.localStorage.setItem(CLAVE_PRIMER_DIA_MIGRADO, 'si')
    } catch {
      /* sin almacenamiento */
    }
    useRouteStore.getState().anotarPrimerDiaVisto()
    return
  }
  if (d === 'enseñar') {
    // (V113b) Solo si ese día HOY está abierto. Sin pase y con la prueba gastada, NO se enseña y NO se apunta como visto (si consigue el pase ese día, sale). Mientras no se sabe, se vuelve a mirar al llegar la respuesta del pase.
    const abierto = hoyEstaAbierto({ pase: estadoDelPaseParaPintar(), estado: estadoDelPaseAhora(tripId), hoy, tripId })
    if (abierto !== 'abierto') return
    useMomentosUI.getState().ponerPrimerDia(true)
  }
}


/**
 * (V91 §6, Design «Ayudas» L0a y L0b) «TU PRIMER DÍA»: lo que se puede ganar en ESTE viaje. Sale al empezar CADA viaje (V86i). Con [Empezar mi día] fijo abajo. Las filas de «Lo que puedes ganar aquí» salen SOLO si tocan y en este orden:
 * colecciones y secretos (siempre) · maravilla del mundo · patrimonio de la UNESCO · país nuevo · destino nuevo · los km para la vuelta al mundo de ESTE viaje y «Llegarás al N %» · «Logros de viajero» la última.
 * Los números salen del servidor (`GET /api/logros/primer-dia`, una vez por viaje, justo al enseñar la pantalla; baja ~1 KB), no están escritos aquí. «Cómo funciona» sale siempre.
 */
export interface DatosDelPrimerDia {
  ciudad: string
  medalla: { id: string; grado: GradoDeSello | null }
  colecciones: number
  secretos: number
  maravilla: string | null
  patrimonios: string[]
  pais: { nombre: string; n: number } | null
  destino: { nombre: string; n: number } | null
  km: { este: number; pct: number; total?: number; actual?: { km: number; nombre: string } | null; siguiente?: { km: number; nombre: string; faltan?: number } | null } | null
  viajero: { da: string[]; otros?: string[]; mas: number }
  /** (V111j) Los campos nuevos del servidor; opcionales para que unos datos viejos (pruebas) sigan valiendo. */
  primer_viaje?: boolean
  dorados: number
  coleccion?: string | null
  nuevos?: FilaDePrimerDia[]
  exclusivos?: { id: string; logro: string; nombre: string; linea: string; destino?: string; anio?: string; plazas?: number }[]
}
export interface FilaDeGanar {
  clave: string
  icono: string
  titulo: string
  sub: string
}

const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`
const ICONOS_GANAR = {
  colecciones: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  maravilla: ICONOS.estrella,
  patrimonio: 'M3 9.5L12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M3 9.5h18',
  pais: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
  destino: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z',
  km: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 8.5l2 5 5-2-2-5zM12 12h.01',
  viajero: 'M4 8h16v11H4zM9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M4 13h16',
}

/** Las filas de «Lo que puedes ganar aquí», solo las que tocan y en su orden (pura: la prueba la comprueba). */
export function filasDelPrimerDia(d: DatosDelPrimerDia): FilaDeGanar[] {
  const filas: FilaDeGanar[] = [{ clave: 'colecciones', icono: ICONOS_GANAR.colecciones, titulo: plural(d.colecciones, 'colección', 'colecciones'), sub: plural(d.secretos, 'secreto escondido', 'secretos escondidos') }]
  if (d.maravilla) filas.push({ clave: 'maravilla', icono: ICONOS_GANAR.maravilla, titulo: 'Una maravilla del mundo', sub: d.maravilla })
  if (d.patrimonios.length > 0) filas.push({ clave: 'patrimonio', icono: ICONOS_GANAR.patrimonio, titulo: 'Patrimonio de la UNESCO', sub: d.patrimonios.length > 2 ? `${d.patrimonios.slice(0, 2).join(', ')} y ${d.patrimonios.length - 2} más` : d.patrimonios.join(' y ') })
  if (d.pais) filas.push({ clave: 'pais', icono: ICONOS_GANAR.pais, titulo: `País nuevo: ${d.pais.nombre}`, sub: d.pais.n <= 1 ? 'Tu primer país con Jutrip' : `Tu país número ${d.pais.n}` })
  if (d.destino) filas.push({ clave: 'destino', icono: ICONOS_GANAR.destino, titulo: `Destino nuevo: ${d.destino.nombre}`, sub: d.destino.n <= 1 ? 'Tu primer destino' : `Tu destino número ${d.destino.n}` })
  if (d.km) filas.push({ clave: 'km', icono: ICONOS_GANAR.km, titulo: `+${textoDeKm(d.km.este)} km para tu vuelta al mundo`, sub: `Llegarás al ${d.km.pct} %` })
  const { da, mas } = d.viajero
  if (da.length > 0 || mas > 0) filas.push({ clave: 'viajero', icono: ICONOS_GANAR.viajero, titulo: 'Logros de viajero', sub: da.length > 0 ? `Este viaje te da: ${da.join(', ')}${mas > 0 ? ` · y puedes ganar ${mas} más` : ''}` : `Puedes ganar ${mas} logros de viajero` })
  return filas
}

/** Lo que dice la medalla de arriba: «MEDALLA DE ROMA · POR GANAR» o «… · PLATA». */
export const textoDeLaMedalla = (ciudad: string, grado: string | null): string => `MEDALLA DE ${ciudad.toUpperCase()} · ${grado ? grado.toUpperCase() : 'POR GANAR'}`

/** Los datos de ejemplo (Roma, primer viaje de su vida: L0a) para el estudio de sonidos. */
const DATOS_DE_EJEMPLO: DatosDelPrimerDia = { ciudad: 'Roma', medalla: { id: 'roma', grado: null }, colecciones: 11, secretos: 14, maravilla: 'El Coliseo', patrimonios: ['Centro histórico de Roma'], pais: { nombre: 'Italia', n: 1 }, destino: { nombre: 'Roma', n: 1 }, km: { este: 860, pct: 2, total: 860, actual: null, siguiente: { km: 1000, nombre: 'Los primeros mil', faltan: 140 } }, viajero: { da: ['Capital nueva', 'Navidad fuera de casa', 'Con amigos'], otros: ['Navidad fuera de casa', 'Con amigos'], mas: 33 }, primer_viaje: true, dorados: 5, coleccion: 'imprescindibles', nuevos: [{ id: 'paises', antes: 0, despues: 1, sub: 'Italia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, siguiente: { n: 3, nombre: 'Trotamundos' } }, { id: 'destinos', antes: 0, despues: 1, sub: 'Roma', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } }, { id: 'capitales', antes: 1, despues: 2, sub: 'Roma', medalla: null, primera: { n: 5, nombre: 'Ruta de capitales' }, siguiente: { n: 5, nombre: 'Ruta de capitales' } }], exclusivos: [{ id: 'huellas', logro: 'pionero', nombre: 'Primeras huellas · Roma', linea: 'Solo para los primeros 100 viajeros', destino: 'roma' }] }

const SITIOS_DEL_DIBUJO = ['montanas_del_fuego', 'cueva_de_los_verdes', 'los_hervideros', 'volcan_del_cuervo', 'caldera_blanca']
const PASOS = [
  { n: 1, titulo: 'Toca «He terminado» o haz una foto', sub: 'Cada sitio te da una gema.' },
  { n: 2, titulo: 'Las gemas llenan colecciones', sub: 'Tu medalla sube de bronce a diamante.' },
  { n: 3, titulo: 'Hay emblemas ocultos', sub: 'Haz la foto y descúbrelo.' },
  { n: 4, titulo: '¿Se te olvidó algo?', sub: 'Tienes 30 días para reclamarlo con tus fotos.' },
]

/** (V111j) Los 4 pasos y la fila de la copa: SOLO en el primer viaje de la cuenta (`primer_viaje`). */
function ComoFunciona({ medalla }: { medalla: string }): ReactNode {
  const borde = '1px solid rgba(28,34,48,.09)'
  const caja = { flex: 'none', width: 64, height: 64, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' } as const
  return (
    <div data-como-funciona style={{ ...ESTILO_TARJETA, display: 'flex', flexDirection: 'column', padding: '16px 18px 6px', borderRadius: 24, color: '#1C2230', textAlign: 'left' }}>
      <span style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8A6A2C', paddingBottom: 4 }}>CÓMO FUNCIONA</span>
      {PASOS.map((p, i) => (
        <div key={p.n} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '11px 0', borderBottom: i < PASOS.length - 1 ? borde : 'none' }}>
          <span style={{ ...caja, background: p.n === 1 ? '#2B7F45' : p.n === 2 ? 'radial-gradient(circle at 50% 35%,#34406A,#171B30)' : p.n === 3 ? 'linear-gradient(140deg,#2A3146,#0E1120)' : '#EFE6D2' }}>
            {p.n === 1 && <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            {/* El dibujo fijo de colección de Lanzarote (Design): 5 gemas de «Tierra de fuego», siempre igual. */}
            {p.n === 2 && <Insignia coleccion="tierra_de_fuego" ganados={SITIOS_DEL_DIBUJO} tam={58} />}
            {p.n === 3 && <svg width="38" height="38" viewBox="0 0 24 24"><text x="12" y="18" textAnchor="middle" fontSize="19" fontWeight="700" fontFamily="Georgia,serif" fill="#F3D59A">?</text></svg>}
            {p.n === 4 && <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6F4E37" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>}
          </span>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <b style={{ font: "700 15.5px/1.2 'Geist'", textWrap: 'balance' }}>{p.n}. {p.titulo}</b>
            <span style={{ font: "500 13.5px/1.3 'Geist'", color: 'rgba(28,34,48,.66)', textWrap: 'pretty' }}>{p.sub}</span>
          </span>
        </div>
      ))}
      <div data-copa-y-medallas style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 0 12px', borderTop: borde }}>
        <span style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.7)', textAlign: 'center', textWrap: 'balance' }}>Todo lo que ganas está en la copa, que va cambiando con tus recompensas</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', background: 'radial-gradient(circle at 35% 28%,#3A4468,#1C2230 70%)', boxShadow: '0 0 0 2px #F3D59A', color: '#F3D59A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8.5 20h7" /></svg>
          </span>
          {(['bronce', 'plata', 'oro', 'diamante'] as GradoDeSello[]).map((g) => (
            <span key={g} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.4)" strokeWidth="2.2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <Sello id={medalla} grado={g} tam={34} animado={false} etiqueta={false} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

const TARJETA = { ...ESTILO_TARJETA, borderRadius: 24, textAlign: 'left' } as CSSProperties
const SERIF = "'Instrument Serif',serif"
const ROTULO = { font: "600 11px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8A6A2C' } as CSSProperties

/** Un tipo de pieza para cada cosa que se puede ganar (todas: tarjeta blanca del mármol). Solo salen las que toca (`filasDelPrimerDia` y los datos). */
function ColeccionesYSecretos({ d, conLado }: { d: DatosDelPrimerDia; conLado: boolean }): ReactNode {
  return (
    <div data-gana-fila="colecciones" style={{ ...TARJETA, padding: 16, display: 'flex', flexDirection: conLado ? 'column' : 'row', gap: 12, flex: 1, minWidth: 0 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {d.coleccion && <Insignia coleccion={d.coleccion} ganados={[]} tam={64} />}
        <span style={{ font: `400 24px/1.1 ${SERIF}`, color: '#1C2230' }}>{plural(d.colecciones, 'colección', 'colecciones')}</span>
      </div>
      <div style={{ height: conLado ? 1 : 'auto', width: conLado ? 'auto' : 1, background: 'rgba(181,138,46,.28)' }} />
      <div data-gana-fila="secretos" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ width: 62, height: 62, borderRadius: 18, background: 'linear-gradient(140deg,#2A3146,#0E1120)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 16px -10px rgba(14,21,48,.7)' }}>
          <svg width="34" height="34" viewBox="0 0 24 24"><text x="12" y="18" textAnchor="middle" fontSize="19" fontWeight="700" fontFamily="Georgia,serif" fill="#F3D59A">?</text></svg>
        </span>
        <span style={{ font: `400 24px/1.1 ${SERIF}`, color: '#1C2230' }}>{plural(d.secretos, 'emblema secreto', 'emblemas secretos')}</span>
      </div>
    </div>
  )
}

function LoQuePuedesGanar({ d }: { d: DatosDelPrimerDia }): ReactNode {
  const filas = filasDelPrimerDia(d)
  const maravilla = filas.find((f) => f.clave === 'maravilla')
  const patrimonio = filas.find((f) => f.clave === 'patrimonio')
  const lado = Boolean(maravilla || patrimonio)
  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
        <ColeccionesYSecretos d={d} conLado={lado} />
        {lado && (
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {maravilla && (
              <div data-gana-fila="maravilla" style={{ ...TARJETA, padding: '14px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center', flex: 1 }}>
                <Chapa logro="maravillas" escalon={1} tam={72} igual />
                <b style={{ font: "700 14.5px/1.2 'Geist'", color: '#1C2230', textWrap: 'balance' }}>{maravilla.titulo}</b>
                <span style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.55)' }}>{maravilla.sub}</span>
              </div>
            )}
            {patrimonio && (
              <div data-gana-fila="patrimonio" style={{ ...TARJETA, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <CirculoMarmol lado={44}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={ICONOS_GANAR.patrimonio} /></svg>
                </CirculoMarmol>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
                  <b style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>UNESCO</b>
                  <span style={{ font: "500 12.5px/1.25 'Geist'", color: 'rgba(28,34,48,.6)' }}>{patrimonio.sub}</span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {d.dorados > 0 && (
        <div data-gana-fila="dorados" style={{ ...TARJETA, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14, background: 'linear-gradient(135deg,#FFFDF6,#F7EBCB)' }}>
          <span style={{ display: 'flex', gap: 4, flex: 'none' }}>
            {Array.from({ length: Math.min(d.dorados, 5) }, (_, i) => <EscudoDorado key={i} liso tam={26} />)}
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <b style={{ font: "700 16px/1.2 'Geist'", color: '#1C2230' }}>{plural(d.dorados, 'Dorado escondido', 'Dorados escondidos')}</b>
            <span style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.6)' }}>Aparecen al pasar cerca</span>
          </span>
        </div>
      )}
    </>
  )
}

function MedallasDeEsteViaje({ filas }: { filas: FilaDePrimerDia[] }): ReactNode {
  if (filas.length === 0) return null
  return (
    <div data-gana-fila="nuevos" style={{ ...TARJETA, padding: '16px 8px 14px', display: 'flex', justifyContent: 'space-around', gap: 6 }}>
      {filas.map((f) => {
        const t = textosDeFilaDePrimerDia(f)
        return (
          <div key={f.id} data-gana-fila={f.id === 'paises' ? 'pais' : f.id === 'destinos' ? 'destino' : f.id === 'capitales' ? 'capital' : f.id} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
            <Chapa logro={f.id} escalon={t.escalon} tam={62} bloqueado={t.bloqueado} igual />
            <b data-titulo-medalla style={{ font: "700 14px/1.2 'Geist'", color: '#1C2230', textWrap: 'balance' }}>{t.titulo}</b>
            <span style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{t.sub}</span>
            <span data-linea-medalla style={{ font: "600 11px 'Geist'", color: '#8A6A2C' }}>{t.linea}</span>
          </div>
        )
      })}
    </div>
  )
}

function LaVuelta({ km }: { km: NonNullable<DatosDelPrimerDia['km']> }): ReactNode {
  const sig = km.siguiente
  const pct = sig ? Math.min(100, Math.max(0, (km.total ?? km.este) / sig.km * 100)) : 100
  return (
    <div data-gana-fila="km" style={{ ...TARJETA, padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
      <Chapa logro="vuelta_al_mundo" escalon={km.actual?.km ?? 1000} tam={60} igual />
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <b style={{ font: "700 16px/1.2 'Geist'", color: '#1C2230' }}>La vuelta al mundo</b>
        <span data-km-texto style={{ font: "500 13.5px/1.3 'Geist'", color: 'rgba(28,34,48,.66)' }}>
          Este viaje suma <b style={{ color: '#B58A2E' }}>{textoDeKm(km.este)} km</b>{sig ? <> · a {textoDeKm(sig.faltan ?? sig.km - (km.total ?? km.este))} km de «{sig.nombre}»</> : null}
        </span>
        <span style={{ display: 'block', height: 6, borderRadius: 3, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
          <span style={{ display: 'block', height: '100%', width: `${pct}%`, borderRadius: 3, background: 'linear-gradient(135deg,#F3E2B0,#D2B67A 55%,#B58A2E)' }} />
        </span>
      </span>
    </div>
  )
}

function Exclusivos({ lista }: { lista: NonNullable<DatosDelPrimerDia['exclusivos']> }): ReactNode {
  return (
    <>
      {lista.map((x) => (
        <div key={x.id} data-gana-fila={`exclusivo-${x.id}`} style={{ ...TARJETA, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 14, background: 'linear-gradient(135deg,#FFFDF6,#F7EBCB)' }}>
          <Chapa logro={x.logro} escalon={x.anio ?? null} destino={x.destino} ciudad={x.destino ? undefined : undefined} tam={84} igual />
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8A6A2C' }}>EMBLEMA EXCLUSIVO</span>
            <b style={{ font: `400 24px/1.1 ${SERIF}`, color: '#1C2230' }}>{x.nombre}</b>
            <span style={{ font: "500 13px/1.3 'Geist'", color: 'rgba(28,34,48,.6)' }}>{x.linea}</span>
          </span>
        </div>
      ))}
    </>
  )
}

function LogrosDeViajeroDeEsteViaje({ d }: { d: DatosDelPrimerDia }): ReactNode {
  const otros = d.viajero.otros ?? d.viajero.da.filter((x) => x !== 'Capital nueva')
  if (otros.length === 0 && d.viajero.mas <= 0) return null
  return (
    <div data-gana-fila="viajero" style={{ ...TARJETA, padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <CirculoMarmol lado={42}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={ICONOS_GANAR.viajero} /></svg>
        </CirculoMarmol>
        <b style={{ font: "700 16px 'Geist'", color: '#1C2230' }}>Logros de viajero de este viaje</b>
      </span>
      <span style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {otros.map((n) => (
          <span key={n} style={{ padding: '7px 13px', borderRadius: 999, background: 'rgba(243,226,176,.45)', color: '#6B4F16', font: "600 13.5px 'Geist'" }}>{n}</span>
        ))}
        {d.viajero.mas > 0 && <span style={{ padding: '7px 13px', borderRadius: 999, background: '#1C2230', color: '#F3D59A', font: "700 13.5px 'Geist'" }}>+{d.viajero.mas} más por ganar</span>}
      </span>
    </div>
  )
}

export default function PrimerDia({ alCerrar, datos: datosDados }: { alCerrar?: () => void; datos?: DatosDelPrimerDia } = {}): ReactNode {
  const tripId = useSyncStore((s) => s.activeTripId)
  // Los datos: los del estudio (ejemplo), los puestos a mano (pruebas y capturas) o los del servidor (una sola petición al abrir la pantalla).
  const [datos, setDatos] = useState<DatosDelPrimerDia | null>(datosDados ?? (alCerrar ? DATOS_DE_EJEMPLO : (datosDePrueba.primerDia ?? null)))
  // (P2b, 4) La pantalla NO se pinta hasta tener sus datos (o saber que no van a llegar): antes salía ya con «Cómo funciona» arriba y, al llegar las filas, todo se corría hacia abajo y saltaba al principio.
  const [sinDatos, setSinDatos] = useState(false)
  useEffect(() => {
    if (datos || !tripId) {
      if (!datos) setSinDatos(true)
      return undefined
    }
    let vivo = true
    // Consulta: al enseñar «Tu primer día» (una vez por viaje); baja ~2 KB. Si el viaje aún no se puede leer (acaba de crearse), una segunda vez a los 2,5 s y se acabó (nunca un bucle).
    const pedir = async (): Promise<boolean> => {
      const r = await llamar<{ ok: boolean } & DatosDelPrimerDia>(`/api/logros/primer-dia?trip_id=${encodeURIComponent(tripId)}`)
      if (vivo && r?.ok) setDatos(r)
      return Boolean(r?.ok)
    }
    const espera = window.setTimeout(() => {
      if (vivo) setSinDatos(true)
    }, 6000)
    void pedir().then((ok) => {
      if (ok || !vivo) return
      window.setTimeout(() => {
        if (vivo) void pedir().then((ok2) => vivo && !ok2 && setSinDatos(true))
      }, 2500)
    })
    return () => {
      vivo = false
      window.clearTimeout(espera)
    }
  }, [datos, tripId])
  const visible = Boolean(datos) || sinDatos || !tripId
  // Abierta, siempre empieza ARRIBA (nunca a mitad de «Cómo funciona»).
  const cuerpo = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (visible && cuerpo.current) cuerpo.current.scrollTop = 0
  }, [visible])
  // (V86i) «Tu primer día en Lanzarote»: el destino del viaje abierto (en el estudio de sonidos, el de ejemplo).
  const ruta = useRouteStore((s) => s.route)
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const destino = ruta?.destination
  const ciudad = datos?.ciudad ?? (alCerrar ? 'Roma' : destino ? destino.split(',')[0]!.trim() : '')
  // (V35B) Suena al abrirse (un brillo, un clic por fila y un brillo al acabar), salvo dentro del visor de /admin/sonidos, que ya lo hace sonar él.
  // (P2b, 2) Suena cuando la pantalla YA se ve (no mientras espera sus datos).
  useEffect(() => {
    if (!visible) return
    if (ruta) marcarUsoDelDia() // (V112a §3) abrir «Tu primer día» ya es haber empezado a usar el día: no se pregunta «Te queda medio día»
    if (!(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar('primer_dia')
  }, [visible])
  const cerrar = () => {
    // (V35B) Dentro del estudio de sonidos no se apunta que «ya se vio»: solo se cierra.
    if (alCerrar) return alCerrar()
    // (V86i) Se apunta DENTRO del viaje: este viaje no vuelve a enseñarlo, el siguiente sí.
    useRouteStore.getState().anotarPrimerDiaVisto()
    useMomentosUI.getState().ponerPrimerDia(false)
  }
  const medalla = datos?.medalla ?? { id: 'roma', grado: null }
  // La fecha de arriba: la del día de hoy del viaje abierto (en el estudio, un lunes de ejemplo).
  const rutaDelViaje = rutaEsDeEsteViaje(ruta, ciudad) ? ruta : null // (V113a) la fecha sale de la ruta de ESTE viaje, no de otra abierta antes
  const fecha = alCerrar ? 'lunes 21' : (diaDeHoyDe(rutaDelViaje, simulada)?.fecha ? fechaLarga(diaDeHoyDe(rutaDelViaje, simulada)!.fecha) : '')
  if (!visible) return null
  const anim = (t: number) => ({ animation: `moUp .6s ${t}s ease both` })
  return (
    <div className="mo bg-marmol" role="dialog" aria-modal="true" aria-label="Hoy empiezas a ganar logros" data-primer-dia style={{ position: 'fixed', inset: 0, zIndex: 9000, color: '#1C2230', fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div ref={cuerpo} data-primer-dia-cuerpo style={{ flex: 1, width: '100%', maxWidth: 440, overflowY: 'auto', padding: 'calc(env(safe-area-inset-top,0px) + 44px) 18px 130px', display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, ...anim(0.1) }}>
          <span data-primer-dia-fecha-cabecera style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: '#8A6A2C' }}>{fecha ? `${fecha} · ` : ''}Tu primer día</span>
          <span data-primer-dia-titulo style={{ font: `400 40px/1.05 ${SERIF}`, textWrap: 'balance', color: '#1C2230' }}>{ciudad ? <>Tu primer día en <i style={{ color: '#B58A2E' }}>{ciudad}</i></> : 'Tu primer día'}</span>
        </div>
        {datos && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, ...anim(0.3) }}>
            <span style={{ filter: 'drop-shadow(0 12px 18px rgba(110,80,24,.28))' }}>
              <Sello id={medalla.id} grado={medalla.grado ?? 'bronce'} tam={150} apagado={!medalla.grado} animado={false} etiqueta={Boolean(medalla.grado)} />
            </span>
            <span data-medalla-del-destino style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 18px', borderRadius: 999, background: '#FFFDF8', boxShadow: '0 6px 14px -8px rgba(110,80,24,.4)', font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.12em', color: '#8A6A2C' }}>
              {!medalla.grado && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>}
              {textoDeLaMedalla(ciudad, medalla.grado)}
            </span>
            <span data-hoy-activo style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 999, background: 'var(--azul-noche-degradado)', color: '#FFFDF8', font: "600 13.5px 'Geist'" }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#3DBE6B' }} />
              HOY ya está activo
            </span>
          </div>
        )}
        {datos && <div style={anim(0.4)}><TuDiaDeHoy ciudad={ciudad} /></div>}
        {datos && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, ...anim(0.5) }}>
            <span style={{ ...ROTULO, padding: '4px 0' }}>LO QUE PUEDES GANAR EN {ciudad.toLocaleUpperCase('es')}</span>
            {datos.exclusivos && datos.exclusivos.length > 0 && <Exclusivos lista={datos.exclusivos} />}
            <LoQuePuedesGanar d={datos} />
            <MedallasDeEsteViaje filas={datos.nuevos ?? []} />
            {datos.km && <LaVuelta km={datos.km} />}
            <LogrosDeViajeroDeEsteViaje d={datos} />
          </div>
        )}
        {/* (V111j) «Cómo funciona» solo en el PRIMER viaje de la cuenta; desde el segundo, la pantalla acaba en los logros de viajero. Sin saberlo (sin datos), no sale. */}
        {(!datos || datos.primer_viaje !== false) && <ComoFunciona medalla={medalla.id} />}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '34px 22px calc(env(safe-area-inset-bottom,0px) + 26px)', background: 'linear-gradient(180deg,rgba(246,240,228,0),rgba(246,240,228,.92) 38%,#F6F0E4 72%)', display: 'flex', justifyContent: 'center' }}>
        <button type="button" onClick={cerrar} style={{ width: '100%', maxWidth: 396, height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer' }}>Empezar mi día</button>
      </div>
    </div>
  )
}
