import '../../../shared/textos/idiomas/es/perfil.juntar_viaje_host.js'
import { t as tx } from '../../../shared/textos/index.js'
import { dejarlosSeparados, juntarlos, textosDeJuntar, useJuntarUi } from '../../lib/juntarViaje'
import { Hoja, BotonHoja, DosBotonesHoja } from '../ui/Hoja'

/** (V17) La pregunta al unirte a un viaje compartido cuando ya tienes uno propio al mismo destino con días que se pisan. */
export function JuntarViajeHost() {
  const p = useJuntarUi((s) => s.propuesta)
  const ocupado = useJuntarUi((s) => s.ocupado)
  const error = useJuntarUi((s) => s.error)
  if (!p) return null
  const t = textosDeJuntar(p.destino, p.invitador)
  return (
    <Hoja onCerrar={dejarlosSeparados} etiqueta={tx('perfil.juntar_viaje_host.tu_viaje')} titulo={t.titulo} datos="juntar-viaje" z={97}>
      <p data-pregunta-juntar style={{ margin: 0, font: "500 15px/1.4 'Geist'" }}>{t.pregunta}</p>
      <p style={{ margin: 0, font: "400 13.5px/1.4 'Geist'", color: 'rgba(28,34,48,.7)' }}>{tx('perfil.juntar_viaje_host.tus_fotos_y_tus_logros')}</p>
      {error && <span data-error-juntar style={{ font: "500 12.5px 'Geist'", color: 'rgb(var(--accent-red))' }}>{error}</span>}
      <DosBotonesHoja>
        <BotonHoja tipo="principal" onClick={() => void juntarlos()} disabled={ocupado} datos="juntarlos">{ocupado ? tx('perfil.juntar_viaje_host.juntando') : tx('perfil.juntar_viaje_host.juntarlos')}</BotonHoja>
        <BotonHoja tipo="secundario" onClick={dejarlosSeparados} disabled={ocupado} datos="dejarlos-separados">{tx('perfil.juntar_viaje_host.dejarlos_separados')}</BotonHoja>
      </DosBotonesHoja>
    </Hoja>
  )
}
