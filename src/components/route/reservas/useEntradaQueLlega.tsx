import { useEffect, useState, type ReactNode } from 'react'
import { entradaLeidaDe, leerCodigosEnElMovil, leerEntrada, textoDelPdf, type DatosEntradaLeida } from '../../../lib/billeteLeer'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'

const limpio = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const VACIAS = new Set(['entrada', 'entradas', 'visita', 'excursion', 'museo', 'museos', 'the', 'con', 'del', 'para'])
const palabras = (t: string) => limpio(t).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !VACIAS.has(w))

/**
 * (V129q §2) Una entrada o excursión subida en otro sitio: se abre la hoja de ESA entrada ya rellena con lo leído y el archivo puesto, sin gastar otra lectura
 * (la lectura de allí ya trae el sitio, el día y la hora; los códigos se sacan en el móvil, gratis). Si el papel no dice el sitio: «¿De qué entrada es?».
 */
export function useEntradaQueLlega(bloque: 'entrada' | 'excursion', sitios: { nombre: string; abrir: (lectura: DatosEntradaLeida) => void }[]): ReactNode {
  const pendiente = useSubirReservaStore((s) => (s.pendiente?.bloque === bloque ? s.pendiente : null))
  const [preguntar, setPreguntar] = useState<DatosEntradaLeida | null>(null)
  useEffect(() => {
    if (!pendiente || sitios.length === 0) return
    const archivo = useSubirReservaStore.getState().recoger(bloque)
    if (!archivo) return
    const leida = entradaLeidaDe(archivo)
    void (async () => {
      // (V133d §2) Desde una puerta que no lo ha leído (la del vuelo, la del coche…): con pase se lee ahora; sin pase, solo el código y las palabras del PDF, en el móvil.
      const ahora = !leida && estadoDelPaseParaDocumentos() === 'con' ? await leerEntrada(archivo).catch(() => null) : null
      const codigos = (await leerCodigosEnElMovil(archivo).catch(() => null))?.codigos ?? []
      const lectura: DatosEntradaLeida = leida
        ? { fecha: leida.fecha, hora: leida.hora, personas: leida.personas, localizador: leida.localizador, codigo: codigos[0] ?? null, archivoConVarios: codigos.length > 1 ? archivo : null, fuentes: ['servidor'], aviso: null }
        : (ahora ?? { fecha: null, hora: null, personas: null, localizador: null, codigo: codigos[0] ?? null, archivoConVarios: codigos.length > 1 ? archivo : null, fuentes: ['codigo'], aviso: null, original: archivo })
      const suyas = palabras(leida?.sitio ?? (await textoDelPdf(archivo).catch(() => '')))
      const van = suyas.length > 0 ? sitios.filter((s) => palabras(s.nombre).some((w) => suyas.includes(w))) : []
      if (van.length === 1) van[0].abrir(lectura)
      else setPreguntar(lectura)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendiente, sitios.length])
  if (!preguntar) return null
  return (
    <HojaOpciones etiqueta="Tu entrada" titulo={bloque === 'excursion' ? '¿De qué excursión es?' : '¿De qué entrada es?'} onCerrar={() => setPreguntar(null)} datos="de-que-entrada">
      {sitios.map((s) => (
        <OpcionTarjeta key={s.nombre} icono="M6 15l6-6 6 6" titulo={s.nombre} onClick={() => { setPreguntar(null); s.abrir(preguntar) }} />
      ))}
    </HojaOpciones>
  )
}
