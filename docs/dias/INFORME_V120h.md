# V120h · La batería completa (25-dic)

## En pocas palabras
- **521 pruebas** (182 sin navegador y 339 con Chrome o solas), de principio a fin, 5 h 35 min. Aparte, 9 que necesitan el Supabase de verdad NO se pasaron (el interruptor no se usó).
- **En la batería salieron mal 215.** Casi todas eran pruebas viejas: pedían lo de antes de rediseños posteriores (billetes, grupo, mármol, cámara).
- **Después:** 150 quedan en 0 (puestas al día o por arreglos de la app) y 65 siguen con algo: la mayoría viejas sin poner al día; unas cuantas, fallos sin confirmar (abajo).
- **No he repetido la batería completa** después de los arreglos. He repetido las pruebas tocadas, `pruebaJutrip` (0), `pruebaV100_rutas` (0) y `pruebaDestinos` (0). La columna «despues» de la tabla sale de esas repeticiones.
- **No hay migración nueva.** Las 0103 a 0106 siguen como estaban (no se han aplicado desde aquí).

## Fallos de la app arreglados
1. HOY: el aviso «Para ganar tus recompensas, Jutrip necesita saber dónde estás» no salía nunca. Comprobado en Roma y en Lanzarote «la hago yo».
2. Hojas en iPhone con el teclado (coche, tren, ferry, otra, alojamiento, vuelo): el título se salía por arriba.
3. Con un aviso de abajo y el teclado, la hoja quedaba detrás del teclado.
4. Resumen del día: tocar una colección ya no abría su ficha.
5. Código en grande abierto desde la ficha: decía «Tu código» en vez de «Tu entrada».
6. EXPLORAR: la última tarjeta quedaba bajo la pestaña oscura.
7. RESERVAS › Alojamiento: con solo la zona decía «Listo».
8. Al abrir la app se bajaban el mapa (1,8 MB) y los dibujos de los logros: ya no.
9. Chips Avión/Tren/Bus/Otro: zona de toque de 44 px.
10. Dos reservas del mismo sitio: el precio que vuela a la cartera.
11. Icono de avión repetido, tres emojis y «Primera medalla» en la tabla de logros (era «Primer sello»).

## Fallos que quedan, uno por uno
| Qué pasa | Dónde | ¿Ya fallaba antes de las V120? | Prueba |
|---|---|---|---|
| Ficha del sitio con 2+ personas: la entrada sin vista de grupo | DÍAS › ficha › Entradas | no | V108d (4) |
| Quien tiene «Puede editar» no puede cambiar el hotel (solo leído en el código) | RESERVAS › Alojamiento | no se sabe | ninguna |
| La app pesa 1.121 KB al abrir (tope 1.024) | arranque | sí (10S) | Logros2, Pantallas8b, Cuentas3, 10S |
| En Lanzarote no sale la franja «Ver cómo» | DÍAS | sí (V103j) | V103j, V105d, V111d, V113o |
| «Ver cómo» página 2 sobra 12 px en Roma | pase | no | V105d |
| Hoja de la entrada con teclado en iPhone simulado: no recoge el teclado | RESERVAS | parecido sí | V108e (8) |
| Subir un hotel como vuelo y pulsar [No] no deja la hoja del vuelo (posible) | RESERVAS | no | V107b (4) |
| «Tus logros en…» sin pase antes del viaje sin el bloque del pase (posible) | logros | no | V103h |
| Empujón a los 10 min (posible) | pase | sí | V104e |
| No se abre la hoja de logros / dos sonidos no suenan (sin confirmar) | logros | no | V14, V35B_campana, V40B, V86f, V38_resumen |
| «Ya la tengo» bajo la pestaña al final | RESERVAS | no | 10N3_editar |
| El generador de `lanzarote.json` no rehace 5 campos | herramienta, no la app | sí | V87 |
| Coliseo: como mucho 4 actividades (con Civitatis de verdad) | ficha | sí | V107d (1) |

## Qué mirar en el móvil
- HOY el primer día sin ubicación: que salga el aviso (a los 3 a 20 s, después de las otras ventanas).
- En iPhone, abrir Añadir › Tren y Añadir › Entrada, escribir y deslizar: título visible y [Guardar] pulsable.
- Marcar [Visto] en una parada con gema: la tarjeta pequeña sale igual (ahora se baja al momento).
- Lanzarote: subir un PDF de hotel como vuelo y decir [No].
- RESERVAS en grupo con «Puede editar»: intentar cambiar el hotel.

## Lista punto por punto
### 1. Pasa la batería COMPLETA, entera
- ✅ HECHO — de principio a fin sin cortarla (521 pruebas), con las viejas `V35B_personas`, `10N_reservas`, `10N10_reservas`, `10N5_cadauno` y las de V117 a V121.
- ✅ HECHO — dos Chrome a la vez y prioridad baja.
- ❌ NO HECHO (en parte) — puestas en 0 150 y arreglados los fallos pequeños; quedan viejas sin poner al día, `Cuentas3` sin triar y las posibles de la tabla. Falta otra pasada para cerrarlas y repetir la batería.

### 2. El informe
- ✅ HECHO — tabla con todas las pruebas (abajo). La columna «fallos» es el número de la batería; «peta» es que la prueba se paró antes de contar (no hay número de comprobaciones por prueba en el resultado de la batería).
- ✅ HECHO — fallos que quedan, con pantalla y si venían de antes (comparado con la batería del 18-dic).
- ✅ HECHO — qué mirar en el móvil.

### Al terminar
- ✅ HECHO — `tsc`, `npm run build` y `pruebaDestinos` (215, 0 fallos) antes de subir; commit y push sin --force.
- ✅ HECHO — servidores y Chrome de prueba cerrados y API reiniciada (sin Civitatis).
- ✅ HECHO — sin apagar el PC.

Dudas: `docs/dias/DECISIONES_V120h.md`.

