import { InterruptorElegir } from '../../ui/Elegir'

/**
 * (V124g §1; Design «Presupuesto», 1A-1D) «Mi cuenta | Cuenta conjunta / del grupo», arriba del todo de la hoja de un gasto. «Mi cuenta»: lo pago yo y no hay que devolverlo.
 * Solo lo toca quien lo pagó; a los demás, apagado con «Necesitas permiso para editar».
 */
export function InterruptorMiCuenta({ valor, onCambio, nombreComun, bloqueado = false, sinPermiso = false, datos = 'mi-cuenta' }: {
  valor: 'mia' | 'comun'
  onCambio: (v: 'mia' | 'comun') => void
  nombreComun: string
  bloqueado?: boolean
  /** La línea de «Necesitas permiso para editar» (si la hoja no la dice ya). */
  sinPermiso?: boolean
  datos?: string
}) {
  return (
    <div className={`flex flex-col gap-2 ${bloqueado ? 'opacity-60' : ''}`} data-gasto-cuenta>
      <InterruptorElegir
        valor={valor}
        onCambio={(id) => onCambio(id as 'mia' | 'comun')}
        datos={datos}
        etiqueta="Cuenta"
        alto={46}
        deshabilitado={bloqueado}
        opciones={[
          { id: 'mia', texto: 'Mi cuenta', atributos: { 'data-opcion': 'mia' } },
          { id: 'comun', texto: nombreComun, atributos: { 'data-opcion': 'comun' } },
        ]}
      />
      {valor === 'mia' && <span className="text-[13px] text-text/55" data-nadie-te-debe>Nadie te debe nada por esto.</span>}
      {sinPermiso && <span className="text-[13px] text-text/55" data-sin-permiso>Necesitas permiso para editar</span>}
    </div>
  )
}
