/** (V129n) «Pagó ALI»: la etiqueta verde de una línea del presupuesto que pagó alguien para varios. */
export function EtiquetaPago({ texto }: { texto: string }) {
  return (
    <span data-linea-pago className="flex-none rounded-full px-2 py-0.5 text-[10.5px] font-bold" style={{ background: 'oklch(0.95 0.035 150)', color: 'oklch(0.42 0.1 150)', border: '1px solid oklch(0.85 0.06 150)' }}>
      {texto}
    </span>
  )
}
