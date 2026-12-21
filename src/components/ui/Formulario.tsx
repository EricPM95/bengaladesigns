import type { ReactNode } from 'react'
import { CirculoMarmol } from './marmol'
import { Icono } from './Icono'
import type { NombreIcono } from '../../lib/iconos'

/**
 * (V111c, «Mármol y oro», Design R) LAS PIEZAS COMUNES DE TODO FORMULARIO (vuelo, tren, autobús, ferry, coche, alojamiento, entrada, excursión, «otra», compartir viaje…):
 *   · `CabeceraDeFormulario` ... el círculo de mármol con el icono del tipo, la etiqueta pequeña en dorado («AÑADIR UNA RESERVA») y el título grande («Tren»).
 *   · `AyudaDeGuardar` ......... «Rellena lo marcado con * para guardar», debajo del botón dorado mientras falte algo. Se va en cuanto el botón se activa.
 * Los campos blancos son la clase `campo-marmol` (`src/index.css`); el día elegido, azul noche con la fecha en dorado (`var(--azul-noche-degradado)`); el botón de guardar, `BOTON_ORO` (apagado mientras falte algo).
 * Los asteriscos y el «· opcional» son de `MarcaDeCampo.tsx`. Un formulario nuevo usa estas piezas; nunca otra cabecera ni otra frase de ayuda.
 */
export const TEXTO_DE_AYUDA_DE_GUARDAR = 'Rellena lo marcado con * para guardar'

export function CabeceraDeFormulario({ icono, kicker, titulo, id, datos, tamano = 25, children }: { icono: NombreIcono; kicker: string; titulo: ReactNode; /** El id del título (para los lectores de pantalla y para `aria-labelledby`). */ id?: string; /** `data-*` del título, para las pruebas. */ datos?: Record<string, string>; tamano?: number; /** Algo bajo el título (la fecha de «Casi lista»…). */ children?: ReactNode }) {
  return (
    <div data-cabecera-de-formulario className="flex items-center gap-3 pr-12">
      <CirculoMarmol lado={48} datos="formulario">
        <Icono nombre={icono} size={22} />
      </CirculoMarmol>
      <div className="flex min-w-0 flex-col gap-1">
        <p data-formulario-kicker className="m-0 uppercase" style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#B58A2E' }}>
          {kicker}
        </p>
        <h2 data-titulo-de-hoja="1" id={id} className="titulo-de-hoja m-0 leading-[1.05] text-text" style={{ fontSize: tamano }} {...datos}>
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  )
}

export function AyudaDeGuardar({ falta }: { falta: boolean }) {
  if (!falta) return null
  return (
    <p data-ayuda-de-guardar className="m-0 mt-2 text-center text-[13px] font-medium leading-[1.3] text-text/55">
      {TEXTO_DE_AYUDA_DE_GUARDAR}
    </p>
  )
}