## Tabla con todas las pruebas
| n | prueba | en la bateria | fallos | ya fallaba el 18-dic | despues |
|---|---|---|---|---|---|
| 1 | pruebaTandaHOY1_B | ❌ | peta | si | vieja (rediseno posterior), sin poner al dia |
| 2 | pruebaV108d | ❌ | 36 | no | quedan 4: en la ficha, con 2 o mas personas no sale la vista de grupo de la entrada (APP, sin arreglar) |
| 3 | pruebaTanda6h | ✅ | 0 |  |  |
| 4 | pruebaListas | ✅ | 0 |  |  |
| 5 | pruebaV113e | ✅ | 0 |  |  |
| 6 | pruebaTanda6k | ✅ | 0 |  |  |
| 7 | pruebaV99 | ❌ | peta | si | vieja, puesta al dia: 0 fallos |
| 8 | pruebaV109b | ✅ | 0 |  |  |
| 9 | pruebaTanda10S11_A | ✅ | 0 |  |  |
| 10 | pruebaTanda6g | ✅ | 0 |  |  |
| 11 | pruebaFase6y7_motor | ✅ | 0 |  |  |
| 12 | pruebaTanda7_llegada | ✅ | 0 |  |  |
| 13 | pruebaV111k | ✅ | 0 |  |  |
| 14 | pruebaFase6y6_cierre | ✅ | 0 |  |  |
| 15 | pruebaV113k | ✅ | 0 |  |  |
| 16 | pruebaFase6y4_listas | ✅ | 0 |  |  |
| 17 | pruebaTanda6r | ✅ | 0 |  |  |
| 18 | pruebaTanda7_integracion | ✅ | 0 |  |  |
| 19 | pruebaNavidad | ✅ | 0 |  |  |
| 20 | pruebaV36_cliente | ✅ | 0 |  |  |
| 21 | pruebaTanda6j | ✅ | 0 |  |  |
| 22 | pruebaTanda6u | ✅ | 0 |  |  |
| 23 | pruebaTanda7_reparto | ✅ | 0 |  |  |
| 24 | pruebaReservasRescate | ✅ | 0 |  |  |
| 25 | pruebaV114a | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 26 | pruebaV114c | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 27 | pruebaBorrarViaje | ✅ | 0 |  |  |
| 28 | pruebaV115b | ✅ | 0 |  |  |
| 29 | pruebaFase6y10_comida | ✅ | 0 |  |  |
| 30 | pruebaTanda7_vuelta | ❌ | 9 | si | vieja, puesta al dia: 0 fallos |
| 31 | pruebaPantallas8b | ❌ | 9 | no | arreglado: dibujos fuera del arranque; quedan peso y 7 comprobaciones de orden de pantallas, viejas (V112d), sin poner al dia |
| 32 | pruebaV103i | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 33 | pruebaCuentas3 | ❌ | 22 | no | 22: casi todo textos cambiados despues y el peso; SIN TRIAR |
| 34 | pruebaFase6y7_titulos | ✅ | 0 |  |  |
| 35 | pruebaTanda6s | ✅ | 0 |  |  |
| 36 | pruebaV100_rutas | ✅ | 0 |  |  |
| 37 | pruebaV104a | ✅ | 0 |  |  |
| 38 | pruebaFase6y10_ficha | ✅ | 0 |  |  |
| 39 | pruebaFase6y9_freetour | ✅ | 0 |  |  |
| 40 | pruebaV104g | ✅ | 0 |  |  |
| 41 | pruebaCuentas1 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 42 | pruebaFase6y10_sitiosgrandes | ✅ | 0 |  |  |
| 43 | pruebaFase6y2_fotos | ✅ | 0 |  |  |
| 44 | pruebaTanda7_conexion | ✅ | 0 |  |  |
| 45 | pruebaSugerencias | ✅ | 0 |  |  |
| 46 | pruebaTanda10L | ✅ | 0 |  |  |
| 47 | pruebaTanda6i | ✅ | 0 |  |  |
| 48 | pruebaTanda10S2 | ✅ | 0 |  |  |
| 49 | pruebaTanda6l | ✅ | 0 |  |  |
| 50 | pruebaLogros1 | ✅ | 0 |  |  |
| 51 | pruebaFase6y9_audios | ✅ | 0 |  |  |
| 52 | pruebaSalida | ✅ | 0 |  |  |
| 53 | pruebaV20_servidor | ✅ | 0 |  |  |
| 54 | pruebaTandaLL_ROMA | ✅ | 0 |  |  |
| 55 | pruebaV35B | ✅ | 0 |  |  |
| 56 | pruebaTanda10N8_cuentas | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 57 | pruebaFase6y3_reservas | ✅ | 0 |  |  |
| 58 | pruebaV77_motor | ✅ | 0 |  |  |
| 59 | pruebaCorr6z6_reservas | ❌ | 63 | si | vieja, puesta al dia: 0 fallos |
| 60 | pruebaCivitatis1 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 61 | pruebaV87 | ❌ | 1 | si | FALLO REAL (herramienta): el generador de lanzarote.json no rehace 5 campos nuevos (V113a, V113g, V117a, V113i) |
| 62 | pruebaTanda10N3_reservas | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 63 | pruebaTanda6z3 | ❌ | 2 | si | arreglado en la app (icono repetido y emojis); queda «Te avisaremos ✨» (decision tuya) |
| 64 | pruebaTanda6z5 | ✅ | 0 |  |  |
| 65 | pruebaTanda6z6a | ✅ | 0 |  |  |
| 66 | pruebaTanda7_reservas | ❌ | peta | si | vieja, puesta al dia: 0 fallos |
| 67 | pruebaTanda7_hoy | ❌ | 1 | si | vieja, puesta al dia: 0 fallos |
| 68 | pruebaFase6y_manual | ✅ | 0 |  |  |
| 69 | pruebaFase6y4_reservas | ❌ | 2 | si | vieja, puesta al dia: 0 fallos |
| 70 | pruebaV35B2_zip | ✅ | 0 |  |  |
| 71 | pruebaTanda10N5_cadauno | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 72 | pruebaFase6y9_pantallas | ✅ | 0 |  |  |
| 73 | pruebaFase6y7_historias | ✅ | 0 |  |  |
| 74 | pruebaTanda10N8_avisos | ❌ | 8 | no | vieja, puesta al dia: 0 fallos |
| 75 | pruebaTanda10N9_cuentas | ✅ | 0 |  |  |
| 76 | pruebaTanda6z6c | ❌ | 1 | si | vieja, puesta al dia: 0 fallos |
| 77 | pruebaTanda7_mover | ❌ | 1 | si | vieja, puesta al dia: 0 fallos |
| 78 | pruebaFase6y10_excursion | ❌ | peta | si | vieja, puesta al dia: 0 fallos |
| 79 | pruebaTanda7_unificado | ✅ | 0 |  |  |
| 80 | pruebaV36_servidor | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 81 | pruebaFase6y4_presupuesto | ❌ | 4 | si | vieja, puesta al dia: 0 fallos |
| 82 | pruebaFase6y4_ficha | ❌ | 4 | si | vieja, puesta al dia: 0 fallos |
| 83 | pruebaFase6y5_pantallas | ❌ | 5 | si | vieja, puesta al dia: 0 fallos |
| 84 | pruebaFase6y7_pantallas | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 85 | pruebaTanda10N5_gastos | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 86 | pruebaP2c_fechas_sql | ✅ | 0 |  |  |
| 87 | pruebaTanda10S7b_W | ✅ | 0 |  |  |
| 88 | pruebaTanda10N7_privacidad | ✅ | 0 |  |  |
| 89 | pruebaTanda7_ficha | ❌ | 3 | si | vieja, puesta al dia: 0 fallos |
| 90 | pruebaV19 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 91 | pruebaV97a | ✅ | 0 |  |  |
| 92 | pruebaV33_servidor | ✅ | 0 |  |  |
| 93 | pruebaFase6y_formulario | ✅ | 0 |  |  |
| 94 | pruebaFase6y_reorganizar | ✅ | 0 |  |  |
| 95 | pruebaFase6y2_formulario | ✅ | 0 |  |  |
| 96 | pruebaFase6y2_reservas | ❌ | 1 | si | vieja, puesta al dia: 0 fallos |
| 97 | pruebaFase6y4_perfil | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 98 | pruebaFase6y3_fotos | ✅ | 0 |  |  |
| 99 | pruebaLogros2 | ❌ | peta | no | arreglado el mapa al arrancar; queda el peso: 1.121 KB (tope 1.024) |
| 100 | pruebaPantallas8c | ❌ | 6 | si | vieja, puesta al dia: 0 fallos |
| 101 | pruebaTanda10N3_avisos | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 102 | pruebaTanda10S4_F | ✅ | 0 |  |  |
| 103 | pruebaTanda6t | ✅ | 0 |  |  |
| 104 | pruebaTanda6v | ❌ | 2 | si | FALLO DE LA APP arreglado (zona sin hotel decia «Listo»): 0 fallos |
| 105 | pruebaTanda6x_franjas | ✅ | 0 |  |  |
| 106 | pruebaTanda6z3_dias | ❌ | 2 | si | vieja, puesta al dia: 0 fallos |
| 107 | pruebaTanda7_respuestas | ✅ | 0 |  |  |
| 108 | pruebaArregloFotosViaje | ✅ | 0 |  |  |
| 109 | pruebaV37_cuenta | ✅ | 0 |  |  |
| 110 | pruebaV68 | ✅ | 0 |  |  |
| 111 | pruebaCorr6z6_perfil | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 112 | pruebaEntrar | ✅ | 0 |  |  |
| 113 | pruebaFase6y10_audios | ✅ | 0 |  |  |
| 114 | pruebaFase6y10_horarios | ✅ | 0 |  |  |
| 115 | pruebaFase6y10_viajes | ✅ | 0 |  |  |
| 116 | pruebaFase6y3_formulario | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 117 | pruebaFase6y2_reorganizar | ✅ | 0 |  |  |
| 118 | pruebaFase6y4_formulario | ✅ | 0 |  |  |
| 119 | pruebaFase6z6c | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 120 | pruebaFase6z6d | ✅ | 0 |  |  |
| 121 | pruebaFotos6z3 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 122 | pruebaFase6y9_horarios | ✅ | 0 |  |  |
| 123 | pruebaTanda10K | ✅ | 0 |  |  |
| 124 | pruebaTanda10N10_avisos | ❌ | peta | si | vieja, puesta al dia: 0 fallos |
| 125 | pruebaTanda10M_motor | ✅ | 0 |  |  |
| 126 | pruebaTanda10N5_aviso_sql | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 127 | pruebaTanda10S7_Q | ✅ | 0 |  |  |
| 128 | pruebaTanda10N5_avisos | ✅ | 0 |  |  |
| 129 | pruebaTanda10S7c_X | ✅ | 0 |  |  |
| 130 | pruebaTanda6o | ❌ | peta | si | vieja, puesta al dia: 0 fallos |
| 131 | pruebaTanda6z | ✅ | 0 |  |  |
| 132 | pruebaTanda10S8_A | ✅ | 0 |  |  |
| 133 | pruebaTanda6z2 | ❌ | 2 | si | vieja, puesta al dia: 0 fallos |
| 134 | pruebaV113f | ✅ | 0 |  |  |
| 135 | pruebaTanda6z6d | ✅ | 0 |  |  |
| 136 | pruebaTanda6z6b | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 137 | pruebaV113z | ✅ | 0 |  |  |
| 138 | pruebaTandaLZ1_A | ✅ | 0 |  |  |
| 139 | pruebaTandaLZ2a_A | ✅ | 0 |  |  |
| 140 | pruebaV16b | ✅ | 0 |  |  |
| 141 | pruebaV116a | ✅ | 0 |  |  |
| 142 | pruebaV37_textos | ✅ | 0 |  |  |
| 143 | pruebaV74 | ✅ | 0 |  |  |
| 144 | pruebaV32 | ✅ | 0 |  |  |
| 145 | pruebaV38_avisos | ✅ | 0 |  |  |
| 146 | pruebaV86 | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 147 | pruebaArregloReservas | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 148 | pruebaEntrarUnaVez | ✅ | 0 |  |  |
| 149 | pruebaCorr6z6_efecto | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 150 | pruebaV86e | ✅ | 0 |  |  |
| 151 | pruebaFase6y4_iconos | ✅ | 0 |  |  |
| 152 | pruebaFase6y9_fichas | ✅ | 0 |  |  |
| 153 | pruebaFase6z6e | ✅ | 0 |  |  |
| 154 | pruebaFase6z6f | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 155 | pruebaFotosLanzarote | ✅ | 0 |  |  |
| 156 | pruebaTanda10N8_perfil | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 157 | pruebaTanda10N7_modo | ✅ | 0 |  |  |
| 158 | pruebaPorQueRoma | ✅ | 0 |  |  |
| 159 | pruebaTanda10O_api | ✅ | 0 |  |  |
| 160 | pruebaTanda7_datosllegada | ✅ | 0 |  |  |
| 161 | pruebaTanda10S9b_D | ✅ | 0 |  |  |
| 162 | pruebaTanda11 | ✅ | 0 |  |  |
| 163 | pruebaTanda7_documento | ✅ | 0 |  |  |
| 164 | pruebaTanda7_reorganizar | ✅ | 0 |  |  |
| 165 | pruebaTandaLZ1_B | ✅ | 0 |  |  |
| 166 | pruebaTandaLZ1_C | ✅ | 0 |  |  |
| 167 | pruebaTandaLZ1_D | ✅ | 0 |  |  |
| 168 | pruebaTandaLL_LZ | ✅ | 0 |  |  |
| 169 | pruebaTandaLZ2a_B | ✅ | 0 |  |  |
| 170 | pruebaTandaLZ2b1_A | ✅ | 0 |  |  |
| 171 | pruebaTandaLZ3_A | ✅ | 0 |  |  |
| 172 | pruebaTandaLZ2b1_B | ✅ | 0 |  |  |
| 173 | pruebaV108a | ✅ | 0 |  |  |
| 174 | pruebaV113v | ✅ | 0 |  |  |
| 175 | pruebaV113x | ✅ | 0 |  |  |
| 176 | pruebaV114b | ✅ | 0 |  |  |
| 177 | pruebaV102e | ✅ | 0 |  |  |
| 178 | pruebaV117a | ✅ | 0 |  |  |
| 179 | pruebaV117b | ✅ | 0 |  |  |
| 180 | pruebaV117c | ✅ | 0 |  |  |
| 181 | pruebaV114d | ✅ | 0 |  |  |
| 182 | pruebaV77_b | ✅ | 0 |  |  |
| 183 | pruebaV26 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 184 | pruebaV39_pais | ✅ | 0 |  |  |
| 185 | pruebaV78 | ✅ | 0 |  |  |
| 186 | pruebaV86b | ✅ | 0 |  |  |
| 187 | pruebaV88 | ✅ | 0 |  |  |
| 188 | pruebaV96d | ❌ | 2 | no | error en la tabla de logros (documento), arreglado: 0 fallos |
| 189 | pruebaV90 | ✅ | 0 |  |  |
| 190 | pruebaV97b | ✅ | 0 |  |  |
| 191 | pruebaVarita | ✅ | 0 |  |  |
| 192 | pruebaVisto8b3 | ✅ | 0 |  |  |
| 193 | pruebaV113d | ✅ | 0 |  |  |
| 194 | pruebaV108c | ✅ | 0 |  |  |
| 195 | pruebaV105b | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 196 | pruebaV113o | ❌ | 2 | no | quedan 22: solapes del mapa de «Ver como» que no se ven en la captura, y la franja en Lanzarote (duda) |
| 197 | pruebaV108e | ❌ | peta | no | arreglado el titulo fuera de la hoja; quedan 8 en la hoja de la entrada/vuelo en iPhone simulado, sin explicar |
| 198 | pruebaV111b | ✅ | 0 |  |  |
| 199 | pruebaV107a | ❌ | 48 | no | FALLO DE LA APP arreglado (rotulo «Tu entrada» del codigo en grande): 0 fallos |
| 200 | pruebaV107b | ❌ | 32 | no | quedan 4: subir un hotel como vuelo y [No] no deja la hoja del vuelo (posible APP, mirar a mano) |
| 201 | pruebaV111f | ✅ | 0 |  |  |
| 202 | pruebaV86f | ❌ | peta | no | sin mirar a fondo (peta) |
| 203 | pruebaV113m | ✅ | 0 |  |  |
| 204 | pruebaV104e | ❌ | 5 | si | sin confirmar: el empujon de la pagina 2 a los 10 min |
| 205 | pruebaV98b | ✅ | 0 |  |  |
| 206 | pruebaV93c | ✅ | 0 |  |  |
| 207 | pruebaV93d | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 208 | pruebaV112c | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 209 | pruebaDestinos | ✅ | 0 |  |  |
| 210 | pruebaV105a | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 211 | pruebaV111c | ✅ | 0 |  |  |
| 212 | pruebaV25_congelado | ✅ | 0 |  |  |
| 213 | pruebaV113n | ✅ | 0 |  |  |
| 214 | pruebaP2b | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 215 | pruebaV107c | ✅ | 0 |  |  |
| 216 | pruebaV76_b | ❌ | 1 | si | vieja, puesta al dia: 0 fallos |
| 217 | pruebaV94b | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 218 | pruebaV93a | ✅ | 0 |  |  |
| 219 | pruebaV37C | ✅ | 0 |  |  |
| 220 | pruebaTandaHOY2_A | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 221 | pruebaV113j | ✅ | 0 |  |  |
| 222 | pruebaV113q | ✅ | 0 |  |  |
| 223 | pruebaV102d | ✅ | 0 |  |  |
| 224 | pruebaV113h | ✅ | 0 |  |  |
| 225 | pruebaV106c | ❌ | 10 | no | vieja, puesta al dia: 0 fallos |
| 226 | pruebaTanda10S4_I | ❌ | 4 | no | chips Avion/Tren/Bus con zona de toque pequena, arreglado: 0 fallos |
| 227 | pruebaV75 | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 228 | pruebaV84 | ✅ | 0 |  |  |
| 229 | pruebaV113g | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 230 | pruebaTandaHOY2_C | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 231 | pruebaV103e | ❌ | 8 | no | vieja, puesta al dia: 0 fallos |
| 232 | pruebaV113b | ✅ | 0 |  |  |
| 233 | pruebaV102c | ✅ | 0 |  |  |
| 234 | pruebaV104c | ❌ | 12 | no | vieja, puesta al dia: 0 fallos |
| 235 | pruebaV103d | ❌ | 8 | no | vieja, puesta al dia: 0 fallos |
| 236 | pruebaV99b | ❌ | peta | no | probable vieja (5 fallos, fechas fijas de la prueba) |
| 237 | pruebaTandaHOY2b_E | ✅ | 0 |  |  |
| 238 | pruebaV76_a | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 239 | pruebaV100c_a | ✅ | 0 |  |  |
| 240 | pruebaV104d | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 241 | pruebaV100_pantallas | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 242 | pruebaV103h | ❌ | 1 | no | sin confirmar: «Tus logros en…» sin pase no ensena el bloque del pase |
| 243 | pruebaTandaHOY1_A | ✅ | 0 |  |  |
| 244 | pruebaV80_a | ✅ | 0 |  |  |
| 245 | pruebaV36C | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 246 | pruebaV86d | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 247 | pruebaV106d | ❌ | 7 | no | sin confirmar: el precio no vuela en la cartera (posible APP) |
| 248 | pruebaV110e | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 249 | pruebaTanda10N3_editar | ❌ | 7 | no | quedan 2: «Ya la tengo» queda bajo la pestana (V114b, decision tuya) y uno sin determinar |
| 250 | pruebaV35B_personas | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 251 | pruebaV2Hoy | ✅ | 0 |  |  |
| 252 | pruebaV30 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 253 | pruebaV86c | ✅ | 0 |  |  |
| 254 | pruebaV79_a | ❌ | 11 | no | FALLO DE LA APP arreglado (tocar una coleccion en el resumen): 0 fallos |
| 255 | pruebaV39 | ✅ | 0 |  |  |
| 256 | pruebaV105c | ❌ | 14 | no | vieja, puesta al dia: 0 fallos |
| 257 | pruebaTanda10N_propuesta | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 258 | pruebaV39_suenos | ✅ | 0 |  |  |
| 259 | pruebaV86h | ✅ | 0 |  |  |
| 260 | pruebaV95c | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 261 | pruebaTanda10F | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 262 | pruebaV98 | ✅ | 0 |  |  |
| 263 | pruebaV25 | ✅ | 0 |  |  |
| 264 | pruebaTanda10N5_pase | ❌ | peta | no | sin confirmar |
| 265 | pruebaV106b | ✅ | 0 |  |  |
| 266 | pruebaV113c | ✅ | 0 |  |  |
| 267 | pruebaV96e | ✅ | 0 |  |  |
| 268 | pruebaV96 | ✅ | 0 |  |  |
| 269 | pruebaV97d_carga | ❌ | 13 | no | vieja, puesta al dia: 0 fallos |
| 270 | pruebaV81 | ❌ | 26 | si | vieja, puesta al dia: 0 fallos |
| 271 | pruebaV105d | ❌ | 7 | no | quedan 3: «Ver como» p.2 sobra 12 px en Roma; en Lanzarote ya no sale la franja (duda) |
| 272 | pruebaV113s | ✅ | 0 |  |  |
| 273 | pruebaV93b | ✅ | 0 |  |  |
| 274 | pruebaV103j | ❌ | 10 | si | quedan 6: Lanzarote sin franja (duda); Roma al dia |
| 275 | pruebaTanda10S5_J | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 276 | pruebaTanda10S3_C | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 277 | pruebaV3 | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 278 | pruebaV103c | ✅ | 0 |  |  |
| 279 | pruebaV95b | ✅ | 0 |  |  |
| 280 | pruebaTanda10N10_reservas | ❌ | 17 | no | vieja (rediseno posterior), sin poner al dia |
| 281 | pruebaV101 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 282 | pruebaTanda10P_hoy | ✅ | 0 |  |  |
| 283 | pruebaTanda10N4_flotantes | ❌ | 1 | no | FALLO DE LA APP arreglado (la ultima tarjeta de EXPLORAR bajo la pestana): 0 fallos |
| 284 | pruebaV39B | ❌ | 6 | no | vieja (rediseno posterior), sin poner al dia |
| 285 | pruebaTanda10S9_D | ❌ | 3 | si | vieja (rediseno posterior), sin poner al dia |
| 286 | pruebaTanda10P_pase | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 287 | pruebaTanda10S | ❌ | peta | no | peso de la app al abrir (ver abajo) |
| 288 | pruebaV92 | ✅ | 0 |  |  |
| 289 | pruebaV102a | ✅ | 0 |  |  |
| 290 | pruebaTandaHOY2_B | ✅ | 0 |  |  |
| 291 | pruebaTandaLG1_A | ✅ | 0 |  |  |
| 292 | pruebaV100c_b | ✅ | 0 |  |  |
| 293 | pruebaV110a | ✅ | 0 |  |  |
| 294 | pruebaV80_b | ✅ | 0 |  |  |
| 295 | pruebaTanda10B | ❌ | 4 | no | vieja (rediseno posterior), sin poner al dia |
| 296 | pruebaV103a | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 297 | pruebaV103b | ✅ | 0 |  |  |
| 298 | pruebaV95a | ✅ | 0 |  |  |
| 299 | pruebaTanda10N4_franja | ❌ | peta | no | vieja (V120b), puesta al dia, sin repetir |
| 300 | pruebaV104f | ✅ | 0 |  |  |
| 301 | pruebaV34 | ✅ | 0 |  |  |
| 302 | pruebaV97e | ❌ | 5 | no | vieja (fechas de la preparacion), sin poner al dia |
| 303 | pruebaV103f | ✅ | 0 |  |  |
| 304 | pruebaTanda10O_datos | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 305 | pruebaV86g | ✅ | 0 |  |  |
| 306 | pruebaV86i | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 307 | pruebaV38 | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 308 | pruebaTanda10N9_pantallas | ❌ | peta | no | sin confirmar |
| 309 | pruebaV95d | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 310 | pruebaTanda10N6_explorar | ✅ | 0 |  |  |
| 311 | pruebaTandaHOY1_C | ✅ | 0 |  |  |
| 312 | pruebaTanda10G | ❌ | 1 | no | vieja, puesta al dia, sin repetir |
| 313 | pruebaTanda10N8_pantallas | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 314 | pruebaV111g | ✅ | 0 |  |  |
| 315 | pruebaV35A_logros | ✅ | 0 |  |  |
| 316 | pruebaV91 | ✅ | 0 |  |  |
| 317 | pruebaV97d | ✅ | 0 |  |  |
| 318 | pruebaV115a_billete | ✅ | 0 |  |  |
| 319 | pruebaTanda10S7b_U | ✅ | 0 |  |  |
| 320 | pruebaV102b | ❌ | 2 | si | probable vieja (1 fallo) |
| 321 | pruebaJutrip | ✅ | 0 |  |  |
| 322 | pruebaV42 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 323 | pruebaTanda10N6_confirmar | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 324 | pruebaTanda10S11_C | ✅ | 0 |  |  |
| 325 | pruebaV41_edad | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 326 | pruebaTanda10H | ✅ | 0 |  |  |
| 327 | pruebaTanda10N_reservas | ❌ | peta | si | sin confirmar |
| 328 | pruebaV97c | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 329 | pruebaV82 | ✅ | 0 |  |  |
| 330 | pruebaTanda10N3_perfil | ✅ | 0 |  |  |
| 331 | pruebaV6 | ❌ | 17 | no | vieja (rediseno posterior), sin poner al dia |
| 332 | pruebaArregloCrearLanzarote | ✅ | 0 |  |  |
| 333 | pruebaV113l | ✅ | 0 |  |  |
| 334 | pruebaV104b | ✅ | 0 |  |  |
| 335 | pruebaV110d | ✅ | 0 |  |  |
| 336 | pruebaV28 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 337 | pruebaTanda10S5_K | ❌ | 9 | si | vieja, puesta al dia: 0 fallos |
| 338 | pruebaV89 | ✅ | 0 |  |  |
| 339 | pruebaV44 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 340 | pruebaTanda10I | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 341 | pruebaTanda10P_sorteo | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 342 | pruebaV106a | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 343 | pruebaV12 | ❌ | peta | no | vieja (rediseno posterior), sin poner al dia |
| 344 | pruebaV35B_campana | ❌ | 4 | no | sin confirmar: dos sonidos no suenan al abrirse |
| 345 | pruebaV38_dias | ✅ | 0 |  |  |
| 346 | pruebaTanda10N6_entradas | ❌ | 5 | si | vieja, puesta al dia: 0 fallos |
| 347 | pruebaV38E | ✅ | 0 |  |  |
| 348 | pruebaV45 | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 349 | pruebaTanda10N4_entradas | ❌ | 12 | no | vieja (rediseno posterior), sin poner al dia |
| 350 | pruebaV108f | ✅ | 0 |  |  |
| 351 | pruebaV109a | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 352 | pruebaV109c | ✅ | 0 |  |  |
| 353 | pruebaTanda10S5_L | ❌ | 45 | si | vieja (rediseno posterior), sin poner al dia |
| 354 | pruebaV110b | ✅ | 0 |  |  |
| 355 | pruebaV109e | ✅ | 0 |  |  |
| 356 | pruebaV111d | ❌ | peta | no | queda 1: en Lanzarote no sale la franja (duda) |
| 357 | pruebaV111a | ✅ | 0 |  |  |
| 358 | pruebaV111e | ❌ | 8 | no | vieja (menu flotante), sin repetir |
| 359 | pruebaV111h | ✅ | 0 |  |  |
| 360 | pruebaV111j | ✅ | 0 |  |  |
| 361 | pruebaV111i | ✅ | 0 |  |  |
| 362 | pruebaV112a | ✅ | 0 |  |  |
| 363 | pruebaV112b | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 364 | pruebaV112e | ✅ | 0 |  |  |
| 365 | pruebaV112d | ✅ | 0 |  |  |
| 366 | pruebaV112f | ✅ | 0 |  |  |
| 367 | pruebaV115a_franja | ✅ | 0 |  |  |
| 368 | pruebaV115a_vercomo | ✅ | 0 |  |  |
| 369 | pruebaV115b_app | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 370 | pruebaV116a_app | ✅ | 0 |  |  |
| 371 | pruebaV115a_camara | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 372 | pruebaV118a | ✅ | 0 |  |  |
| 373 | pruebaV119a | ✅ | 0 |  |  |
| 374 | pruebaV119b | ✅ | 0 |  |  |
| 375 | pruebaV120a | ✅ | 0 |  |  |
| 376 | pruebaV120b | ✅ | 0 |  |  |
| 377 | pruebaV120c | ✅ | 0 |  |  |
| 378 | pruebaV120d | ✅ | 0 |  |  |
| 379 | pruebaV120e | ✅ | 0 |  |  |
| 380 | pruebaV120f | ✅ | 0 |  |  |
| 381 | pruebaV120g | ✅ | 0 |  |  |
| 382 | pruebaV121a | ✅ | 0 |  |  |
| 383 | pruebaV121b | ✅ | 0 |  |  |
| 384 | pruebaV31 | ✅ | 0 |  |  |
| 385 | pruebaV38B | ✅ | 0 |  |  |
| 386 | pruebaTanda10N_cabecera | ✅ | 0 |  |  |
| 387 | pruebaTanda10N10_explorar | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 388 | pruebaTanda10S10_D | ❌ | 6 | no | vieja (rediseno posterior), sin poner al dia |
| 389 | pruebaV118b | ✅ | 0 |  |  |
| 390 | pruebaV41_globo | ✅ | 0 |  |  |
| 391 | pruebaTanda10N12_c | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 392 | pruebaTanda10N5_freetour | ❌ | 18 | no | vieja probable (nombres en mayuscula), sin terminar de poner al dia |
| 393 | pruebaV18 | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 394 | pruebaTanda10N8_capturasN1 | ✅ | 0 |  |  |
| 395 | pruebaTanda10N8_reservas | ❌ | 6 | no | vieja (rediseno posterior), sin poner al dia |
| 396 | pruebaV20 | ✅ | 0 |  |  |
| 397 | pruebaTanda10N11_a | ❌ | 11 | si | vieja (rediseno posterior), sin poner al dia |
| 398 | pruebaV14 | ❌ | peta | no | sin confirmar: no se abre la hoja de logros |
| 399 | pruebaV103l | ✅ | 0 |  |  |
| 400 | pruebaV34C | ✅ | 0 |  |  |
| 401 | pruebaV35A | ✅ | 0 |  |  |
| 402 | pruebaV13 | ❌ | 5 | no | vieja, puesta al dia: 0 fallos |
| 403 | pruebaTandaHOY3 | ✅ | 0 |  |  |
| 404 | pruebaV15 | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 405 | pruebaV28b | ✅ | 0 |  |  |
| 406 | pruebaV43 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 407 | pruebaV46 | ✅ | 0 |  |  |
| 408 | pruebaTanda10N11_g | ✅ | 0 |  |  |
| 409 | pruebaV39B_maravilla | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 410 | pruebaV110c | ✅ | 0 |  |  |
| 411 | pruebaV5 | ❌ | 10 | no | vieja, puesta al dia: 0 fallos |
| 412 | pruebaV97f | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 413 | pruebaTanda10N5_perfil | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 414 | pruebaTanda10N4_menus | ❌ | 11 | no | 11: vieja (V97c/V111c/V113u/V120b), sin poner al dia |
| 415 | pruebaV103k | ❌ | 3 | no | vieja, puesta al dia: 0 fallos |
| 416 | pruebaV35B2 | ✅ | 0 |  |  |
| 417 | pruebaV37 | ✅ | 0 |  |  |
| 418 | pruebaFinde6_probador | ❌ | 6 | no | vieja, puesta al dia: 0 fallos |
| 419 | pruebaV22 | ❌ | 5 | no | vieja, puesta al dia: 0 fallos |
| 420 | pruebaV103g | ✅ | 0 |  |  |
| 421 | pruebaTanda10N_presupuesto | ❌ | 18 | no | quedan 3: vieja (V120g) |
| 422 | pruebaTandaHOY2b_D | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 423 | pruebaTanda10N2 | ❌ | peta | no | vieja probable (nombres en mayuscula), sin terminar de poner al dia |
| 424 | pruebaTanda10S7_R | ✅ | 0 |  |  |
| 425 | pruebaV38C | ❌ | 7 | no | vieja, puesta al dia: 0 fallos |
| 426 | pruebaV85 | ✅ | 0 |  |  |
| 427 | pruebaV40B | ❌ | 6 | si | sin confirmar: tiempos del sonido de apertura |
| 428 | pruebaV8 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 429 | pruebaTanda10M_app | ✅ | 0 |  |  |
| 430 | pruebaTanda10S7c_Y | ✅ | 0 |  |  |
| 431 | pruebaV35A2 | ✅ | 0 |  |  |
| 432 | pruebaTanda10N3_apertura | ❌ | 3 | no | vieja, puesta al dia: 0 fallos |
| 433 | pruebaV10 | ✅ | 0 |  |  |
| 434 | pruebaV38D | ❌ | 3 | no | vieja, puesta al dia: 0 fallos |
| 435 | pruebaV35B_pantalla | ✅ | 0 |  |  |
| 436 | pruebaV83 | ✅ | 0 |  |  |
| 437 | pruebaTanda10N11_b | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 438 | pruebaTanda10S3_A | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 439 | pruebaV106e | ❌ | 2 | no | FALLO DE LA APP arreglado (la ultima tarjeta de EXPLORAR bajo la pestana): 0 fallos |
| 440 | pruebaV92b | ✅ | 0 |  |  |
| 441 | pruebaTanda10S6_O | ❌ | 2 | no | vieja (rediseno posterior), sin poner al dia |
| 442 | pruebaV7 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 443 | pruebaV113i | ✅ | 0 |  |  |
| 444 | pruebaV81_teclado | ❌ | 1 | no | FALLO DE LA APP arreglado (teclado + aviso de abajo): 0 fallos |
| 445 | pruebaV45_mapa | ❌ | 2 | si | vieja, puesta al dia: 0 fallos |
| 446 | pruebaTanda10S7_S | ❌ | 7 | si | vieja (rediseno posterior), sin poner al dia |
| 447 | pruebaTanda10S9_B | ✅ | 0 |  |  |
| 448 | pruebaV29 | ✅ | 0 |  |  |
| 449 | pruebaV9 | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 450 | pruebaEstabilidad | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 451 | pruebaTanda10S9_A | ✅ | 0 |  |  |
| 452 | pruebaV96c | ✅ | 0 |  |  |
| 453 | pruebaTanda10N10_cuentas | ❌ | 4 | no | vieja, puesta al dia: 0 fallos |
| 454 | pruebaTanda10N12_a | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 455 | pruebaTanda10N6_avisopase | ✅ | 0 |  |  |
| 456 | pruebaTanda10N4_campana | ✅ | 0 |  |  |
| 457 | pruebaRetoquesReservas | ✅ | 0 |  |  |
| 458 | pruebaV24 | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 459 | pruebaTanda10N8_ficha | ❌ | 5 | no | vieja, puesta al dia: 0 fallos |
| 460 | pruebaTanda10S7b_V | ❌ | 10 | si | vieja (rediseno posterior), sin poner al dia |
| 461 | pruebaV1b | ✅ | 0 |  |  |
| 462 | pruebaV23 | ✅ | 0 |  |  |
| 463 | pruebaV39B_coliseo | ✅ | 0 |  |  |
| 464 | pruebaV33 | ✅ | 0 |  |  |
| 465 | pruebaRetoquesExplorar | ✅ | 0 |  |  |
| 466 | pruebaTanda10S3_D | ✅ | 0 |  |  |
| 467 | pruebaTanda10S4_G | ❌ | 9 | si | vieja (rediseno posterior), sin poner al dia |
| 468 | pruebaTandaLG1_B | ✅ | 0 |  |  |
| 469 | pruebaV36B | ✅ | 0 |  |  |
| 470 | pruebaTanda10N4_perfil | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 471 | pruebaTanda10N9_vuelo | ❌ | 15 | no | quedan 5: vieja (V120b/c, V113z), sin poner al dia |
| 472 | pruebaTanda10S10_A | ✅ | 0 |  |  |
| 473 | pruebaV35A_usuarios | ✅ | 0 |  |  |
| 474 | pruebaV37_sello | ✅ | 0 |  |  |
| 475 | pruebaTanda10R_D | ✅ | 0 |  |  |
| 476 | pruebaV38_resumen | ❌ | peta | no | sin confirmar (probable vieja V110c) |
| 477 | pruebaTanda10S10_B | ✅ | 0 |  |  |
| 478 | pruebaTanda10S9_C | ❌ | 6 | no | queda 1: probable vieja (campos obligatorios), sin confirmar |
| 479 | pruebaTanda10N8_paradas | ❌ | 1 | no | vieja (rediseno posterior), sin poner al dia |
| 480 | pruebaUnete1 | ✅ | 0 |  |  |
| 481 | pruebaRetoquesTarjetas | ✅ | 0 |  |  |
| 482 | pruebaTanda10S10_C | ❌ | 23 | no | vieja, puesta al dia: 0 fallos |
| 483 | pruebaTanda10S9b_B | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 484 | pruebaV11 | ✅ | 0 |  |  |
| 485 | pruebaV27 | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 486 | pruebaTanda10N5_union | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 487 | pruebaTanda10N7_moneda | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 488 | pruebaTanda10S3_E | ✅ | 0 |  |  |
| 489 | pruebaV39_bola | ✅ | 0 |  |  |
| 490 | pruebaV41_viajes | ❌ | 1 | no | vieja, puesta al dia: 0 fallos |
| 491 | pruebaV97c_hojas | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 492 | pruebaV39C | ✅ | 0 |  |  |
| 493 | pruebaTanda10S5_L2 | ❌ | 3 | no | vieja (rediseno posterior), sin poner al dia |
| 494 | pruebaV21 | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 495 | pruebaTanda10N5_cadauno_enLaApp | ❌ | 2 | no | vieja (V120b/c), sin poner al dia |
| 496 | pruebaV79_b | ❌ | 9 | no | vieja (rediseno posterior), sin poner al dia |
| 497 | pruebaTanda10N5_gastos_enLaApp | ❌ | 2 | no | vieja, puesta al dia: 0 fallos |
| 498 | pruebaTanda10N6_perfil118 | ✅ | 0 |  |  |
| 499 | pruebaV16 | ✅ | 0 |  |  |
| 500 | pruebaTanda10R_A | ✅ | 0 |  |  |
| 501 | pruebaV37_viaje | ❌ | 1 | no | vieja, puesta al dia, sin repetir |
| 502 | pruebaV40 | ✅ | 0 |  |  |
| 503 | pruebaV75_lectura | ✅ | 0 |  |  |
| 504 | pruebaV23_entradas | ✅ | 0 |  |  |
| 505 | pruebaV96b | ✅ | 0 |  |  |
| 506 | pruebaV97g | ✅ | 0 |  |  |
| 507 | pruebaTanda10S5_M | ✅ | 0 |  |  |
| 508 | pruebaV37b | ✅ | 0 |  |  |
| 509 | pruebaTanda10J | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 510 | pruebaV40D | ❌ | 1 | si | vieja, puesta al dia: 0 fallos |
| 511 | pruebaTanda10N3_cuentas | ❌ | 4 | no | vieja (rediseno posterior), sin poner al dia |
| 512 | pruebaV17 | ✅ | 0 |  |  |
| 513 | pruebaTanda10N6_cuentas | ❌ | peta | no | vieja, puesta al dia: 0 fallos |
| 514 | pruebaTanda10N7_presupuesto | ❌ | 7 | no | vieja, puesta al dia: 0 fallos |
| 515 | pruebaTanda10N_compartir | ❌ | 11 | si | vieja, puesta al dia: 0 fallos |
| 516 | pruebaTanda10R_C | ❌ | 3 | no | vieja, puesta al dia: 0 fallos |
| 517 | pruebaTanda10S8_B | ✅ | 0 |  |  |
| 518 | pruebaV94a | ❌ | 4 | si | vieja, puesta al dia: 0 fallos |
| 519 | pruebaV97g2 | ✅ | 0 |  |  |
| 520 | pruebaV107d | ❌ | 1 | si | queda 1: «el Coliseo, como mucho 4 actividades», sin triar |
| 521 | pruebaV108b | ✅ | 0 |  |  |
## Segunda pasada (25-dic)

