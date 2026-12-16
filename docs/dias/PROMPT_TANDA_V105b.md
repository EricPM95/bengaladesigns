# V105b · Las escalas en DÍAS y en HOY

Tanda de 4 puntos. Usa los datos de escalas de la V105a.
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

## 1. Bloque del vuelo en DÍAS (Design «Llegada a Roma» › A4, A4b y A4c)
- A4: 1 escala, un punto en la línea con «MXP · 1 h 30». A4b: 2 escalas, un punto por escala. A4c: la vuelta con escala. Sutil: no ocupa más que hoy.
- Sin pase: «Añade tus tarjetas de embarque (2)» con candado (lleva a la página del pase, como ahora).
- Con pase y todas guardadas: QR dorado arriba y «Tarjetas de embarque guardadas» (como «Billete QR» Q1). Si faltan: «1 de 2 guardadas · + Añade la otra». Al tocar el QR, la lista de tarjetas (una por vuelo).

## 2. La llegada en HOY con escala (Design «La llegada en HOY» › L1e, L2e y L3e)
- L1e, antes de salir: el billete de todo el viaje con el punto de la escala; el QR es el del PRIMER vuelo.
- L2e, ya en la escala: «En Milán · Tu siguiente vuelo sale 09:55 · quedan 1 h 10», con el billete y el QR del SEGUNDO vuelo. Cambia sola al pasar la hora de llegada del vuelo 1.
- L3e, escala justa (menos de 45 min tras cambiar a mano la hora del vuelo 1): aviso ámbar «Tu escala en Milán se queda en 30 min · Ve directo a tu puerta».
- La llegada al destino se calcula con el ÚLTIMO vuelo de la ida. Avisos de retraso por cada vuelo.

## 3. La vuelta en HOY con escala (Design «La vuelta en HOY» › VL1e y VL2e)
- VL1e: «Sal hacia el aeropuerto» se calcula con el PRIMER vuelo de la vuelta; QR de ese vuelo.
- VL2e: en la escala, «Tu vuelo a Barcelona sale 19:30 · quedan 1 h 05», billete y QR del segundo vuelo.
- Solo avión por ahora (tren y bus de ida y vuelta, sin escalas).

## 4. HOY, día de vuelta: nada apretado
- La tarjeta de la vuelta y lo de debajo («Aún te queda tiempo…», «Sal hacia el aeropuerto…», lugares pendientes) con su aire y con scroll si no cabe. Nada pegado al menú de abajo.

Al terminar esta tanda: commit y push (sin --force), apunta lo decidido en `docs/dias/DECISIONES_V105b.md`, capturas a 390 px en `docs/dias/V105b_capturas/`, y **sigue con la siguiente tanda sin esperar**. No apagues el PC todavía.
