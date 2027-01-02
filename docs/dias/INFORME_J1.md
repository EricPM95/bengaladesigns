# INFORME J1 — JUBOOK: investigación y plan (2-ene-2027)

## En 10 líneas
1. **Qué lo haría único:** el libro sale hecho solo con tu ruta, tus fotos en cada sitio, los textos de cada lugar, tus logros y tu sello.
2. En los productos revisados, nadie anuncia textos propios de cada sitio, logros ni sello ganado dentro del libro.
3. El mapa y el «libro automático» **no** son novedad: Polarsteps y FindPenguins ya lo hacen.
4. **Quién lo imprimiría:** Peecho; Lulu de reserva; Gelato por mirar. Tapa dura 48 páginas a España o México: 24,46 € (calculadora de Peecho).
5. **Dónde:** dentro de Jutrip. El libro impreso se cobra fuera de la compra de Apple/Google.
6. **Precio que propongo:** 44,90 € con envío (quedan entre 11 y 17 € según el IVA, sin confirmar).
7. **Cómo empezar:** un PDF de prueba, imprimirlo y tocarlo. Antes de programar el editor.
8. **Tres frenos:** Mapbox no deja imprimir sus mapas sin comprar el derecho; hay fotos de la app sin autor; en grupo, cada uno solo puede ver sus fotos.
9. **Ojo, ya pasa hoy sin libro:** el tiempo sale de la dirección gratis de Open-Meteo, que es solo para uso no comercial.
10. Nada está programado ni comprado.

## Paso por paso
| Punto | Hecho | No hecho y por qué |
|---|---|---|
| 1. Lo que tenemos | [1_LO_QUE_TENEMOS.md](../jubook/1_LO_QUE_TENEMOS.md): tablas de fotos, ruta, logros, textos, lo que ya existe del libro y lo que falta | Mirado solo en el código; no en la base de datos real (no se toca) |
| 2. Competencia | [2_COMPETENCIA.md](../jubook/2_COMPETENCIA.md): 11 productos con enlaces y lo que nadie hace | Varios envíos y precios solo se ven al pagar; algunas páginas no abrieron y van marcadas «buscador»; las opiniones son de resúmenes del buscador |
| 3. Impresión | [3_IMPRESION.md](../jubook/3_IMPRESION.md): empresas, precios de Peecho y Lulu para 24, 48 y 100 páginas, archivo, API y recomendación | Precios de Gelato, Prodigi (dura) y Cloudprinter sin confirmar (no nos registramos). Aduanas de Latinoamérica sin cifras |
| 4. Cómo hacerlo | [4_COMO_HACERLO.md](../jubook/4_COMO_HACERLO.md): editores, dentro o aparte, normas de pago, lo ambicioso y costes | Costes mensuales son estimaciones sin medir. No es asesoramiento legal |
| 5. Plan | [5_PLAN.md](../jubook/5_PLAN.md): primera versión, 17 pantallas para Design, tandas J2-J10 y 11 preguntas con propuesta | Sin diseñar pantallas (no se pedía) |

## Cómo se ha trabajado
- Copia aparte `_wt_jubook`, rama `j1-jubook`; solo documentos en `docs/`. Nada de `src/`, `server/`, `shared/`, `data/` ni `scripts/`.
- Sin servidores, Vite, pruebas, instalaciones, compras ni registros. No se abrió ningún `.env`. Supabase sin tocar.
- Tres investigaciones las hicieron agentes (como mucho 2 a la vez). **Los enlaces y precios de fuera no los he comprobado uno a uno yo.**
- **Diferencia con lo pedido:** se pidió no arrancar Chrome de prueba y no se arrancó; para leer las calculadoras de precios de Peecho y Lulu se usó el navegador integrado de la app (rechazando las cookies), sin crear cuentas ni pedidos.
- Una página de Supabase sobre límites de archivos llevaba texto pensado para dar órdenes a asistentes (leer una página de comentarios y preguntar si enviar un informe). No se siguió.
