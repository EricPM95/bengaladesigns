import { useState } from 'react'
import { useMiPerfil } from '../../store/useMiPerfil'
import { usePedirNombre } from '../../store/usePedirNombre'
import { BotonHoja, DosBotonesHoja, Hoja } from '../ui/Hoja'
import { avisarFallo } from '../../lib/avisoDeFallo'

/**
 * «¿CÓMO TE LLAMAS?» (cuentas parte 3B, punto 5; sin pantalla de Design, hecha con las piezas de las hojas de siempre). Se pide una sola vez, cuando hace falta (al compartir un viaje, al unirse a
 * uno o a un pase), a quien entró con el email y no tiene nombre. [Seguir] lo guarda; «Ahora no» lo deja como está. Con las dos se cierra y no se vuelve a preguntar.
 */
export function HojaComoTeLlamas() {
  const cerrar = usePedirNombre((s) => s.cerrar)
  const cambiarNombre = useMiPerfil((s) => s.cambiarNombre)
  const [texto, setTexto] = useState('')
  // (V99) Se cierra en el toque; el nombre se guarda por detrás.
  const seguir = () => {
    if (!texto.trim()) return
    cerrar()
    void cambiarNombre(texto).then((e) => e && avisarFallo(e))
  }

  return (
    <Hoja onCerrar={cerrar} titulo="¿Cómo te llamas?" datos="como-te-llamas" z={97}>
      <p className="m-0 text-[14px] leading-snug text-text/70">Así te verán las personas de tus viajes.</p>
      <input
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') seguir()
        }}
        placeholder="Tu nombre"
        maxLength={40}
        autoComplete="given-name"
        aria-label="Tu nombre"
        data-nombre-campo
        className="h-[52px] rounded-[14px] border-[1.5px] border-text/20 bg-white px-3.5 text-[16px] outline-none"
      />
      <DosBotonesHoja>
        <BotonHoja tipo="oscuro" disabled={!texto.trim()} onClick={seguir} datos="nombre-seguir">
          Seguir
        </BotonHoja>
        <BotonHoja tipo="secundario" onClick={cerrar} datos="nombre-ahora-no">
          Ahora no
        </BotonHoja>
      </DosBotonesHoja>
    </Hoja>
  )
}
