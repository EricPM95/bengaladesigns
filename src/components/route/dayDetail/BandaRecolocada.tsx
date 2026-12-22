/**
 * (V113g, Design B4) «Tu día se ha recolocado · ganas 55 min»: la banda de DÍAS que sale SOLO con pase, justo después de poner un sitio «solo por fuera». Con su cruz (azul noche) y sin botón:
 * el botón flotante de Reorganizar (el de siempre) es quien puede reordenar el día. Vive en memoria (`useBandaRecolocada`): se va con la cruz o al marcar otra cosa.
 */
import { useBandaRecolocada } from '../../../store/useBandaRecolocada'
import { IconoReorganizar } from '../../reorganizar/IconoReorganizar'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { CruzDeHoja } from '../../ui/CruzDeHoja'

export function BandaRecolocada({ dayId }: { dayId: string }) {
  const { dayId: elDia, minutos, quitar } = useBandaRecolocada()
  if (elDia !== dayId || minutos <= 0) return null
  return (
    <div data-banda-recolocada role="status" className="flex items-center gap-3 rounded-[18px] px-3 py-2.5" style={ESTILO_TARJETA}>
      <IconoReorganizar circulo={34} tam={18} />
      <span className="min-w-0 flex-1 text-[13px] font-semibold leading-snug text-text">Tu día se ha recolocado · ganas {minutos} min</span>
      <CruzDeHoja enLinea onCerrar={quitar} etiqueta="Quitar el aviso" />
    </div>
  )
}
