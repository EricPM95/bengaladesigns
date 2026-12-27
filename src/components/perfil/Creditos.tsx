import '../../../shared/textos/idiomas/es/perfil.creditos.js'
import { t } from '../../../shared/textos/index.js'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CREDITOS } from '../../lib/creditos'

type FotoCommons = { lugar: string; autor: string; licencia: string; enlace?: string; origen?: string }

/**
 * La página «Créditos» (Tanda 6z6d): pantalla completa con [‹ Volver], en pequeño, con lo que hay que citar (`src/lib/creditos.ts`). Se abre desde el final del Perfil; no sale en ninguna otra pantalla.
 */
export function Creditos({ onVolver }: { onVolver: () => void }) {
  // (V93c §6b) Las fotos de lugares de Wikimedia Commons que van guardadas en la app: su licencia pide citar al autor. La lista se baja solo al abrir «Créditos».
  const [commons, setCommons] = useState<FotoCommons[]>([])
  // (V100d) Las demás fotos de fuera que van guardadas (Unsplash y cedidas): tampoco llevan línea bajo la foto, así que su autor sale aquí.
  const [otras, setOtras] = useState<FotoCommons[]>([])
  useEffect(() => {
    let vivo = true
    // (V95a) Las de los Dorados van en su propia lista (la otra la vuelve a escribir su script).
    void Promise.all([import('../../../data/creditos/fotos_commons.json'), import('../../../data/creditos/fotos_dorados.json'), import('../../../data/creditos/fotos_otras.json')]).then(([m, d, o]) => {
      if (!vivo) return
      setCommons([...m.default, ...d.default])
      setOtras(o.default)
    })
    return () => {
      vivo = false
    }
  }, [])
  // Las fotos de Eric no llevan crédito (6z6e; confirmado el 5-dic).
  const deCommons = commons.filter((f) => f.origen !== 'Eric')
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('perfil.creditos.creditos')} className="fixed inset-0 z-[75] flex flex-col bg-marmol text-text">
      <header className="flex h-14 shrink-0 items-center gap-1 pl-2 pr-5 pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={onVolver} className="flex h-11 items-center gap-1 rounded-full pl-2 pr-3 text-[14px] font-medium text-text transition-colors hover:bg-text/[.06]">
          <span aria-hidden="true">‹</span>{' '}{t('perfil.creditos.volver')}
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <h1 className="font-display text-[28px] leading-tight text-text">{t('perfil.creditos.creditos')}</h1>
        <p className="mt-1 text-[12.5px] text-text/60">{t('perfil.creditos.lo_que_nos_prestan_otros')}</p>
        <div className="mt-5 flex flex-col gap-5">
          {CREDITOS.map((credito) => (
            <section key={credito.clave} data-credito={credito.clave}>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-text/55">{credito.titulo}</h2>
              <p className="mt-1.5 text-[12.5px] leading-[1.5] text-text/70">{credito.texto}</p>
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px]">
                {credito.enlaces.map((enlace) => (
                  <a key={enlace.url} href={enlace.url} target="_blank" rel="noreferrer" className="text-text/70 underline underline-offset-2 hover:text-text">
                    {enlace.texto}
                  </a>
                ))}
              </p>
            </section>
          ))}
          {deCommons.length > 0 && (
            <section data-credito="fotos_commons">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-text/55">{t('perfil.creditos.fotos_de_wikimedia_commons')}</h2>
              <p className="mt-1.5 text-[12.5px] leading-[1.5] text-text/70">{t('perfil.creditos.recortadas_y_reducidas_para_la')}</p>
              <ul className="mt-1.5 flex flex-col gap-1 text-[12.5px] leading-[1.45]">
                {deCommons.map((foto) => (
                  <li key={foto.enlace + foto.lugar}>
                    <a href={foto.enlace} target="_blank" rel="noreferrer" className="text-text/70 underline underline-offset-2 hover:text-text">
                      {foto.lugar}: {foto.autor}, {foto.licencia}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {otras.length > 0 && (
            <section data-credito="fotos_otras">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-text/55">{t('perfil.creditos.otras_fotos_de_los_lugares')}</h2>
              <p className="mt-1.5 text-[12.5px] leading-[1.5] text-text/70">{t('perfil.creditos.recortadas_y_reducidas_para_la_2')}</p>
              <ul className="mt-1.5 flex flex-col gap-1 text-[12.5px] leading-[1.45]">
                {otras.map((foto) => (
                  <li key={foto.enlace + foto.lugar}>
                    <a href={foto.enlace} target="_blank" rel="noreferrer" className="text-text/70 underline underline-offset-2 hover:text-text">
                      {foto.lugar}: {foto.autor}, {foto.licencia}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