De las 65 pruebas, 50 quedan en 0 fallos y 15 pendientes. Cada una se pasó al arreglarla, no todas otra vez al final. Al final: pruebaJutrip 130/0, pruebaDestinos 215/0, tsc y build bien. No se usó `PERMITIR_SUPABASE_REAL`.

### Arreglado en la app
- Con 2 personas o más, la entrada en la ficha del sitio sale en formato de grupo.
- Quien tiene «Puede editar» puede cambiar el hotel compartido.
- Subir un hotel como vuelo y decir [No] deja la hoja del vuelo.
- `lanzaroteDatos.mjs --registrar` apunta los campos nuevos en `_a_mano.json` (los datos que se ven no cambian).
- «Ver cómo» (Roma): el mapa ya no pisa textos y la página 2 cabe.
- Emojis cambiados por iconos (queda el de la ventana del libro) y nombres en mayúsculas en la franja de avisos.

### En 0 fallos (50)
V87, 10N5_cadauno, V111e, V106d, V39B, V102b, 10G, V37_viaje, V107b, V108d, 10S5_L, V3, V99b, V104e, V103h, 10S3_C, 10S9_D, 10N10_reservas, 10N5_pase, V38 (su parte de resumen, pasada aparte), V97e, V86f, 10S5_L2, 10B, 10P_pase, 10N4_franja, 10N5_freetour, 10S10_D, 10N4_entradas, 10N4_menus, 10N9_pantallas, 10N_reservas, 10N11_a, V12, 10N_presupuesto, V38_resumen, 10S7_S, 10S7b_V, 10N9_vuelo, 10S9_C, 10S4_G, 10N8_paradas, V14, V105b, V79_b, 10N2, 10S6_O, 10N8_reservas, 10N5_cadauno_enLaApp, 10N3_cuentas.

