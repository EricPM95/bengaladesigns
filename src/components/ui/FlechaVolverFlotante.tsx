import { Icono } from './Icono'
import { ESTILO_FLECHA_NOCHE } from './marmol'

/**
 * LA FLECHA DE VOLVER FLOTANTE: el círculo de 44 px en AZUL NOCHE con la flecha dorada (V111a, Design E) que va encima de un mapa o de una pantalla completa (la de la ficha de un sitio; V105c: también el buscador de alojamiento).
 * Quien la usa la coloca con `className` (normalmente `absolute left-4 top-4`).
 */
export function FlechaVolverFlotante({ onClick, className = '', datos }: { onClick: () => void; className?: string; datos?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Volver"
      title="Volver"
      data-flecha-volver={datos}
      style={ESTILO_FLECHA_NOCHE}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition-opacity hover:opacity-90 ${className}`}
    >
      <Icono nombre="flecha" size={18} grosor={2} className="rotate-180" />
    </button>
  )
}
