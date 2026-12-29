import { tonoDePersona } from '../../../lib/ninos'
import { D_QR } from './BotonesDeReserva'
import { copiarLocalizador, localizadorDeLaTarjeta } from '../../../lib/localizador'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { usePrecioEditable } from '../../../lib/useMoneda'
import type { Importe } from '../../../lib/dinero'
import { useState, type ReactNode } from 'react'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { HojaAbajo } from './HojaAbajo'
import { HojaAnadirDocumento } from './HojaAnadirDocumento'
import { nombreDePila, type BloqueDeOtroVuelo, type FilaDeLosDeCadaUno, type GrupoDelTramo, vaEnBrazos } from '../../../lib/billetesDelGrupo'
import { conCodigo } from '../../../lib/entradasPorPersona'
import { inicialDe } from '../../../store/useViajeCompartido'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { esNino } from '../../../lib/quienVa'
import { BloqueTuBillete } from './HojaDelVuelo'
import type { ContextoDeTarjeta } from './ComprobarTarjeta'
import { legWord } from '../../../lib/reservasLegs'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import type { BilletesDelTramo } from '../../../hooks/useBilletesDelTramo'

/**
 * (V113t; Design «Reservas en grupo · todos con la app» A a N, X e Y; capturas 03 y 04) LO QUE LLEVA UN BILLETE EN GRUPO por dentro:
 *   · `ChapitaDelGrupo` («3 de 4», solo con más de una persona en ESE tramo);
 *   · `MasDatosPlegable` (con 2 o más personas la lista fina va plegada en «Más datos · Localizador, equipaje…» para que se vea enseguida «Los de cada uno»);
 *   · `LosDeCadaUno` (los demás, nunca tú: asiento o «—» y ✓, o «+ Añadir el de Marta»; la línea naranja si el nombre del billete no cuadra). V119b: sin título y sin «Cambiar mi billete» (la papelera pregunta);
 *   · `HojaAnadirElDe` (subir o escribir el billete de otra persona);
 *   · `BloquesDeOtrosVuelos` (el vuelo de quien va en otro: su propio bloque «VUELO DE ANA», sin franja azul ni «no vas en este vuelo»).
 * Todo el viaje ve todos los billetes; lo personal (asiento, QR, localizador) manda su dueño. Escribir los datos es gratis; subir el documento es del pase.
 */

const ORO = 'linear-gradient(145deg,#E9C77A,#B58A2E)'
const MONO = "700 10px 'Geist Mono',monospace"

export function ChapitaDelGrupo({ texto }: { texto: string | null }) {
  if (!texto) return null
  return (
    <span data-chapita-grupo className="inline-flex flex-none items-center gap-1 rounded-full" style={{ height: 26, padding: '0 10px', background: '#FBF3E2', border: '1px solid rgba(181,138,46,.4)', font: "700 12.5px 'Geist'", color: '#8E6820' }}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14a6 6 0 0 1 3.5 5.5" />
      </svg>
      {texto}
    </span>
  )
}

export const Check = () => (
  <span aria-hidden="true" className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full" style={{ background: ORO }}>
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  </span>
)

/** (V129o 4b) El QR pequeño de cada uno, en vez del ✓: blanco, como todo lo ya subido. */
export const QrDeCadaUno = () => (
  <span aria-hidden="true" data-qr-de-cada-uno className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ background: '#FFFFFF', border: '1px solid rgba(28,34,48,.2)', color: '#1C2230' }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={D_QR} />
    </svg>
  </span>
)

/** «Más datos · Localizador, equipaje…» con su flechita: la lista fina plegada (Design 8.2). Con una sola persona la lista va abierta y esta pieza no se usa. */
export function MasDatosPlegable({ resumen, children }: { resumen: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div data-mas-datos-grupo={abierto ? 'abierto' : 'cerrado'}>
      <button type="button" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto} className="flex w-full items-center gap-2.5 border-none bg-transparent py-3 text-left" data-mas-datos-fila>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#B58A2E" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
          <path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01" />
        </svg>
        <span className="flex-none" style={{ font: "600 14.5px 'Geist'", color: '#1C2230' }}>Más datos</span>
        <span className="min-w-0 flex-1 truncate text-right" style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.5)' }}>
          {resumen}
        </span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abierto ? 'rotate(180deg)' : undefined }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {/* (V119b §1) Abierto: línea de puntos entre «Más datos» y sus filas; las rayas del bloque las pone `.bloques-del-billete`. */}
      {abierto && <div style={{ borderTop: '1px dotted rgba(181,138,46,.35)' }}>{children}</div>}
    </div>
  )
}

