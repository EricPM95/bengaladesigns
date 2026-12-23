import { abrirPase, usePagoActivo } from '../../lib/pago'
import { accesoLibre, usePaseEstado } from '../../lib/paseEstado'
import { useSyncStore } from '../../store/useSyncStore'
import { Icono } from '../ui/Icono'

/**
 * LA PASTILLA DEL PASE (Tanda 10G; «Piezas/Pase Incluye», P0c y P0d, con los colores de Marca JUTRIP), en la tarjeta de cada destino de RUTA:
 *  - sin el pase (10N8 §2b): fondo azul oscuro con el candado dorado; mientras no se sabe, el hueco en gris claro sin texto (del mismo tamaño);
 *  - con el pase (V18, Design P1): «✓ Pase Roma» en VERDE pastel (el pase de ese destino está comprado); con el cobro apagado (V103c), «✓ Acceso completo».
 * Al tocarla se abre `abrirPase()` (la misma función de todos los candados y de [Ver el Pase Roma]). Con varios destinos, cada tarjeta lleva la suya («Pase Florencia»…): el nombre sale de los datos del tramo.
 * `conPase` solo lo usan las capturas y la prueba (por defecto, la versión que se está viendo, `pagoActivo()`).
 */
export function PastillaPase({ destino, conPase: aMano, grande = false }: { destino: string; conPase?: boolean; /** (V111e, Design W) 40 px de alto, en la tarjeta del destino de RUTA. */ grande?: boolean }) {
  // (Tanda 10N §3) La misma fuente que HOY: el estado del pase que da el servidor (`usePaseEstado`), y `pagoActivo()` ya cuenta el «sin pase» de las pruebas. Así RUTA y HOY dicen lo mismo.
  const pase = usePaseEstado(useSyncStore((s) => s.activeTripId))
  const pagoVivo = usePagoActivo()
  const conPase = aMano ?? (pagoVivo && !(pase.cobro && !pase.conPase))
  // (Tanda 10N4 §1) Mientras no se sabe lo del pase, ni «comprado» ni «bloqueado»: el sitio reservado, sin pintar (así la tarjeta no salta cuando llega la respuesta).
  if (aMano === undefined && pase.sabido === false) return <div data-pastilla-pase="cargando" aria-hidden className={`w-[118px] rounded-full ${grande ? 'h-10' : 'h-[30px]'}`} style={{ background: 'rgba(28,34,48,.08)' }} />
  // (V103c) Con el cobro apagado nadie ha comprado el pase: «✓ Acceso completo», sin nombre de destino.
  const libre = conPase && aMano === undefined && accesoLibre(pase)
  return (
    <button
      type="button"
      onClick={abrirPase}
      data-pastilla-pase={conPase ? 'con' : 'sin'}
      aria-label={libre ? 'Tienes acceso completo' : conPase ? `Tienes el Pase ${destino}` : `Ver el Pase ${destino}`}
      className={`zona-toque flex w-fit items-center gap-1.5 rounded-full ${grande ? 'h-10 pl-3 pr-3.5' : 'h-[30px] pl-2.5 pr-3'}`}
      style={
        conPase
          ? { background: 'linear-gradient(135deg,#E4F5E3,#C4E6C9 60%,#A9D9B3)', color: '#2F6B43', border: '1px solid #8CC59A', boxShadow: '0 6px 14px -8px rgba(47,107,67,.5),inset 0 1px 0 rgba(255,255,255,.7)' }
          : { background: 'var(--azul-noche-degradado)', color: '#F3E2B0', border: '1px solid var(--azul-noche)', boxShadow: grande ? '0 8px 16px -8px rgba(14,21,48,.7)' : undefined }
      }
    >
      <span style={{ display: 'flex', color: conPase ? '#2F6B43' : '#D2B67A' }}>
        <Icono nombre={conPase ? 'hecho' : 'candado'} size={grande ? 15 : 13} grosor={conPase ? 3 : 2} />
      </span>
      <span style={{ font: `700 ${grande ? 14 : 13}px 'Geist'`, letterSpacing: '.005em', whiteSpace: 'nowrap' }}>{libre ? 'Acceso completo' : `Pase ${destino}`}</span>
    </button>
  )
}
