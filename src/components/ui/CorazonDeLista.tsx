import { Icono } from './Icono'
import { BOTON_CLARO } from './botonesOro'
import { conMiles } from '../../lib/recomendaciones'
import { useMeGusta } from '../../lib/useMeGusta'

/**
 * (V104e §1; Design «Cafes y heladerias» A y B) EL CORAZÓN DE LAS LISTAS DE SITIOS: «Cafés y heladerías», «Comer cerca de ti», «Ideas para esta noche»… El corazón con su número SIEMPRE (no solo desde 20, como en EXPLORAR);
 * con 0, el corazón vacío y sin número. Es solo para MIRAR (la fila entera es un enlace: dar «me gusta» se hace en la ficha, en EXPLORAR y en HOY). Lee la cuenta única de siempre (`useMeGusta`).
 * Consultas a Supabase: ninguna nueva. La cuenta sale de la copia que ya baja `useMeGustaStore.cargar` (una vez por destino y sesión: el catálogo del destino y `place_likes`, unos pocos KB); aquí solo se lee.
 */
export function CorazonDeLista({ destino, nombre, className = '' }: { destino: string | null | undefined; nombre: string; className?: string }) {
  const { enCatalogo, total, marcado } = useMeGusta(destino, nombre)
  const cifra = enCatalogo && total > 0 ? total : null
  return (
    <span data-corazon-lista data-corazon-numero={cifra ?? 0} data-corazon-marcado={marcado ? '1' : undefined} role="img" aria-label={cifra ? `${conMiles(cifra)} me gusta${marcado ? ', incluido el tuyo' : ''}` : 'Sin me gusta todavía'} className={`flex w-10 flex-none flex-col items-center gap-px ${className}`} style={{ color: '#C2325A', opacity: marcado || cifra ? 1 : 0.7 }}>
      <Icono nombre="gusta" size={17} grosor={2} relleno={marcado} />
      {cifra !== null && (
        <b data-corazon-cifra className="text-[11.5px] font-bold leading-none tabular-nums">
          {conMiles(cifra)}
        </b>
      )}
    </span>
  )
}

/** (V104e §1) «Buscar más en Google Maps ›» al final de una lista: tras una línea fina, un botón claro sin círculo dorado (no es una tarjeta más). Abre el mapa fuera de la app. */
export function BuscarMasEnGoogleMaps({ href, datos = 'buscar-mas-maps', onClick }: { href: string; datos?: string; onClick?: () => void }) {
  return (
    <>
      <span aria-hidden="true" data-lista-linea style={{ height: 1, background: 'rgba(28,34,48,.12)', margin: '4px 0 2px', flex: 'none' }} />
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} data-buscar-mas-maps={datos} className="flex h-12 w-full flex-none items-center justify-center gap-1.5 rounded-2xl text-[14px] font-bold no-underline" style={BOTON_CLARO}>
        Buscar más en Google Maps
        <span aria-hidden="true" className="text-[17px] leading-none" style={{ color: '#8E6820' }}>›</span>
      </a>
    </>
  )
}