/** (V125e §1, Design «Tarjetas de embarque en la tarjeta del vuelo») El desplegable de las tarjetas (en tren, autobús y ferry, de los billetes): como «Más datos», cerrado cada vez que se abre la tarjeta del vuelo. */
export function PlegableDeTarjetas({ titulo, puestos, total, children, abierto, onAbrir, nota }: { titulo: string; puestos: number; total: number; children: ReactNode; abierto: boolean; onAbrir: (abierto: boolean) => void; /** (V126b §1) La línea gris de lo primero. */ nota?: string | null }) {
  return (
    <div data-tarjetas-grupo={abierto ? 'abierto' : 'cerrado'}>
      <button type="button" onClick={() => onAbrir(!abierto)} aria-expanded={abierto} className="flex w-full items-center gap-2.5 border-none bg-transparent py-3 text-left" data-tarjetas-grupo-fila>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#B58A2E" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
          <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM7 10h6M7 14h4M17 9v6" />
        </svg>
        <span className="min-w-0 flex-1" style={{ font: "600 14.5px 'Geist'", color: '#1C2230' }}>
          {titulo}{' '}
          <span data-tarjetas-n={`${puestos}/${total}`} style={{ color: '#8E6820' }}>· {puestos} de {total}</span>
          {total > 0 && puestos >= total && (
            <span data-tarjetas-completas className="ml-2 inline-block align-middle">
              <Check />
            </span>
          )}
        </span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abierto ? 'rotate(180deg)' : undefined }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {abierto && (
        <div style={{ borderTop: '1px dotted rgba(181,138,46,.35)' }}>
          {nota && (
            <p data-tarjetas-checkin className="m-0 pt-2.5 text-[12.5px] leading-[1.4] text-text/55">
              {nota}
            </p>
          )}
          {children}
        </div>
      )}
    </div>
  )
}

function AvatarDe({ f, tam = 36 }: { f: FilaDeLosDeCadaUno; tam?: number }) {
  return <Avatar foto={f.persona.foto ?? null} inicial={inicialDe(f.persona as never) || '·'} tam={tam} fondo={tonoDePersona(f.persona).fondo} color={tonoDePersona(f.persona).texto} />
}

/**
 * (V120b §4, Design «Viaje compartido» 03) El billete: una fila por persona, TÚ primero («TÚ · 14C ✓», sin asiento «— ✓», sin billete «— [+ Añadir]»). Los niños con su etiqueta; quien no está en JUTRIP, con [Invitar]
 * (salvo quien «Va sin la app»). Con el permiso «Recomendar» solo se toca lo suyo.
 */
