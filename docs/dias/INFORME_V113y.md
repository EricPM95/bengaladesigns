# Informe V113y (22-dic) — arreglos del repaso, modo rápido

Modo rápido: solo `tsc`, `npm run build` y las pruebas de lo tocado; **sin capturas** y sin batería completa.

## Qué se ha hecho
0. **Respuesta de Eric (punto 0):** de los fallos de la batería, eran de la APP: la hoja de ubicación de la V113w que se colaba encima de la hoja del Visto (V86f; ahora espera) y, por el mismo motivo, el H6 «sin título» de Lanzarote (V84; pasa 74/0). Eran de la PRUEBA (puestas al día): V111k, V37_textos («Un sello por cada sitio que visitas» es del pasaporte), V113f, V113o, V113i y las de la pregunta quitada.
1. **Borrar un viaje:** sin «Viaje eliminado» ni «Has salido del viaje» al acabar bien; el error sigue saliendo solo si falla.
2. **Tarjeta del viaje (Perfil):** cifras que se adaptan al ancho, álbum de 2 fotos sin flechita, crédito de la foto dentro de la imagen. **No visto en pantalla** (modo rápido).
3. **Cerrado sin otro día → se quita** (motor + aviso + estado `quitado`); en «la hago yo» solo avisa. Roma y Lanzarote.
4. **«Ya las tienes»:** [Añadir entrada] sin icono, mismo alto que [Subir entrada], candado a la derecha.
5. **Fuera «Listo para crear».** 6. **Fuera «¿Con quién sueles viajar?»** (el panel lo saca del viaje). 10. **«¿Ya tienes alguna entrada?» al instante** (archivo estático + sin «Ninguna todavía» vacío).
- Punto B: V37_textos, V111k, V86f, V84 a 0 fallos (ver tabla).

## Qué necesita Eric
- **Migración: ninguna.** (La de la V113t ya está aplicada.)
- Mirar en el móvil (360 y 390 px) la tarjeta de viaje del Perfil y «Ya las tienes».
- Decidir si «Un sello por cada sitio que visitas.» se cambia a «medalla» (se dejó: es del pasaporte).
- `node scripts/destino/generarEntradasPreguntar.mjs` cuando cambien las entradas de un destino (y para un destino nuevo).
- Supabase: no se usó el interruptor `PERMITIR_SUPABASE_REAL`. Consulta nueva: ninguna (solo un campo más en la consulta de `trips` del panel, en caché 60 s).

## Pruebas
| Prueba | Resultado |
|---|---|
| `tsc -p tsconfig.app.json` | sin errores |
| `npm run build` | bien |
| pruebaV37_textos, V84 (74), V86f (76), V111k, V113g (204), V113l (38), V113o (203), V113i (127), V41_globo (105), V31 (64), V39_suenos (95), BorrarViaje (34) | 0 fallos |
| pruebaV113f (210), V102a (57), pruebaJutrip (130) | 0 fallos |
| pruebaV100_rutas (Roma y Lanzarote) | 70 bien, 0 fallos |
| pruebaFase6y10 (82), pruebaTanda10M_motor (46), 6z5 (114), Tanda11 (27625), V35A (37), V35A_usuarios (77), V41_edad (66) | 0 fallos |
| **NO pasadas / sin verificar** | pruebaTanda6j (69 de 884: reglas `d1_gesu_antes_que_navona` y `nocturna_repetida`), pruebaTanda6z6c (1), pruebaTanda7_llegada (6 pendientes del motor): no parecen de esta tanda pero **no se comprobó contra el commit anterior**. `pruebaDestinos` y `pruebaV43` no se pasaron. |

## Procesos
Al empezar: una API de node ya encendida en 8787 (no mía). Abrí: 1 Vite (5173), 1 API reiniciada (8787, sin CIVITATIS_API_ACTIVA), los Chrome de la cola de pruebas (de uno en uno) y el build. Todo lo mío se cierra al final.
