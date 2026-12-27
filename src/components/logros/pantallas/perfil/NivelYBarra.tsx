import '../../../../../shared/textos/idiomas/es/perfil.exp.js'
import '../../../../../shared/textos/idiomas/es/perfil.nivel_ybarra.js'
import { t } from '../../../../../shared/textos/index.js'
import type { ReactNode } from 'react'
import type { ExpDelPerfil } from './api'
import { miles } from './util'

/**
 * LA BARRA DE NIVEL Y EXP del Perfil («Experiencia · modo perfil» de Design): la EXP total en grande, lo que lleva dentro del nivel («720 / 900») y la barra. Debajo, lo que falta.
 * Todos los números salen de `exp` (lo que manda el servidor: data/logros/exp.json, nunca baja); aquí no hay ninguno escrito a mano.
 */
export function NivelYBarra({ exp }: { exp: ExpDelPerfil }): ReactNode {
  const pct = exp.exp_para_siguiente > 0 ? Math.max(0, Math.min(100, (exp.exp_en_nivel / exp.exp_para_siguiente) * 100)) : 0
  return (
    <div data-nivel-y-barra style={{ borderRadius: 22, background: '#1C2230', color: '#FFFDF8', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span data-exp-total style={{ font: "400 26px/1 'Instrument Serif',serif" }}>
          {t('perfil.exp.total', { exp: miles(exp.exp) })}
        </span>
        <span style={{ font: "500 11.5px 'Geist Mono',monospace", color: '#F3D59A' }}>
          {miles(exp.exp_en_nivel)} / {miles(exp.exp_para_siguiente)}
        </span>
      </span>
      <span role="progressbar" aria-valuemin={0} aria-valuemax={exp.exp_para_siguiente} aria-valuenow={exp.exp_en_nivel} style={{ height: 8, borderRadius: 8, background: 'rgba(255,253,248,.15)', overflow: 'hidden' }}>
        <span style={{ display: 'block', width: `${pct}%`, height: '100%', borderRadius: 8, background: 'linear-gradient(90deg,#E3B13F,#FFF1B8)' }} />
      </span>
      <span style={{ font: "400 12px 'Geist'", color: 'rgba(255,253,248,.65)' }}>{exp.maximo ? t('perfil.nivel_ybarra.te_faltan_exp_para_la', { falta: miles(exp.falta) }) : t('perfil.nivel_ybarra.te_faltan_exp_para_el', { falta: miles(exp.falta), dato: exp.nivel + 1 })}</span>
    </div>
  )
}

/**
 * LA EXP EN PEQUEÑO, DEBAJO DE LA CABECERA (Tanda 10N5, apartado 4, `Piezas/Perfil Orden`): una barra fina de 6 px y debajo (P2b, 5) «0 de 500 EXP para el nivel 2» y «Te faltan 500 EXP · 0 EXP en total» (antes «0 / 500»: no se sabía si era el total o lo del nivel).
 * Sustituye a la tarjeta oscura grande de antes (la EXP total, el sorteo y la vitrina siguen donde estaban). Los números salen del servidor, como siempre.
 */
export function ExpEnPequeno({ exp }: { exp: ExpDelPerfil }): ReactNode {
  const pct = exp.exp_para_siguiente > 0 ? Math.max(0, Math.min(100, (exp.exp_en_nivel / exp.exp_para_siguiente) * 100)) : 0
  return (
    <div data-exp-pequena style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <span role="progressbar" aria-valuemin={0} aria-valuemax={exp.exp_para_siguiente} aria-valuenow={exp.exp_en_nivel} style={{ display: 'block', height: 9, borderRadius: 5, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
        <span style={{ display: 'block', height: '100%', width: `${pct}%`, borderRadius: 5, background: 'linear-gradient(90deg,#C99A44,#F3D88F)' }} />
      </span>
      {/* (P2b, 5) Claro: lo que lleva DENTRO del nivel y lo que cuesta, con a dónde va («330 de 500 EXP para el nivel 2»); debajo, lo que falta y la EXP total (así no se confunde el total con lo del nivel). */}
      <span data-exp-linea style={{ display: 'flex', flexDirection: 'column', gap: 2, font: "500 12px 'Geist'", color: 'rgba(28,34,48,.65)' }}>
        <span data-exp-numeros style={{ color: '#1C2230', fontWeight: 700, font: "700 13.5px 'Geist'" }}>
          {t('perfil.nivel_ybarra.de_exp', { lleva: miles(exp.exp_en_nivel), total: miles(exp.exp_para_siguiente) })}{' '}{exp.maximo ? t('perfil.nivel_ybarra.para_la_siguiente_estrella') : t('perfil.nivel_ybarra.para_el_nivel', { dato: exp.nivel + 1 })}
        </span>
        <span data-exp-falta style={{ color: '#6F4E37', fontWeight: 600 }}>
          {t('perfil.nivel_ybarra.te_faltan', { exp: miles(exp.falta) })} <span data-exp-total-linea>{t('perfil.nivel_ybarra.en_total', { exp: miles(exp.exp) })}</span>
        </span>
      </span>
    </div>
  )
}
