import { useRef, useState } from 'react'
import type { Route } from '../../../lib/types'
import { leerEntradasVarias, type CodigoConNombre } from '../../../lib/billeteLeer'
import { acertarPersona, esOtroVuelo, leerApodos, nombreDeBCBP, nombreDePila, recordarApodo } from '../../../lib/billetesDelGrupo'
import { leerBCBP } from '../../../lib/billeteLeer'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { usePersonasStore } from '../../../store/usePersonasStore'
import { useBilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import type { Persona } from '../../../store/useViajeCompartido'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { CandadoRedondo } from '../../pase/Candado'
import { HojaAbajo } from './HojaAbajo'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import type { LegState } from '../../../lib/reservasLegs'

/**
 * (V113t; Design C y X) LA HOJA «LOS BILLETES» cuando el viaje tiene más de una persona: [Subir todos a la vez] (los repartimos por el nombre; con `repartirPorNombre`/`acertarPersona`),
 * [Subir solo el mío] y [Escribir los datos]. Viajando solo, la hoja de siempre (`HojaAnadirDocumento`).
 * Al subir todos a la vez: si algún nombre del documento no cuadra con nadie del viaje (motes: en el PDF «Alicia García», en el viaje «Tita») sale «¿De quién es cada billete?» (X): una fila por billete con el nombre del
 * documento y a quién se lo pone la app (▾ para cambiar; «elige» si no acierta; «Añadir a alguien»). [Guardar] y RECUERDA cada pareja para la próxima vez (`recordarApodo`).
 * Subir los documentos es del pase (con su candado sin pase); escribir los datos, gratis.
 */
interface Leido {
  c: CodigoConNombre
  nombreDoc: string | null
  personaId: string | null
}

const nombreCompleto = (p: Persona) => (p.nombre ?? '').trim()

export function HojaLosBilletes({ route, leg, onSoloMio, onEscribir, onClose }: { route: Route; leg: LegState; onSoloMio: () => void; onEscribir: () => void; onClose: () => void }) {
  const uso = useBilletesDelTramo(route, leg.kind)
  const archivosRef = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [aRepartir, setARepartir] = useState<Leido[] | null>(null)
  const sinPase = estadoDelPaseParaDocumentos() === 'sin'
  const clave = claveDocumentoDeMedio(leg.mode)

  const pedirVarios = () => {
    if (sinPase) {
      abrirAvisoPase(clave, { destino: route.destination })
      onClose()
      return
    }
    if (archivosRef.current) {
      archivosRef.current.value = ''
      archivosRef.current.click()
    }
  }

  /** Guarda un billete leído en la fila de su persona (con el asiento y el localizador del propio código si es BCBP). */
  const guardarLeido = (l: Leido, personaId: string) => {
    const p = uso.gente.find((x) => x.id === personaId)
    if (!p) return
    const bcbp = leerBCBP(l.c.codigo.texto)
    const numero = bcbp ? `${bcbp.companiaCodigo}${bcbp.vuelo}`.toUpperCase() : null
    const nombreDoc = l.nombreDoc
    const cuadra = !nombreDoc || Boolean(acertarPersona(nombreDoc, [p], leerApodos(uso.tripId)).persona)
    uso.guardar(personaId, {
      codigo: l.c.codigo,
      localizador: l.c.localizador ?? bcbp?.localizador ?? null,
      nombre: nombreDoc,
      marcas: {
        asiento: bcbp?.asiento ?? null,
        numero,
        otroVuelo: numero && leg.codigo && esOtroVuelo({ numero }, { numero: leg.codigo }) ? true : undefined,
        nombreEnDocumento: cuadra ? null : nombreDoc,
        revisado: cuadra ? undefined : false,
      },
    })
  }

  const alElegirVarios = async (archivos: FileList | null) => {
    if (!archivos || archivos.length === 0) return
    setLeyendo(true)
    setMensaje(null)
    try {
      const leidos: CodigoConNombre[] = []
      let aviso: string | null = null
      for (const a of Array.from(archivos)) {
        const r = await leerEntradasVarias(a, {})
        leidos.push(...r.codigos)
        aviso = aviso ?? r.aviso
      }
      if (leidos.length === 0) {
        setMensaje(aviso ?? 'No hemos encontrado ningún código en los archivos. Súbelos uno a uno o escribe los datos.')
        return
      }
      const recordados = leerApodos(uso.tripId)
      const filas: Leido[] = leidos.map((c) => {
        const nombreDoc = c.nombre ?? nombreDeBCBP(c.codigo.texto)
        return { c, nombreDoc, personaId: acertarPersona(nombreDoc, uso.gente, recordados).persona?.id ?? null }
      })
      // Un solo código y nadie con su nombre: es el de quien lo sube.
      const ids = filas.map((f) => f.personaId).filter(Boolean)
      const repetidos = new Set(ids).size !== ids.length
      if (filas.every((f) => f.personaId) && !repetidos) {
        for (const f of filas) guardarLeido(f, f.personaId!)
        setMensaje(`Listos ${filas.length}: cada uno en el móvil de su dueño.`)
        return
      }
      // Algún nombre no cuadra con nadie: «¿De quién es cada billete?». Lo que ya se sabe viene puesto.
      setARepartir(filas.map((f, i) => (f.personaId && filas.findIndex((g) => g.personaId === f.personaId) === i ? f : { ...f, personaId: null })))
    } finally {
      setLeyendo(false)
    }
  }

  const guardarReparto = (filas: Leido[]) => {
    for (const f of filas) {
      if (!f.personaId) continue
      guardarLeido(f, f.personaId)
      // La próxima vez, ese nombre del documento ya es esta persona.
      if (f.nombreDoc) recordarApodo(uso.tripId, f.nombreDoc, f.personaId)
    }
    setARepartir(null)
    onClose()
  }

  if (aRepartir) return <HojaDeQuienEsCadaBillete filas={aRepartir} gente={uso.gente} onChange={setARepartir} onGuardar={() => guardarReparto(aRepartir)} onClose={() => setARepartir(null)} />

  return (
    <HojaAbajo titleId="hoja-los-billetes" onClose={onClose} capa={118}>
      <div data-hoja-los-billetes={leg.kind} className="flex flex-col gap-3">
        <h2 data-titulo-de-hoja="1" id="hoja-los-billetes" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-[1.05] text-text">
          Los billetes
        </h2>
        <input ref={archivosRef} type="file" accept="application/pdf,image/*" multiple hidden data-billetes-archivo="varios" onChange={(e) => void alElegirVarios(e.target.files)} />
        <button type="button" onClick={pedirVarios} disabled={leyendo} data-billetes-subir-todos data-con-candado={sinPase ? '1' : '0'} className="relative flex items-center justify-center gap-2.5" style={{ ...BOTON_ORO, border: 'none', height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
          {leyendo ? 'Leyendo los billetes…' : 'Subir todos a la vez'}
          {sinPase && <CandadoRedondo diametro={24} datos="documento" className="pointer-events-none absolute -left-1.5 -top-2" />}
        </button>
        <p style={{ margin: '-4px 0 0', padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>Los repartimos por el nombre</p>
        {mensaje && (
          <p role="status" data-billetes-mensaje style={{ margin: 0, textAlign: 'center', font: "500 13px/1.4 'Geist'", color: '#1C2230' }}>
            {mensaje}
          </p>
        )}
        <button type="button" onClick={() => { onClose(); onSoloMio() }} data-billetes-solo-mio className="relative flex items-center justify-center gap-2.5" style={{ ...BOTON_CLARO, height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
          Subir solo el mío
          {sinPase && <CandadoRedondo diametro={24} datos="documento" className="pointer-events-none absolute -left-1.5 -top-2" />}
        </button>
        <p style={{ margin: '-4px 0 0', padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>PDF, foto o captura</p>
        <button type="button" onClick={() => { onClose(); onEscribir() }} data-billetes-escribir className="flex items-center justify-center" style={{ ...BOTON_CLARO, height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
          Escribir los datos
        </button>
        <p style={{ margin: '-4px 0 0', padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>Asiento, embarque, terminal…</p>
      </div>
    </HojaAbajo>
  )
}

/** (X) «¿De quién es cada billete?»: una fila por billete con el nombre del documento y a quién se lo pone la app (▾ para cambiar; «elige» si no acierta). */
export function HojaDeQuienEsCadaBillete({ filas, gente, onChange, onGuardar, onClose }: { filas: { nombreDoc: string | null; personaId: string | null }[]; gente: Persona[]; onChange: (f: never) => void; onGuardar: () => void; onClose: () => void }) {
  const cambiar = (i: number, personaId: string) => (onChange as (f: unknown) => void)(filas.map((f, j) => (j === i ? { ...f, personaId: personaId || null } : f)))
  const sinColocar = filas.filter((f) => !f.personaId).length
  return (
    <HojaAbajo
      titleId="hoja-de-quien-es"
      onClose={onClose}
      capa={120}
      pie={
        <button type="button" onClick={onGuardar} data-quien-es-guardar className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'" }}>
          Guardar
        </button>
      }
    >
      <div data-hoja-de-quien-es>
        <span style={{ font: "700 10px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#8E6820' }}>{filas.length} BILLETES</span>
        <h2 id="hoja-de-quien-es" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-[1.05] text-text">
          ¿De quién es cada billete?
        </h2>
        <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75">{sinColocar > 0 ? `Hay ${sinColocar} ${sinColocar === 1 ? 'nombre que no cuadra' : 'nombres que no cuadran'} con nadie del viaje. Elige quién es.` : 'Revisa a quién va cada uno.'}</p>
        <div className="mt-4 flex flex-col gap-2">
          {filas.map((f, i) => (
            <div key={i} data-quien-es-fila={i} className="flex items-center gap-3 rounded-[16px] px-3.5 py-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.3)' }}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate" style={{ font: "700 15px 'Geist'" }}>{f.nombreDoc ?? 'Sin nombre'}</span>
                <span style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.5)' }}>En el billete</span>
              </span>
              <select value={f.personaId ?? ''} onChange={(e) => cambiar(i, e.target.value)} data-quien-es-select={i} aria-label={`¿De quién es el billete de ${f.nombreDoc ?? 'este nombre'}?`} className="h-10 flex-none rounded-full px-3" style={{ background: f.personaId ? '#FFFDF8' : '#1C2230', color: f.personaId ? '#1C2230' : '#F3D88F', border: '1px solid rgba(181,138,46,.55)', font: "700 14px 'Geist'" }}>
                <option value="">elige</option>
                {gente.map((p) => (
                  <option key={p.id} value={p.id} disabled={filas.some((g, j) => j !== i && g.personaId === p.id)}>
                    {nombreDePila(p) || nombreCompleto(p) || 'Persona'}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => usePersonasStore.getState().abrir()} data-quien-es-anadir className="mt-3 flex h-11 w-full items-center justify-center rounded-[14px]" style={{ border: '1.5px dashed rgba(181,138,46,.6)', background: 'transparent', font: "700 14px 'Geist'", color: '#8E6820' }}>
          + Añadir a alguien
        </button>
        <p className="mt-3 text-center" style={{ font: "400 12.5px 'Geist'", color: 'rgba(28,34,48,.5)' }}>Lo recordamos para la próxima vez</p>
      </div>
    </HojaAbajo>
  )
}
