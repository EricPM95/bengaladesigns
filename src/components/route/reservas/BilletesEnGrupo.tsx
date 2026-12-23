import { useState, type ReactNode } from 'react'
import { Avatar } from '../../ajustes/Avatar'
import { HojaOpciones, OpcionTarjeta, ICONOS_OPCION } from '../../ui/HojaOpciones'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { HojaAbajo } from './HojaAbajo'
import { HojaAnadirDocumento } from './HojaAnadirDocumento'
import { nombreDePila, nombreNoCuadra, recordarApodo, type BloqueDeOtroVuelo, type FilaDeLosDeCadaUno, type GrupoDelTramo } from '../../../lib/billetesDelGrupo'
import { conCodigo } from '../../../lib/entradasPorPersona'
import { inicialDe } from '../../../store/useViajeCompartido'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import type { BilletesDelTramo } from '../../../hooks/useBilletesDelTramo'

/**
 * (V113t; Design «Reservas en grupo · todos con la app» A a N, X e Y; capturas 03 y 04) LO QUE LLEVA UN BILLETE EN GRUPO por dentro:
 *   · `ChapitaDelGrupo` («3 de 4», solo con más de una persona en ESE tramo);
 *   · `MasDatosPlegable` (con 2 o más personas la lista fina va plegada en «Más datos · Localizador, equipaje…» para que se vea enseguida «Los de cada uno»);
 *   · `LosDeCadaUno` (los demás, nunca tú: ✓ y asiento, o «+ Añadir el de Marta» (V116b: sin texto gris); la línea naranja si el nombre del billete no cuadra) y «Cambiar mi billete» en gris;
 *   · `HojaCambiarMiBillete` (H) y `HojaAnadirElDe` (subir o escribir el billete de otra persona);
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

/** «Más datos · Localizador, equipaje…» con su flechita: la lista fina plegada (Design 8.2). Con una sola persona la lista va abierta y esta pieza no se usa. */
export function MasDatosPlegable({ resumen, children }: { resumen: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div data-mas-datos-grupo={abierto ? 'abierto' : 'cerrado'}>
      {/* (V116b, Design «El billete abierto» 8.2) Un bloque aparte: raya fina encima y debajo de la fila. */}
      <button type="button" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto} className="flex w-full items-center gap-2.5 bg-transparent py-3 text-left" style={{ borderWidth: '1px 0', borderStyle: 'solid', borderColor: 'rgba(181,138,46,.4)' }} data-mas-datos-fila>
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
      {abierto && children}
    </div>
  )
}

function AvatarDe({ f, tam = 36 }: { f: FilaDeLosDeCadaUno; tam?: number }) {
  return <Avatar foto={f.persona.foto ?? null} inicial={inicialDe(f.persona as never) || '·'} tam={tam} fondo="#F3E7CF" color="#6E5018" />
}

