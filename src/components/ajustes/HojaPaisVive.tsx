import '../../../shared/textos/idiomas/es/perfil.hoja_pais_vive.js'
import { t } from '../../../shared/textos/index.js'
import { useMemo, useState } from 'react'
import { HojaOpciones, OpcionTarjeta } from '../ui/HojaOpciones'
import { CampoDeBusqueda, coincideConBusqueda } from '../ui/CampoDeBusqueda'
import { FlagIcon } from '../ui/FlagIcon'
import { nombreDelPais, paisesOrdenados } from '../../lib/paisVive'

/**
 * (V35B) LA HOJA PARA ELEGIR EL PAÍS DONDE VIVES, en Ajustes. La lista de países en español, cada uno con su bandera; el elegido, marcado; arriba «Prefiero no decirlo» (lo quita). Tocar uno lo pone y cierra.
 * Es opcional: sirve para saber desde dónde viaja la gente; nunca se enseña a nadie.
 * (V70, 1b) Debajo del título, el buscador de «Dónde has estado» (`CampoDeBusqueda`): sin tildes ni mayúsculas, por el nombre del país; sin resultados, No encontramos nada con "…".
 */
export function HojaPaisVive({ actual, onElegir, onCerrar, z = 90 }: { actual: string | null; onElegir: (iso: string | null) => void; onCerrar: () => void; z?: number }) {
  const [q, setQ] = useState('')
  const paises = useMemo(() => paisesOrdenados(null).filter((p) => coincideConBusqueda([nombreDelPais(p)], q)), [q])
  return (
    <HojaOpciones etiqueta={t('perfil.hoja_pais_vive.pais_donde_vives')} titulo={t('perfil.hoja_pais_vive.en_que_pais_vives')} onCerrar={onCerrar} z={z} datos="pais-vive" cabecera={<CampoDeBusqueda valor={q} onCambio={setQ} placeholder={t('perfil.hoja_pais_vive.busca_un_pais')} datos="pais-vive" />}>
      {q.trim() === '' && <OpcionTarjeta tono="gris" titulo={t('perfil.hoja_pais_vive.prefiero_no_decirlo')} elegida={actual === null} datos="pais-ninguno" onClick={() => onElegir(null)} />}
      {paises.length === 0 && <span data-busqueda-vacia="1" className="px-1 py-3 text-[14.5px] font-medium leading-[1.4]">{t('perfil.hoja_pais_vive.no_encontramos_nada_con', { dato: q.trim() })}</span>}
      {paises.map((p) => (
        <OpcionTarjeta
          key={p}
          tono="arena"
          icono={
            <span className="flex items-center justify-center overflow-hidden" style={{ width: 30, height: 22, fontSize: 30, borderRadius: 3 }}>
              <FlagIcon countryCode={p.toLowerCase()} className="!block !h-full !w-full !rounded-none" />
            </span>
          }
          titulo={nombreDelPais(p)}
          elegida={p === actual}
          datos={`pais-${p}`}
          onClick={() => onElegir(p)}
        />
      ))}
    </HojaOpciones>
  )
}
