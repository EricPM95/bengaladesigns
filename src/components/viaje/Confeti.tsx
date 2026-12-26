/** (V124e §2) El confeti del final de la animación del mapa: cae una vez y se va. No recibe toques. */
const COLORES = ['#C9A24A', '#E9CF8E', '#2196F3', '#FF9800', '#4CAF50', '#9C27B0', '#F44336']

export function Confeti() {
  return (
    <div data-confeti aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <style>{'@keyframes confetiCae{0%{transform:translate(0,-24px) rotate(0);opacity:1}80%{opacity:1}100%{transform:translate(var(--dx),78vh) rotate(var(--giro));opacity:0}}'}</style>
      {Array.from({ length: 56 }, (_, i) => (
        <span
          key={i}
          style={{ position: 'absolute', top: 0, left: `${(i * 37) % 100}%`, width: 7, height: i % 3 ? 12 : 7, borderRadius: i % 3 ? 2 : 4, background: COLORES[i % COLORES.length], ['--dx' as string]: `${((i * 53) % 90) - 45}px`, ['--giro' as string]: `${((i * 97) % 720) - 360}deg`, animation: `confetiCae ${1.1 + ((i * 7) % 6) / 10}s cubic-bezier(.3,.6,.6,1) ${((i * 11) % 30) / 100}s both` }}
        />
      ))}
    </div>
  )
}