/** La línea naranja de un nombre que no cuadra: «Este billete es de Ana García, no de Marta · [Es correcto] [Cambiar]» (I) o, con otro nombre dentro del viaje, «¿Es Tita?» [Sí] [Cambiar] (Y). */
function LineaNaranjaDeNombre({ fila, onEsCorrecto, onCambiar }: { fila: FilaDeLosDeCadaUno; onEsCorrecto: () => void; onCambiar: () => void }) {
  const nombreDoc = fila.doc?.datos?.nombreEnDocumento ?? ''
  const pila = nombreDePila(fila.persona)
  return (
    <div data-linea-nombre-no-cuadra className="mt-2 flex flex-col gap-2 rounded-[14px] px-3 py-2.5" style={{ background: '#FDEBD3', border: '1px solid rgba(180,87,15,.35)' }}>
      <span className="flex items-start gap-2" style={{ font: "500 13px/1.35 'Geist'", color: '#7A3E0B' }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#B4570F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px flex-none">
          <path d="M12 3l10 18H2zM12 10v5M12 18h.01" />
        </svg>
        <span>
          Este billete es de {nombreDoc}, no de {pila || 'esta persona'}. ¿Es {pila || 'esta persona'}?
        </span>
      </span>
      <span className="flex gap-2">
        <button type="button" onClick={onEsCorrecto} data-nombre-es-correcto className="h-9 flex-1" style={{ ...BOTON_CLARO, borderRadius: 12, font: "700 13px 'Geist'" }}>
          Es correcto
        </button>
        <button type="button" onClick={onCambiar} data-nombre-cambiar className="h-9 flex-1" style={{ ...BOTON_CLARO, borderRadius: 12, font: "700 13px 'Geist'" }}>
          Cambiar
        </button>
      </span>
    </div>
  )
}

/** «LOS DE CADA UNO»: los demás del tramo (nunca tú). Con ✓ y asiento, o «+ Añadir el de Marta» (V116b: sin texto gris). */
export function LosDeCadaUno({ grupo, uso, datos, onAnadirDe, onCambiarDe, onCambiarMio, hayMio }: { grupo: GrupoDelTramo; uso: BilletesDelTramo; datos: string; onAnadirDe: (personaId: string) => void; onCambiarDe: (personaId: string) => void; onCambiarMio: () => void; hayMio: boolean }) {
  if (!grupo.hayGrupo && grupo.losDemas.length === 0) return null
  return (
    <div data-los-de-cada-uno={datos} className="flex flex-col">
      {grupo.losDemas.length > 0 && (
        <>
          <span className="mt-1" style={{ font: MONO, letterSpacing: '.18em', color: '#8E6820' }}>
            LOS DE CADA UNO
          </span>
          {grupo.losDemas.map((f, i) => {
            const pila = nombreDePila(f.persona) || 'esa persona'
            const revisar = f.tiene && f.doc && f.doc.datos?.nombreEnDocumento && !f.doc.datos.revisado && nombreNoCuadra(f.doc.datos.nombreEnDocumento, f.persona)
            return (
              <div key={f.persona.id} data-de-cada-uno={f.persona.id} data-de-cada-uno-tiene={f.tiene ? 'si' : 'no'} className="py-2.5" style={{ borderTop: i === 0 ? '1px dotted rgba(181,138,46,.35)' : '1px dotted rgba(181,138,46,.35)' }}>
                <div className="flex items-center gap-3">
                  <AvatarDe f={f} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate" style={{ font: "700 15px 'Geist'", color: '#1C2230' }}>
                      {pila}
                    </span>
                  </span>
                  {f.tiene ? (
                    <button type="button" onClick={() => onCambiarDe(f.persona.id)} className="flex flex-none items-center gap-2.5 border-none bg-transparent p-0" data-de-cada-uno-abrir={f.persona.id} aria-label={`Billete de ${pila}`}>
                      {f.asiento && <span style={{ font: "400 22px/1 'Instrument Serif',serif", color: '#1C2230' }}>{f.asiento}</span>}
                      <Check />
                    </button>
                  ) : (
                    <button type="button" onClick={() => onAnadirDe(f.persona.id)} data-anadir-el-de={f.persona.id} className="flex-none" style={{ height: 34, padding: '0 12px', borderRadius: 999, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)', font: "700 12.5px 'Geist'", color: '#8E6820' }}>
                      + Añadir el de {pila}
                    </button>
                  )}
                </div>
                {revisar && (
                  <LineaNaranjaDeNombre
                    fila={f}
                    onEsCorrecto={() => {
                      // Con [Es correcto] también se recuerda: la próxima vez ese nombre del documento es esta persona.
                      if (f.doc?.datos?.nombreEnDocumento) recordarApodo(uso.tripId, f.doc.datos.nombreEnDocumento, f.persona.id)
                      uso.marcar(f.persona.id, { revisado: true })
                    }}
                    onCambiar={() => onCambiarDe(f.persona.id)}
                  />
                )}
              </div>
            )
          })}
        </>
      )}
      {hayMio && (
        <button type="button" onClick={onCambiarMio} data-cambiar-mi-billete className="mt-2 flex items-center justify-center gap-1.5 border-none bg-transparent py-2" style={{ font: "600 13.5px 'Geist'", color: 'rgba(28,34,48,.5)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
          </svg>
          Cambiar mi billete
        </button>
      )}
    </div>
  )
}

/** (H) «Cambiar mi billete»: [Subir otro billete], [Corregir los datos] y «Quitar mi billete» en rojo. MANDAN mis datos, diga lo que diga quien lo subió. */
export function HojaCambiarMiBillete({ palabra, subtitulo, titulo = 'Cambiar mi billete', textoSubir = 'Subir otro billete', textoQuitar = 'Quitar mi billete', onSubir, onCorregir, onQuitar, onClose }: { palabra: 'billete' | 'tarjeta'; subtitulo: string; /** (V113x) Las entradas y excursiones: «Cambiar mi entrada», «Subir otra entrada», «Quitar mi entrada». */ titulo?: string; textoSubir?: string; textoQuitar?: string; onSubir: () => void; onCorregir: () => void; onQuitar: () => void; onClose: () => void }) {
  void palabra
  return (
    <HojaOpciones etiqueta={subtitulo} titulo={titulo} onCerrar={onClose} z={118} datos="cambiar-mi-billete">
      <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.cambiar} titulo={textoSubir} linea="El QR correcto, PDF, foto o captura" flecha onClick={() => { onClose(); onSubir() }} datos="cambiar-subir" />
      <OpcionTarjeta tono="arena" icono="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" titulo="Corregir los datos" linea="Asiento, embarque, terminal…" flecha onClick={() => { onClose(); onCorregir() }} datos="cambiar-corregir" />
      <OpcionTarjeta tono="rojo" icono={ICONOS_OPCION.papelera} titulo={textoQuitar} linea="Se borra de tu móvil y de los de los demás" peligro onClick={() => { onClose(); onQuitar() }} datos="cambiar-quitar" />
    </HojaOpciones>
  )
}

/** «+ Añadir el de Marta» (o el billete de otra persona que ya está): subir su documento (pase) o escribir sus datos (gratis). */
export function HojaAnadirElDe({ nombre, kind, mode, onSubir, onEscribir, onClose }: { nombre: string; kind: 'arrival' | 'departure'; mode: string; onSubir: () => void; onEscribir: () => void; onClose: () => void }) {
  void kind
  return <HojaAnadirDocumento clave={claveDocumentoDeMedio(mode === 'avion' ? 'avion' : mode === 'ferry' ? 'ferry' : mode === 'bus' ? 'bus' : 'tren')} titulo={`El billete de ${nombre}`} onSubir={onSubir} onEscribir={onEscribir} onClose={onClose} />
}

/** Los datos escritos a mano de otra persona (asiento, localizador…): gratis. */
export function HojaDatosDeOtra({ vuelo, nombre, inicial, onGuardar, onClose }: { vuelo: boolean; nombre: string; inicial: { asiento: string; localizador: string; terminal: string }; onGuardar: (d: { asiento: string; localizador: string; terminal: string }) => void; onClose: () => void }) {
  const [v, setV] = useState(inicial)
  const campo = (etiqueta: string, clave: keyof typeof v, ejemplo: string) => (
    <label className="flex min-w-0 flex-1 flex-col gap-2">
      <span style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>{etiqueta}</span>
      <input value={v[clave]} onChange={(e) => setV({ ...v, [clave]: e.target.value })} maxLength={40} placeholder={ejemplo} autoComplete="off" data-datos-de-otra={clave} className="campo-marmol h-[50px] px-3.5" style={{ font: "500 16px 'Geist'", borderRadius: 14 }} />
    </label>
  )
  return (
    <HojaAbajo
      titleId="hoja-datos-de-otra"
      onClose={onClose}
      capa={120}
      pie={
        <button type="button" onClick={() => onGuardar(v)} data-datos-de-otra-guardar className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'" }}>
          Guardar los datos
        </button>
      }
    >
      <h2 id="hoja-datos-de-otra" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
        Datos de {nombre}
      </h2>
      <div className="mt-5 flex flex-col gap-4">
        {campo('Asiento', 'asiento', '14C')}
        {campo(vuelo ? 'Localizador' : 'Nº de reserva', 'localizador', 'ABC123')}
        {campo('Terminal', 'terminal', 'T1')}
      </div>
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
