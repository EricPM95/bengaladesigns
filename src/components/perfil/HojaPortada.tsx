import '../../../shared/textos/idiomas/es/perfil.hoja_portada.js'
import { t } from '../../../shared/textos/index.js'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImagenConFundido } from '../ui/ImagenConFundido'
import { urlParaMostrar, type FotoViaje } from '../../lib/fotosViaje'
import { fotosParaPortada, subirPortadaDeGaleria } from '../../lib/portadaViaje'
import { usePortadas } from '../../store/usePortadas'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'

/**
 * CAMBIAR LA PORTADA DE UN VIAJE (Tanda 10N3, §3b.6; con el formato de tarjetas de las opciones desde la 10N4 §3): una hoja con tres cosas: una foto de SUS FOTOS DEL VIAJE (las de sus paradas), una de su GALERÍA, o volver a la foto del destino.
 * Lo elegido se guarda en `usePortadas` (la cuenta y este móvil) y la tarjeta lo muestra al momento.
 */
export function HojaPortada({ tripId, destino, onCerrar }: { tripId: string; destino: string; onCerrar: () => void }): ReactNode {
  const elegir = usePortadas((s) => s.elegir)
  const actual = usePortadas((s) => s.porViaje[tripId])
  const [fotos, setFotos] = useState<FotoViaje[] | null>(null)
  const [viendoFotos, setViendoFotos] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const galeria = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let vivo = true
    void fotosParaPortada(tripId).then((l) => vivo && setFotos(l))
    return () => {
      vivo = false
    }
  }, [tripId])

  // (V99) La tarjeta cambia y la hoja se cierra en el toque; se guarda por detrás (siempre queda en el móvil).
  const poner = (portada: Parameters<typeof elegir>[1]) => {
    void elegir(tripId, portada)
    onCerrar()
  }
  const alElegirArchivo = async (archivo: File | undefined) => {
    if (!archivo) return
    setOcupado(true)
    setError(null)
    const r = await subirPortadaDeGaleria(tripId, archivo)
    setOcupado(false)
    if (r.portada) poner(r.portada)
    else setError(r.error)
  }

  return (
    <HojaOpciones onCerrar={onCerrar} titulo={t('perfil.hoja_portada.cambiar_portada')} etiqueta={destino} datos="cambiar-portada" z={94}>
      <OpcionTarjeta tono="azul" icono={ICONOS_OPCION.camara} titulo={t('perfil.hoja_portada.una_foto_de_tu_viaje')} linea={t('perfil.hoja_portada.de_las_fotos_de_tus')} flecha={!viendoFotos} deshabilitada={ocupado} onClick={() => setViendoFotos((v) => !v)} atributos={{ 'data-portada-viaje-fotos': '' }} />
      {viendoFotos &&
        (fotos === null ? (
          <p className="m-0 px-1 text-[13px] text-text/60">{t('perfil.hoja_portada.buscando_tus_fotos')}</p>
        ) : fotos.length === 0 ? (
          <p className="m-0 px-1 text-[13px] text-text/60" data-portada-sin-fotos>
            {t('perfil.hoja_portada.aun_no_tienes_fotos_de')}
          </p>
        ) : (
          <ul className="m-0 grid list-none grid-cols-3 gap-1.5 p-0" data-portada-cuadricula>
            {fotos.map((f) => (
              <li key={f.id}>
                <button type="button" data-portada-foto={f.id} aria-label={f.stopName ? t('perfil.hoja_portada.usar_la_foto_de', { stopName: f.stopName }) : t('perfil.hoja_portada.usar_esta_foto')} onClick={() => poner({ f: 'viaje', id: f.id, ruta: f.storagePath })} className="block aspect-square w-full overflow-hidden rounded-xl bg-bg-hover">
                  {urlParaMostrar(f) && <span className="relative block h-full w-full"><ImagenConFundido src={urlParaMostrar(f)} loading="lazy" fondo="transparent" /></span>}
                </button>
              </li>
            ))}
          </ul>
        ))}
      <OpcionTarjeta tono="salvia" icono={ICONOS_OPCION.galeria} titulo={ocupado ? t('perfil.hoja_portada.subiendo_la_foto') : t('perfil.hoja_portada.una_foto_de_mi_galeria')} linea={t('perfil.hoja_portada.elige_una_del_movil')} deshabilitada={ocupado} onClick={() => galeria.current?.click()} atributos={{ 'data-portada-galeria': '' }} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => void alElegirArchivo(e.target.files?.[0])} />
      <OpcionTarjeta tono="gris" icono={ICONOS_OPCION.volver} titulo={t('perfil.hoja_portada.volver_a_la_del_destino')} linea={actual?.f === 'destino' ? t('perfil.hoja_portada.ya_tienes_la_del_destino') : t('perfil.hoja_portada.la_foto_de_siempre_del')} deshabilitada={ocupado || actual?.f === 'destino'} onClick={() => poner({ f: 'destino' })} atributos={{ 'data-portada-destino': '' }} />
      {error && (
        <p role="alert" className="m-0 text-[13px]" style={{ color: 'rgb(var(--accent-red))' }}>
          {error}
        </p>
      )}
    </HojaOpciones>
  )
}
