# Decisiones de la V133d (una hoja por tipo)

## Lo que se ha quitado
1. **La hoja «Las entradas de cada uno»** (`HojaEntradasDeCadaUno.tsx`, con sus «Subir todas a la vez», filas [Subir]/[Cambiar], «Revisa los datos» y «Datos de …»). No se abría ya desde ningún botón. La hoja de una entrada o excursión es la de siempre (`AddReservationSheet`), que ya tiene la fila de cada persona.
   - Se queda lo que sí se usaba: subir desde la tarjeta cerrada va directo al archivo, con sus preguntas (`useSubirEntradasDirecto.tsx`).
2. **La hoja propia del tren, autobús y ferry sueltos.** Ahora es la de «Llegada y vuelta» sin «Ida | Vuelta», con su día. La hoja `HojaReservaExtra` solo pinta ya «Otra reserva».
   - El nº del ferry se llamaba «Barco»; ahora «Nº de ferry».

## Lo que cambia sin quitarse
- Al subir varios códigos desde la tarjeta cerrada de una entrada, se reparten por lo que dice el papel (regla de la V133a), no por orden. Lo que no es de nadie queda «sin dueño» y se dice («abre la entrada con el lápiz»).
- Un papel que es claramente de otra cosa, subido en cualquier puerta revisada, se manda a su bloque de RESERVAS (también si se estaba en DÍAS, HOY o la ficha).
- La hoja suelta de tren, autobús y ferry **no tiene «+ Añadir escala»**: una reserva suelta no guarda escalas.
- El «andén» de una reserva suelta se guarda y sale en sus datos.

## Lo que NO se ha tocado
- `HojaLosBilletes` (la ventana de «Llegada y vuelta» cuando viajan varios: «Subir todos», «Subir solo el mío», «Rellenar a mano»). Es una puerta de entrada: rellenar a mano abre la misma hoja del vuelo.
- El reparto por orden de tren, autobús y ferry sin nombres sigue en `HojaLosBilletes`, `FlujoDelBillete` y `SubirTarjetas`.
