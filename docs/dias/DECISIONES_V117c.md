# V117c · Qué es gratis y qué es del pase · decisiones

## Qué he decidido yo (míralo)
1. **Lo marcado sin pase ahora se guarda** (en `logro_hechos`, con el motivo `sin_pase`). No hace falta migración. Para todo lo del pase es como si no estuviera; solo cuenta para el sello, los km, los países pintados y los logros guardados 30 días.
2. **Los 25 EXP por cada 1.000 km van con ida y vuelta** (Barcelona–Roma, unos 1.720 km, son 50, como tu ejemplo). «La vuelta al mundo» sigue contando solo las idas (V110d).
3. **El día de prueba** da lo de HOY como antes, pero los logros de viajero de ese viaje se guardan hasta que haya pase (los tienes en la lista de «solo pase»).
4. **Sellos fijos por destino:** Roma redondo y azul; Madrid redondo granate; Lanzarote ovalado en lava con el volcán; Tenerife rectangular azul. Un destino que no esté en el módulo sigue con el sello de antes y no tiene pantalla «Nuevo sello».
5. **El módulo de Motion** (`src/components/logros/sello/sello-pasaporte.js`) es el suyo con tres cambios: Roma redondo y azul, aviso en el golpe (`alGolpe`, para poner el sonido de la app) y escondidas su «+EXP» y su barra. Los tiempos no se tocan. Los dos zips eran idénticos.
6. **Los sellos ya estampados antes** dan sus 75 EXP al calcular (una vez por destino).
7. **Los contadores de «Mi colección»** (países, destinos) siguen siendo de lo ganado con pase. El mapa del pasaporte y su cabecera sí cuentan lo pisado sin pase.
8. **[Saltar]** no estampa: el hueco queda en «Estampar» en el pasaporte.
9. **Las fotos de la galería sin pase** se mandan también (unos 300 bytes cada una) para que cuenten para el sello.
10. **El plazo de 30 días es para cumplir** (las fotos solo se pueden subir dentro de él). Quien ya cumplió puede estampar más tarde desde el pasaporte.
11. He puesto al día la lista blanca de `pruebaV37_textos` con los textos nuevos del sello del pasaporte.

## Texto para CLAUDE.md (lo junta el coordinador)

## V117c (Eric, 23-dic): qué es gratis y qué es del pase al acabar un viaje
- **Gratis (con cuenta):** el sello del pasaporte y el país pintado; los km de la vuelta al mundo. **Del pase:** HOY, las recompensas del destino, los logros de viajero y su EXP.
- **EXP sin pase, solo esto** (números en `data/logros/exp.json`): viaje acabado 100, 25 por cada 1.000 km de ida y vuelta (mínimo 25), sello 75. Con pase, eso y todo lo demás.
- **Lo marcado sin pase se guarda como hecho `motivo: 'sin_pase'`** (`server/logros/sello.js` › `esSinPase`). `cargar` lo separa en `c.sinPase`: **un cálculo nuevo de logros usa `c.hechos`** (nunca lo de sin pase), salvo lo gratis.
- **Logros de viajero sin pase:** `calcularCon` no los concede (`soloConPase`); se sueltan con `POST /api/logros/soltar-guardados` si se compra el pase en 30 días.
- **El sello es UNO por destino y para siempre**, con forma y tinta fijas (`sello-pasaporte.js` › `MAPAS`; un destino nuevo se añade ahí). Se pinta SIEMPRE con `SelloDeDestino`. El resumen del viaje ya no estampa: se estampa en «Nuevo sello en tu pasaporte» o con «Estampar» en el pasaporte; el servidor da los 75 EXP una sola vez.
