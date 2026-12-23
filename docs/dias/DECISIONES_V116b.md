# Decisiones V116b

1. **Tres datos grandes del ferry:** el prompt no los dice. Se ha puesto PUERTO · BARCO · ASIENTO (el puerto ya no se repite en la lista).
2. **«Nº de tren / autobús / barco»** no existía como campo. Se ha añadido en «Más datos» de la hoja (y «Coche» y «Asiento» en autobús, «Asiento» en ferry). Va dentro del viaje, sin migración.
3. **Entradas y excursiones** no son billetes de transporte: sus cajas (hora, personas, nº de reserva) siguen como en V113p/V113x.
4. **Vuelos con escala:** cada vuelo lleva sus tres datos. La terminal y el asiento guardados son del vuelo principal; los demás salen con «—».
5. **Presupuesto, «Mi cuenta»:** la línea amarilla «Tu parte de la cuenta…» y su hoja se han quitado: ahora cada cosa común sale en su categoría con «tu parte», y al tocarla se abre lo mismo que antes.
6. **Total de abajo del presupuesto:** quitado (el diseño solo lleva el total arriba). La fila «Moneda» y las notas del cambio se quedan, aunque no salgan en el dibujo.
7. **Categorías:** las del diseño (Comida) no existen en nuestros datos. Se usan las nuestras: Transporte, Alojamiento (ahora en tarjeta aparte), Ruta, Útil para el viaje y Extras.
8. **La ✕ de borrar un gasto** no está en el dibujo, pero funciona: se mantiene.
9. **«Entra solo desde RESERVAS»** (con [Para quién es]) no está en el dibujo: se mantiene, debajo de los pagos.
10. **«Pagos hechos»** también sale cuando aún queda algo por pagar, para poder deshacer.
11. **La fecha de cada pago** sale de `trip_pagos.created_at` (ya existía; sin migración ni consulta nueva).

## Texto propuesto para CLAUDE.md (sin aplicar)

## V116b: billete, «* Obligatorio» y cuentas
- El billete de vuelo, tren, autobús y ferry enseña SIEMPRE tres datos grandes (`cajasDelBilleteGrandes`, `reservas/FilasDeDatos.tsx`), con «—» el que falte; la lista y «Más datos» no los repiten.
- Encima de [Guardar] nunca hay una frase de un dato concreto. Debajo, «* Obligatorio» (`AyudaDeGuardar`, justo después del botón), y con `faltan` al tocar el botón apagado se marca lo que falta.
- «¿Quién debe a quién?» en el presupuesto es siempre una línea con lo tuyo; la lista, solo dentro. En paz: tarjeta verde y «Pagos hechos».

## Otras cosas
- Viajando solo, a la derecha del total del presupuesto no sale nada (ni «1 personas» ni el destino en la cuenta conjunta).
- La flechita «Vuelo directo + Añadir escala» y la tarjeta del pase de la hoja «Tu vuelo» que busca `pruebaV105a` se movieron en V113p/V113q: esa prueba está anticuada.
- Pruebas puestas al día por los cambios de esta tanda: 10N2, 10N3_cuentas, 10N10_cuentas, 10N_presupuesto, 10S4_F, V111c y V113q.