### Pendiente (15)
| Prueba | Estado | Qué es |
|---|---|---|
| Logros2, Cuentas3, Pantallas8b, 10S | 1 fallo cada una | Peso de arranque (384 KB, tope 340). Decide Eric. En Cuentas3 y Pantallas8b es lo único que queda. |
| 6z3 | 1 fallo | El emoji de «Te avisaremos» en `VentanaDelLibro.tsx`. Decide Eric. |
| V105d, V113o, V111d | 2, 1 y 1 | No hay caso de la franja «Ver cómo» en Lanzarote. Decide Eric. |
| 10N3_editar | 1 fallo | El lápiz tapa «Ya la tengo» en el final de RESERVAS. Decide Eric. |
| V40B | 6 fallos | Sonido en iPhone (por qué segundo entra al tocar). Sin mirar si es de la app o de la prueba. |
| V35B_campana | 4 fallos | «Tu primer día» y el resumen del día no suenan al abrirse en la prueba; la ronda de ejemplo no pasa. Sin confirmar. |
| V103j, V107d, V108e | sin volver a pasar | Fallaban en la primera pasada; no hay resultado posterior. |
| HOY1_B | sin resultado | La prueba se cambió y no llegó a terminar. |

### Duda para Eric
La papelera de la tarjeta del hotel compartido: comprobar si quien tiene «Puede editar» puede borrar el hotel de todos (V119b dice que quien no administra solo quita lo suyo).
