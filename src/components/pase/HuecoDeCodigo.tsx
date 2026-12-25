/** (V123b §2) El hueco con la forma del código (ocho casillas) mientras llega: nunca vacío. */
export function HuecoDeCodigo() {
  return (
    <span data-hueco-codigo aria-label="Preparando tu código" role="status" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 7, height: 44 }}>
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} aria-hidden="true" className="animate-pulse motion-reduce:animate-none" style={{ width: 20, height: 30, borderRadius: 6, background: 'rgba(28,34,48,.12)', animationDelay: `${i * 90}ms` }} />
      ))}
    </span>
  )
}
