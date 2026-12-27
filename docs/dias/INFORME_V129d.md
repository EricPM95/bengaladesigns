# V129d · La red de seguridad

## En corto
- **`npm run pruebaRepaso`** ya existe. Pasa unos 35 minutos y tus 28 puntos salen bien.
- **La batería completa no se ha pasado**: la paraste para dejarla por la noche.
- La app no cambia en esta tanda. No hay migración.

## 0. Por qué
- La V127b rompió la lectura y las pruebas no lo vieron → ✅ A partir de ahora, lo aprobado se pasa en cada tanda. (La causa de tu fallo de lectura está en el informe de la V129c: no fue la V127b.)
- No repasar todo cada vez → ✅ Un solo comando.

## 1. Un solo comando: `npm run pruebaRepaso`
- Junta las pruebas de lo aprobado, con cuentas de mentira, Roma y Lanzarote, nuestra ruta y «la hago yo» → ✅ `scripts/destino/_repaso.mjs`; usa las pruebas que ya había. No todas repiten los cuatro casos.
- Cada punto con su nombre → ✅ Al final sale «bien» o «FALLA» por punto (A1, A2…), con la comprobación que falla. `npm run pruebaRepaso -- listar` enseña qué mira cada uno; `-- solo=A5,B1` pasa solo esos.
- Que tarde poco → ❌ Tarda unos 35 minutos con un Chrome. Para bajarlo habría que escribir pruebas nuevas y cortas en vez de reusar las de cada tanda, o usar 2 Chrome.

## 2. Lo que Eric ya ha aprobado

| Punto | Resultado |
|---|---|
| A1 a A9 | ✅ bien |
| A10 desmarcar y volver a marcar | ✅ bien (prueba nueva) |
| B1, B2, B4, B5, B6, B8, B9, B10 | ✅ bien (B2 con lector de mentira) |
| B3 «0 de 3» y la línea del check-in | ✅ bien (prueba nueva) |
| V127d y volver a marcar a mano | ✅ bien |
| C1 hotel sin pase | ✅ bien |
| D1, D2, D3 entradas | ✅ bien (con 4 personas, no 3 como en tu guion) |
| E1 lecturas en /admin | ✅ bien |
| Reglas del pase | ✅ bien |
| Permisos: «Puede editar» en reservas | ✅ bien |
| Permisos: las personas del viaje, solo el administrador | ❌ sin prueba: míralo a ojo |

- B2 «con el lector REAL» → ✅ Va aparte: `node scripts/destino/lectorReal_V129c.mjs <carpeta>`. No entra en el comando ni en la batería, porque cuesta dinero.

## 3. Lo que aún NO está aprobado
- No meterlo como «bien» → ✅ El comando solo lleva tus puntos. Algunas pruebas que reúne miran también otras cosas; si fallan, salen aparte como «Comprobaciones en MAL».

## 4. A partir de ahora, en cada tanda
- Pasar `pruebaRepaso` antes de subir → ✅ Lo haré. ❓ ¿Lo apunto también en `CLAUDE.md` para que valga en todas las sesiones, incluida la otra?
- Lector real al tocar la lectura → ✅ Lo haré.

## Pruebas puestas al día
- `pruebaV120c`: esperaba [Deshacer] al añadir, que se quitó a propósito en la V123c.
- `pruebaV127a`: comprobaciones nuevas de A10 y B3.
- `pruebaV126a`: espera un poco más a que se rellene la hoja.
- `pruebaV129c`: se caía al cerrar, después de salir bien.

## Para volver a mirar en el repaso
ninguno (solo cambian pruebas).

## Cierre
- `tsc` y `npm run build`: bien. Batería: **pendiente para la noche**. Con un Chrome son unas 12 horas (779 minutos sumados la última vez).
- Mis navegadores y servidores de prueba, cerrados. La API del puerto 8787 la arrancó la otra sesión a las 20:42 y la he dejado encendida.
