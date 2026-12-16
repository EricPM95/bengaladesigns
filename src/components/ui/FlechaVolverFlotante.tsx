import { Icono } from './Icono'

/**
 * LA FLECHA DE VOLVER FLOTANTE: el círculo de 44 px con su aro dorado que va encima de un mapa o de una pantalla completa (la de la ficha de un sitio; V105c: también el buscador de alojamiento).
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
      className={`flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-accent bg-bg-card text-text shadow-[0_8px_18px_-10px_rgba(28,34,48,.5)] transition-colors hover:bg-bg-hover ${className}`}
    >
      <Icono nombre="flecha" size={18} grosor={2} className="rotate-180" />
    </button>
  )
}
