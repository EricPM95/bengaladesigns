/**
 * (V92 §0; Design «Dashboard», «La vuelta al mundo» y «Logro Vuelta Mundo») LAS 9 MEDALLAS DE «LA VUELTA AL MUNDO», las de Design: la pieza «Medalla Destino» con el globo, una etapa por meta
 * (1.000 → 1 · 5.000 → 2 · 10.000 → 3 · 20.000 → 4 · 40.075 → 5 · «Vuelta y media» 60.113 → 6 · «Dos vueltas» 80.150 → 7 · «Tres vueltas» 120.225 → 8 · «De la Tierra a la Luna» 384.400 → 10, la etapa más alta),
 * y con el metal LILA pasada la primera vuelta (de la 6.ª a la 9.ª). Sustituyen a las provisionales de la V90 (que ponían la etapa 9 a la Luna). Una sola tabla: la usan la medalla de la pantalla, la de «Todos mis logros» y la de la vuelta del viaje.
 */
export const ETAPA_DE_LA_META = [1, 2, 3, 4, 5, 6, 7, 8, 10] as const
/** La etapa de la meta número `n` (1 a 9) y su metal; `n` fuera de rango se ajusta. */
export const etapaDeLaMetaN = (n: number): number => ETAPA_DE_LA_META[Math.min(ETAPA_DE_LA_META.length, Math.max(1, Math.round(n))) - 1]!
export const metalDeLaMetaN = (n: number): '' | 'lila' => (n > 5 ? 'lila' : '')
