# V105d · El aviso del pase en el día, limpieza de DÍAS y la BATERÍA FINAL

Tanda de 4 puntos y la batería. Es la ÚLTIMA: al acabar, informe y apagar el PC.
Diseños: `C:\\Users\\ERIC\\Downloads\\hoy\\design_v105.zip` (páginas de Claude Design). Antes de empezar haz `git pull`. Todo vale para TODOS los destinos (Roma y Lanzarote).

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- Todo vale para todos los destinos.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan** salvo lo que diga este prompt.
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración, para y dímelo.

## 1. La ventana del pase ya no salta sola (Design «Aviso del pase en el dia», versión A)
- Hoy, al guardar una entrada sin pase, salen de golpe las 3 páginas («Así queda tu día / Con el pase»): confunde. **Nunca se abren solas.**
- Al guardar: la parada se coloca en DÍAS + aviso [Deshacer], como siempre.
- Debajo de la cabecera de ese día (antes de «Mañana»), la franja fina A (crema, borde dorado suave, reloj pequeño dorado, cruz) con el texto: **«Puedes ahorrarte 40 min este día · Ver cómo ›»** (los minutos, los de verdad). **No nombra el pase** (el pase sale solo dentro de las 3 páginas). Reloj, no candado. Solo si ahorra 10 min o más, una vez por viaje; la cruz la quita.
- Al tocar «Ver cómo», las 3 páginas: **no pasan solas**, con puntos abajo, se desliza adelante y atrás, flecha atrás y cruz.

## 2. Sin sonido en esas 3 páginas
- Quita `sonar('ventana_pase')` de `src/components/pase/VentanaDelPase.tsx` (página 2). La animación se queda. En el estudio de sonidos puede seguir.

## 3. Cabecera del día en DÍAS
- Fuera «Hoy es un día completo: te recomendamos madrugar.» (`TEXTO_DIA_COMPLETO`, `src/lib/diaCompleto.ts` / `DayList.tsx`), con y sin pase. Si hay otros consejos así en la cabecera del día, quítalos y dime cuáles.

## 4. Aire entre bloques en DÍAS
- Más espacio encima de «☀ MAÑANA», «TARDE» y «NOCHE», también cuando hay franja o bloque del vuelo encima: que se vea que la cabecera es un bloque y las paradas otro.

## 5. BATERÍA COMPLETA (después de todo)
- `node scripts/destino/bateriaParalela.mjs navegador=2 conc=3 salida=docs/dias/_bateria.json` (prioridad baja), y `pruebaV100_rutas`.
- Tabla de las que fallen: prueba · nº de fallos · ¿fallo de la app o prueba vieja? · qué es. Arregla lo claro y pequeño; lo demás ❌ con motivo.

## Al terminar TODO
- Commit y push (sin --force). Cierra servidores y navegadores de prueba.
- Escribe en `docs/dias/INFORME_V105.md` el **informe punto por punto (✅ / 🟡 / ❌) de V105a, V105b, V105c y V105d**, y la tabla de la batería, en palabras sencillas. Súbelo también.
- **Cuando todo esté subido, apaga el PC:** `shutdown /s /t 60` (Eric lo pide hoy; es la única vez).
