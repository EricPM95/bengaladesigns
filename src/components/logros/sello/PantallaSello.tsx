import { useEffect, useRef, useState, type ReactNode } from 'react'
import { sonar } from '../../../lib/sonidos'
import { ExpGanada } from '../pantallas/perfil/ExpGanada'
import NivelDeViaje from '../momentos/NivelDeViaje'
import { estamparElSello, pedirElSello, type EstadoDelSello } from './estampar'
import { montarSelloPasaporte } from './sello-pasaporte.js'
import { claveDelSello } from './SelloDeDestino'

/** Por delante de la secuencia del final del viaje (las tarjetas pequeñas van en 120: la de la EXP sube por encima de esta pantalla). */
const Z = 9000

/**
 * (V117c §2) «NUEVO SELLO EN TU PASAPORTE»: después del resumen del viaje y antes de «La vuelta al mundo». La animación es la de Motion (`sello-pasaporte.js`, sin tocar sus tiempos), con el sonido de la
 * app en el golpe. Justo después del golpe, NUESTRA tarjeta de la EXP («+75 EXP») y, si sube de nivel o de rango, sus pantallas de siempre; después, [Continuar]. [Saltar] no estampa.
 * Si no toca (no cumple las condiciones, el destino ya tiene sello o no está en el módulo), se quita sola sin verse.
 */
export default function PantallaSello({ tripId, alTerminar }: { tripId: string; alTerminar: () => void }): ReactNode {
  const [datos, setDatos] = useState<(EstadoDelSello & { clave: string }) | null>(null)
  const [golpe, setGolpe] = useState(false)
  const [nivel, setNivel] = useState(false)
  const [conExp, setConExp] = useState(true)
  const caja = useRef<HTMLDivElement | null>(null)
  const fin = useRef(alTerminar)
  fin.current = alTerminar

  useEffect(() => {
    let vivo = true
    void pedirElSello(tripId).then((r) => {
      if (!vivo) return
      const clave = r?.ok && r.toca ? claveDelSello(r.destino) : null
      if (!r || !clave) return fin.current()
      setDatos({ ...r, clave })
    })
    return () => {
      vivo = false
    }
  }, [tripId])

  useEffect(() => {
    if (!datos || !caja.current) return undefined
    const modulo = montarSelloPasaporte(caja.current, {
      ciudad: datos.clave,
      fechaInicio: datos.fecha,
      exp: datos.ganada ?? 0,
      expAntes: datos.antes?.exp_en_nivel ?? 0,
      expMeta: datos.antes?.exp_para_siguiente ?? 1,
      numeroPais: datos.numero_pais ?? 1,
      sonido: false,
      alGolpe: () => {
        void sonar('sello_pasaporte')
        void estamparElSello(tripId, datos.fecha ?? null)
        setGolpe(true)
      },
      alTerminar: () => fin.current(),
      alSaltar: () => fin.current(),
    })
    return () => modulo.destruir()
  }, [datos, tripId])

  if (!datos) return null
  return (
    <>
      <div role="dialog" aria-modal="true" aria-label="Nuevo sello en tu pasaporte" data-pantalla-sello={datos.clave} style={{ position: 'fixed', inset: 0, zIndex: Z }}>
        <div ref={caja} style={{ position: 'absolute', inset: 0 }} />
      </div>
      {golpe && conExp && datos.antes && datos.despues && (
        <ExpGanada
          z={Z + 100}
          ganada={datos.ganada ?? 0}
          antes={datos.antes}
          despues={datos.despues}
          onFin={() => {
            setConExp(false)
            if ((datos.despues?.nivel ?? 0) > (datos.antes?.nivel ?? 0)) setNivel(true)
          }}
        />
      )}
      {nivel && datos.antes && datos.despues && (
        <div style={{ position: 'relative', zIndex: Z + 200 }}>
          <NivelDeViaje tramo={{ antes: datos.antes, despues: datos.despues }} alSeguir={() => setNivel(false)} />
        </div>
      )}
    </>
  )
}