export function LosDeCadaUno({ grupo, uso, datos, localizador, equipajeReserva = null, onAnadirDe, onInvitar, onVerQr }: { /** (V129y §1) El equipaje de toda la reserva: sale en la fila de quien no tiene uno suyo. */ equipajeReserva?: string | null; /** (V129o 4b) Abre en grande el billete de esa persona. */ onVerQr?: (personaId: string) => void; grupo: GrupoDelTramo; uso: BilletesDelTramo; datos: string; localizador?: string | null; onAnadirDe: (personaId: string) => void; onCambiarDe: (personaId: string) => void; onInvitar?: (personaId: string) => void }) {
  const { puedeEditar } = usePermisosDelViaje()
  const filas = [...(grupo.yo && grupo.losDemas.every((x) => x.persona.id !== grupo.yo!.persona.id) ? [grupo.yo] : []), ...grupo.losDemas]
  if (filas.length === 0) return null
  return (
    <div data-los-de-cada-uno={datos} className="flex flex-col">
      {filas.map((f, i) => {
        const yo = f.persona.id === uso.yoId
        const pila = yo ? 'TÚ' : nombreDePila(f.persona) || 'esa persona'
        const puedo = yo || puedeEditar
        const nino = esNino(f.persona)
        const invitable = !yo && Boolean(f.persona.sinJutrip) && !f.persona.sinApp
        const enBrazos = vaEnBrazos(f.doc, f.persona.edad)
        const suyo = localizadorDeLaTarjeta(f.doc)
        const asiento = <span data-de-cada-uno-asiento style={{ font: "400 22px/1 'Instrument Serif',serif", color: f.asiento || enBrazos ? '#1C2230' : 'rgba(28,34,48,.4)' }}>{enBrazos ? 'En brazos' : f.asiento || '—'}</span>
        return (
          <div key={f.persona.id} data-de-cada-uno={f.persona.id} data-de-cada-uno-yo={yo ? '1' : undefined} data-de-cada-uno-tiene={f.tiene ? 'si' : 'no'} className="py-2.5" style={{ borderTop: i === 0 ? undefined : '1px dotted rgba(181,138,46,.35)' }}>
            <div className="flex items-center gap-3">
              <AvatarDe f={f} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate" style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>
                    {pila}
                  </span>
                  {nino && (
                    <span data-etiqueta-nino className="flex-none rounded-full px-2 py-0.5" style={{ background: '#F1EEE6', color: '#6F6A60', font: "700 10.5px 'Geist'" }}>
                      Niño
                    </span>
                  )}
                </span>
                {(f.doc?.datos?.equipaje || equipajeReserva) && (
                  <span data-de-cada-uno-equipaje style={{ font: "500 12.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>{f.doc?.datos?.equipaje || equipajeReserva}</span>
                )}
                {suyo && localizador && suyo !== localizador.toUpperCase() && (
                  <button type="button" onClick={() => copiarLocalizador(suyo)} data-de-cada-uno-localizador={f.persona.id} className="zona-toque self-start border-none bg-transparent p-0 text-left" style={{ font: "600 12.5px 'Geist'", color: '#8E6820' }}>
                    Localizador {suyo}
                  </button>
                )}
                {invitable && (
                  <span style={{ font: "500 12px/1.3 'Geist'", color: 'rgba(28,34,48,.55)' }} data-aun-no-en-jutrip>
                    Aún no está en JUTRIP
                    {onInvitar && puedeEditar && (
                      <>
                        {' · '}
                        <button type="button" onClick={() => onInvitar(f.persona.id)} data-de-cada-uno-invitar={f.persona.id} className="zona-toque border-none bg-transparent p-0 underline underline-offset-2" style={{ font: "700 12px 'Geist'", color: '#8E6820' }}>
                          Invitar
                        </button>
                      </>
                    )}
                  </span>
                )}
              </span>
              {f.tiene ? (
                <span className="order-1 flex flex-none items-center gap-2.5 border-none bg-transparent p-0" data-de-cada-uno-abrir={f.persona.id} aria-label={`Billete de ${pila}`}>
                  {asiento}
                  {!(onVerQr && (f.doc?.codigo?.dibujo || f.doc?.codigo?.imagen)) && <Check />}
                </span>
              ) : null}
              {f.tiene && onVerQr && (f.doc?.codigo?.dibujo || f.doc?.codigo?.imagen) ? (
                <button type="button" onClick={() => onVerQr(f.persona.id)} data-de-cada-uno-qr={f.persona.id} aria-label={`Ver el código de ${pila}`} className="zona-toque order-2 flex flex-none items-center border-none bg-transparent p-0">
                  <QrDeCadaUno />
                </button>
              ) : null}
              {f.tiene ? null : (
                <span className="flex flex-none items-center gap-2.5">
                  {asiento}
                  {puedo && (
                    <button type="button" onClick={() => onAnadirDe(f.persona.id)} data-anadir-el-de={f.persona.id} aria-label={`Añadir el billete de ${pila}`} className="flex-none btn-claro" style={{ height: 34, padding: '0 12px', borderRadius: 999, font: "700 12.5px 'Geist'" }}>
                      ↥ Subir
                    </button>
                  )}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** «+ Añadir» el billete de otra persona: subir su documento (pase) o escribir sus datos (gratis). */
export function HojaAnadirElDe({ nombre, mode, sobre, onSubir, onEscribir, onClose }: { nombre: string; mode: string; /** «IDA · VY400». */ sobre?: string; onSubir: () => void; onEscribir: () => void; onClose: () => void }) {
  return <HojaAnadirDocumento clave={claveDocumentoDeMedio(mode === 'avion' ? 'avion' : mode === 'ferry' ? 'ferry' : mode === 'bus' ? 'bus' : 'tren')} sobre={sobre} titulo={`El billete de ${nombre}`} onSubir={onSubir} onEscribir={onEscribir} onClose={onClose} />
}

export interface DatosDelBilleteEscrito {
  asiento: string
  equipaje: string
  coche: string
  /** `undefined`: la tarjeta no se ha tocado. */
  codigo?: CodigoDelBillete | null
  enBrazos?: boolean
}

/** (V120b §4) «Tu billete» o «El billete de ALI»: el vuelo arriba, sin tocar, y lo ÚNICO de cada persona (asiento, equipaje y tarjeta). Gratis. */
export function HojaDatosDeOtra({ vuelo, mode, titulo, sobre, inicial, onGuardar, onClose, costo, conBrazos = false, contexto = null }: { /** (V123e §4) El vuelo y la persona con los que se compara su tarjeta. */ contexto?: ContextoDeTarjeta | null; /** (V120c) «Lo que te costó»: solo quien se unió con su billete comprado aparte. */ costo?: { inicial: Importe | null; onGuardar: (p: Importe | null) => void }; vuelo: boolean; mode: string; titulo: string; /** «IDA · VY400 · BCN → FCO · 08:30». */ sobre: string; inicial: DatosDelBilleteEscrito & { codigo: CodigoDelBillete | null; enBrazos?: boolean }; /** (V121b) Menos de 2 años: el interruptor «Va en brazos». */ conBrazos?: boolean; onGuardar: (d: DatosDelBilleteEscrito) => void; onClose: () => void }) {
  const [v, setV] = useState(inicial)
  const [tocada, setTocada] = useState(false)
  const precio = usePrecioEditable(costo?.inicial ?? null)
  return (
    <HojaAbajo
      titleId="hoja-datos-de-otra"
      onClose={onClose}
      capa={120}
      pie={
        <button type="button" onClick={() => { costo?.onGuardar(precio.importe); onGuardar({ asiento: v.enBrazos ? '' : v.asiento, equipaje: v.equipaje, coche: v.coche, ...(conBrazos ? { enBrazos: Boolean(v.enBrazos) } : {}), ...(tocada ? { codigo: v.codigo } : {}) }) }} data-datos-de-otra-guardar className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'" }}>
          Guardar
        </button>
      }
    >
      <h2 id="hoja-datos-de-otra" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
        {titulo}
      </h2>
      <p data-resumen-del-vuelo style={{ font: "700 11.5px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#8E6820' }} className="mt-2">
        {sobre.toUpperCase()}
      </p>
      {conBrazos && (
        <button type="button" role="switch" aria-checked={Boolean(v.enBrazos)} data-va-en-brazos={v.enBrazos ? '1' : '0'} onClick={() => setV((a) => ({ ...a, enBrazos: !a.enBrazos }))} className="mt-3 flex h-[52px] w-full items-center justify-between rounded-[18px] campo-marmol border-none px-4 text-left">
          <span style={{ font: "600 15px 'Geist'", color: '#1C2230' }}>Va en brazos</span>
          <span aria-hidden="true" className="relative inline-block h-[28px] w-[48px] flex-none rounded-full" style={{ background: v.enBrazos ? '#1C2230' : 'rgba(28,34,48,.18)' }}>
            <span className="absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white" style={{ left: v.enBrazos ? 23 : 3 }} />
          </span>
        </button>
      )}
      <div className="mt-3">
        <BloqueTuBillete
          medio={legWord(mode as never).noun}
          contexto={contexto}
          sinAsiento={Boolean(v.enBrazos)}
          avion={vuelo}
          conCoche={mode === 'tren' || mode === 'bus'}
          asiento={v.asiento}
          equipaje={v.equipaje}
          coche={v.coche}
          codigo={v.codigo}
          onCambia={({ codigo, ...resto }) => {
            if (codigo !== undefined) setTocada(true)
            setV((a) => ({ ...a, ...resto, ...(codigo !== undefined ? { codigo } : {}) }))
          }}
        />
      </div>
      {costo && <div className="mt-4" data-lo-que-te-costo><CampoPrecio estado={precio} etiqueta="Lo que te costó" ayuda="" /></div>}
    </HojaAbajo>
  )
}

/**
 * (04, J/K; manda sobre la franja azul) Quien va en OTRO vuelo: cada vuelo distinto es SU PROPIO BLOQUE, debajo del tuyo, bajo un título pequeño «VUELO DE ANA»,
 * con la gente que va dentro (una o varias, con su asiento si lo hay). Nada de «… vuela en otro vuelo» ni «No vas en este vuelo».
 */
export function BloquesDeOtrosVuelos({ bloques, rotuloDelMedio, onAbrirDe }: { bloques: BloqueDeOtroVuelo[]; rotuloDelMedio: string; onAbrirDe?: (personaId: string) => void }) {
  if (bloques.length === 0) return null
  return (
    <div className="mx-3.5 mb-3 flex flex-col gap-3" data-otros-vuelos>
      {bloques.map((b, i) => (
        <div key={`${b.numero ?? ''}${b.hora ?? ''}${i}`} data-otro-vuelo={b.numero ?? ''} className="flex flex-col gap-1.5">
          <span style={{ font: MONO, letterSpacing: '.18em', color: '#8E6820' }}>
            {rotuloDelMedio.toUpperCase()} DE {(b.titular || 'otra persona').toUpperCase()}
          </span>
          <div className="flex flex-col gap-2 px-4 py-3" style={{ ...ESTILO_TARJETA, borderRadius: 24 }}>
            <span className="flex items-baseline gap-2">
              {b.hora && <span style={{ font: "400 34px/1 'Instrument Serif',serif", color: '#1C2230' }}>{b.hora}</span>}
              {b.numero && <span style={{ font: "700 12px 'Geist Mono',monospace", letterSpacing: '.12em', color: '#8E6820' }}>{b.numero}</span>}
            </span>
            {b.filas.map((f) => (
              <button key={f.persona.id} type="button" onClick={() => onAbrirDe?.(f.persona.id)} data-otro-vuelo-persona={f.persona.id} className="flex items-center gap-3 border-none bg-transparent p-0 text-left">
                <AvatarDe f={f} tam={32} />
                <span className="min-w-0 flex-1 truncate" style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>
                  {nombreDePila(f.persona) || 'Alguien del viaje'}
                </span>
                {f.asiento && <span style={{ font: "400 20px/1 'Instrument Serif',serif" }}>{f.asiento}</span>}
                {f.tiene && conCodigo(f.doc) ? <Check /> : null}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/** (Z) «Este billete es del VY503, no del VY501 del grupo · ¿Vas en otro vuelo?» [Sí, voy en otro] [No, cambiar]. */
export function HojaVasEnOtroVuelo({ numeroDelDocumento, numeroDelGrupo, onSi, onNo, onClose }: { numeroDelDocumento: string; numeroDelGrupo: string; onSi: () => void; onNo: () => void; onClose: () => void }) {
  return (
    <HojaAbajo
      titleId="hoja-otro-vuelo"
      onClose={onClose}
      capa={122}
      pie={
        <div className="flex gap-2.5">
          <button type="button" onClick={onSi} data-otro-vuelo-si className="h-[54px] flex-1" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 15px 'Geist'" }}>
            Sí, voy en otro
          </button>
          <button type="button" onClick={onNo} data-otro-vuelo-no className="h-[54px] flex-1" style={{ ...BOTON_CLARO, borderRadius: 999, font: "700 15px 'Geist'" }}>
            No, cambiar
          </button>
        </div>
      }
    >
      <h2 id="hoja-otro-vuelo" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
        ¿Vas en otro vuelo?
      </h2>
      <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75" data-otro-vuelo-texto>
        Este billete es del {numeroDelDocumento}, no del {numeroDelGrupo} del grupo.
      </p>
    </HojaAbajo>
  )
}
