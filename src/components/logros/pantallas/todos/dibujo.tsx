import type { ReactNode } from 'react'
import { Chapa, Emblema, Insignia, MedallaDeSiete, Sello, type GradoDeSello } from '../../dibujos'
import { EscudoDorado } from '../../dorados/Escudo'
import type { FilaDeViajero, ItemGanado } from './api'

/** El dibujo de una cosa ganada, con los dibujos que ya hay (`dibujos/`): ninguno se redibuja aquí. */
/** `vivo` (V96e): en la ficha en grande, lo que Design dibuja con movimiento se mueve (el emblema brilla, el logro de viajero se anima); con «reducir movimiento», quieto. Los exclusivos se mueven siempre. */
export function DibujoDeItem({ item, tam, apagado = false, vivo = false, lista = false }: { item: ItemGanado; tam: number; apagado?: boolean; vivo?: boolean; lista?: boolean }): ReactNode {
  switch (item.tipo) {
    case 'sello':
      return <Sello id={item.sello ?? 'roma'} grado={(item.grado ?? 'bronce') as GradoDeSello} tam={tam} apagado={apagado} animado={false} />
    case 'coleccion':
      return <Insignia coleccion={item.coleccion ?? ''} completa tam={tam} />
    case 'sitio_unico':
      return <Emblema id={item.emblema ?? ''} tam={tam} animado={vivo} />
    case 'emblema':
      // Solo se dibujan los emblemas ya encontrados (el servidor no manda los demás).
      return <Emblema id={item.emblema ?? ''} tam={tam} animado={vivo} fecha={item.fecha} />
    case 'dorado':
      return <EscudoDorado dibujo={item.dibujo} tam={Math.round(tam * 0.9)} />
    case 'maravilla':
      return <MedallaDeSiete encendidas={[item.maravilla ?? '']} tam={tam} />
    case 'viajero':
    case 'exclusivo':
      return <Chapa logro={item.def ?? ''} escalon={item.escalon === '' ? null : item.escalon} tam={tam} bloqueado={apagado} ciudad={item.lugar?.split(',')[0]} destino={item.destino ?? undefined} numero={item.numero} de={item.de} animada={vivo} {...(lista ? { circulo: true } : { igual: true })} />
  }
}

/** (V97e) `lista`: solo en las filas de «Todos mis logros» el círculo mide `CIRCULO_IGUAL`; en cualquier otro sitio (ficha, vitrina), como antes de la V97d. */
/** La chapa de una fila de logro de viajero: la del escalón más alto que tiene (o la primera, en gris, si aún no tiene ninguno). */
export function ChapaDeFila({ fila, tam, lista = false }: { fila: FilaDeViajero; tam: number; lista?: boolean }): ReactNode {
  const progreso = fila.id === 'cuatro_estaciones' || fila.id === 'doce_meses' ? (fila.progreso ?? (fila.id === 'doce_meses' ? '' : 0)) : undefined
  return <Chapa logro={fila.id} escalon={fila.escalon} tam={tam} bloqueado={!fila.ganado} progreso={progreso} {...(lista ? { circulo: true } : { igual: true })} />
}

/** La caja que da el alto verdadero de un dibujo (las medallas de las 7 maravillas son más altas que anchas). */
export const ALTO_MEDALLA = 1.18
