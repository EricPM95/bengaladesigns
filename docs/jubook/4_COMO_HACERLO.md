# JUBOOK · 4. Cómo hacerlo

Todo lo de fuera se miró el **2-ene-2027** y lleva su enlace. Los precios cambian: hay que volver a mirarlos antes de decidir. «No confirmado» = no lo he podido comprobar en una página oficial. «Fuente no oficial» = lo dice un tercero. Esto no es asesoramiento legal. Los precios en dólares van sin impuestos.

## Resumen en pocas líneas
1. **Editor:** uno propio, sencillo, con plantillas (no un «Canva»). El PDF lo hace un Chrome sin ventana en el servidor con las mismas plantillas.
2. **Dónde:** dentro de Jutrip. No hacer otra app.
3. **Cobro:** el libro impreso **no** se cobra con la compra de Apple/Google; el libro digital **sí**.
4. **Mapas:** **no usar Mapbox en el libro** sin un permiso de impresión comprado. Mejor mapas dibujados por nosotros con datos de OpenStreetMap.
5. **Coste de funcionamiento:** unos **82 $ al mes con 100 libros** y **471 $ con 1.000**, sin imprimir ni enviar (ver el final).

---

## 1. El editor de páginas (móvil y ordenador) y el PDF

### Las opciones
| Opción | Qué es | A favor | En contra | Licencia y precio |
|---|---|---|---|---|
| **Plantillas propias en HTML/CSS** + Chrome en servidor | Páginas hechas como pantallas de la app; se cambian fotos, textos, orden y plantilla | Se ve igual en móvil, ordenador y PDF. Usa nuestras letras y piezas. Fácil con el dedo | No se puede mover todo libremente. Hay que programarlo | Gratis |
| [Puppeteer](https://raw.githubusercontent.com/puppeteer/puppeteer/main/LICENSE) (Chrome sin ventana) | Convierte la página en PDF | Lo que ves es lo que sale | Pesa y gasta memoria. Dar CMYK o PDF/X: por comprobar con la imprenta | Apache 2.0, gratis |
| [Paged.js](https://raw.githubusercontent.com/pagedjs/pagedjs/main/LICENSE.md) | Ayuda a partir el HTML en páginas | Bueno para texto largo | En un álbum con páginas fijas apenas hace falta | MIT, gratis |
| [react-pdf](https://raw.githubusercontent.com/diegomura/react-pdf/master/LICENSE) | Crea el PDF con piezas de React | No necesita Chrome | Habría que dibujar cada página dos veces (pantalla y PDF) | MIT, gratis |
| [pdf-lib](https://raw.githubusercontent.com/Hopding/pdf-lib/master/LICENSE.md) | Crea o une PDFs | Útil para unir portada e interior | No es un editor | MIT, gratis |
| [Fabric.js](https://raw.githubusercontent.com/fabricjs/fabric.js/master/LICENSE) / [Konva](https://raw.githubusercontent.com/konvajs/konva/master/LICENSE) | Lienzo para mover fotos y textos libremente | Libertad total | Casi todo el editor hay que hacerlo. Libertad total en un móvil cansa. El PDF de imprenta hay que resolverlo aparte | MIT, gratis |
| [Polotno](https://polotno.com/sdk/pricing) | Editor ya hecho, tipo Canva | Rápido de montar. Dice que [funciona en móvil](https://polotno.com/docs/mobile-support) | Cuota fija. Hay que probarlo en iPhone. Su aspecto no es el de Jutrip | Gratis con su marca; **99 $/mes** (un dominio) o **299 $/mes** |
| [IMG.LY CE.SDK](https://img.ly/pricing) | Editor ya hecho, profesional | Muy completo | **Sin precio público**. Se paga por plataforma (web, iOS, Android). La prueba pone marca de agua | Comercial, bajo presupuesto |

### Editores de empresas de impresión
| Opción | Qué ofrece | Precio | Ojo |
|---|---|---|---|
| [Peecho](https://www.peecho.com/solutions/print-api) | Imprime y envía a partir de un PDF. Tiene un creador de libros | Sin cuota por integrarse; se paga lo impreso | Un editor para meter dentro de nuestra app: **no confirmado** |
| [Printess](https://printess.com/) | Editor de fotolibros para insertar | 249 €/mes con 1.000 créditos; un libro de 40 páginas gasta 10 (unos 100 libros). **Fuente de segunda mano, no confirmado** | Cuota aunque no se venda |
| [Aurigma Customer's Canvas](https://www.capterra.com/p/173237/Customer-s-Canvas/) | Plataforma de editor para imprentas | Desde unos 1.000 $ (**fuente no oficial, no confirmado**) | Demasiado grande para empezar |
| Lulu (solo imprime) | No trae editor; pide el PDF ya hecho. Pide fotos a 300 puntos por pulgada y letras dentro del PDF ([guía](https://assets.lulu.com/media/guides/en/lulu-api-file-setup-guide.pdf), vista a través del buscador) | Por libro | Sirve con nuestro editor |

Atarse al editor de una imprenta obliga a imprimir con ella. Con nuestro PDF se puede cambiar de imprenta.

### Recomendación
- **Empezar con plantillas propias:** 3-4 estilos, y en cada página elegir plantilla, cambiar foto, recortar, escribir, quitar y reordenar. Así es «totalmente editable» sin ser difícil.
- El PDF, con Puppeteer en un **trabajo aparte en el servidor** (no dentro de una llamada normal). En Vercel una función tiene como mucho 4 GB y 800 s en el plan Pro, 250 MB de tamaño y 4,5 MB de respuesta ([límites](https://vercel.com/docs/functions/limitations)). El PDF se guarda en el almacén y se da un enlace.
- **Antes de programar en serio:** hacer un libro de prueba, imprimirlo y mirar colores, márgenes y nitidez.
- Si después la gente pide mover cosas libremente, probar Polotno.

---

## 2. ¿Otra app o web (jubook.app) o dentro de Jutrip?

### Las normas de pago
**Apple** ([normas, apartado 3.1](https://developer.apple.com/app-store/review/guidelines/)):
- **Libro impreso:** es una cosa física. **Hay que** cobrarlo fuera de la compra dentro de la app (tarjeta o Apple Pay) (3.1.3(e)). Apple no cobra comisión.
- **Libro digital, PDF, vídeo, estilos de pago:** son contenido digital. **Compra dentro de la app** (3.1.1).
- **Si se vende en una web** y se usa también en la app, hay que ofrecerlo además como compra dentro de la app (3.1.3(b)).
- **Enlaces para pagar fuera lo digital:** en general prohibidos, salvo en EE. UU. y donde haya un permiso especial. Sí se puede escribir a los usuarios por correo, fuera de la app.
- **EE. UU.:** hoy se puede enlazar. Apple no cobra por ello por orden de un juez, pero está en disputa: el Tribunal Supremo [admitió el caso](https://www.supremecourt.gov/docket/docketfiles/html/public/25-1311.html) y la vista es el **11-ene-2027**. Puede cambiar.
- **Unión Europea**, desde el 1-oct-2026 ([página de Apple](https://developer.apple.com/support/communication-and-promotion-of-offers-on-the-app-store-in-the-eu/)):

| Forma de cobrar lo digital en la UE | Normal | Pequeño desarrollador |
|---|---|---|
| Compra de Apple | 26 % | 15 % |
| Otro cobrador dentro de la app | 20 % | 10 % |
| Enlace a una web (ventas en 7 días) | 15 % | 10 % |

Puede haber además otras tarifas de Apple en la UE: **no confirmado**. El [programa de pequeños desarrolladores](https://developer.apple.com/app-store/small-business-program/) (hasta 1 millón de dólares al año) hay que **pedirlo**.

**Google Play:**
- **Físico:** no se usa el cobro de Google ([política](https://support.google.com/googleplay/android-developer/answer/10281818)).
- **Digital:** cobro de Google. Si un producto es sobre todo digital, o se anuncia como digital, también ([misma página](https://support.google.com/googleplay/android-developer/answer/10281818)).
- **Comisión** desde el 30-jun-2026 en la UE, Reino Unido y EE. UU. ([anuncio](https://android-developers.googleblog.com/2026/06/play-expanded-billing.html), [tabla](https://support.google.com/googleplay/android-developer/answer/16954621)): **10 %** hasta 1 millón al año **+ 5 %** si cobra Google. En otros países, otras fechas.
- **Enlaces u otro cobrador:** solo apuntándose a sus programas; la comisión de servicio se sigue pagando.

**Ejemplo:** de 10 € de un libro digital (antes de IVA), con la tarifa de pequeño desarrollador, Apple y Google se quedan unos 1,50 €. De un libro impreso, nada (sí la comisión del banco o pasarela: **no mirada aquí**).

**Duda abierta:** «libro impreso con copia digital de regalo». Google habla de qué parte pesa más; Apple no lo dice claro. **No confirmado**: preguntarlo antes.

### Comparación
| | Dentro de Jutrip | App o web aparte |
|---|---|---|
| A favor | Las fotos, la ruta y la cuenta ya están. La ventana «Tu viaje merece un libro» ya existe. Una sola revisión en las tiendas | Marca propia. Más sitio para editar en ordenador. Serviría para gente sin Jutrip |
| En contra | La app crece. Editar en pantalla pequeña cuesta | Otro alta, otra revisión, más mantenimiento, mover fotos privadas. Las normas de pago **no se esquivan** si hay app. Jutrip hoy sale solo en las tiendas |

**Recomendación:** **dentro de Jutrip**. Vender primero **solo el libro impreso** (sin comisión de tiendas) y, si se quiere, un PDF digital como compra dentro de la app. Más adelante, si mucha gente quiere editar en ordenador, una web jubook.app con la misma cuenta (esto cambia la regla de «solo tiendas»: decisión del dueño).

---

## 3. Cómo hacer lo ambicioso

### Libro que se monta solo
No hace falta IA. Con lo que hay (ver `1_LO_QUE_TENEMOS.md`): portada (destino y fechas), sello, «cómo llegamos», un capítulo por día (mapa, paradas en orden, fotos de cada parada), logros y créditos. La IA no elige fotos al principio: se usa un orden fijo (tu favorito, con hora, sin repetidas) y el viajero cambia.

### Textos con IA
Precios oficiales por millón de «tokens» (trozos de texto) de entrada / salida ([Anthropic](https://platform.claude.com/docs/en/about-claude/pricing)): Haiku 5.5 **0,10 / 0,50 $** (peticiones de menos de 100.000), Sonnet 5.6 **2 / 10 $**, Opus 5.6 **4 / 20 $**. Una foto cuesta un «token» por cada cuadrito de 28×28 píxeles ([fotos](https://platform.claude.com/docs/en/build-with-claude/vision)): una miniatura de 400×300, unos 165.

Estimación **nuestra** por libro: 20.000 de entrada (ruta, textos de los sitios y 80 miniaturas) y 5.000 de salida, **por 3 intentos**:

| Modelo | Coste por libro |
|---|---|
| Haiku 5.5 | unos 0,02 $ |
| Sonnet 5.6 | unos **0,27 $** |
| Opus 5.6 | unos 0,54 $ |

No he comparado otros proveedores. Reglas: la IA **propone** y la persona aprueba; no inventa lo que no está en los datos; sin permiso no se mandan fotos (hay menores). Anthropic pasa a tratar datos de los viajeros: tiene que salir en la privacidad.

### Varios estilos
Las mismas piezas con distinta letra, color y reparto. Cambiar de estilo no borra nada. Empezar con 3.

### Editar entre varios
Hoy **cada persona ve solo sus fotos**. Hace falta:
1. Un «libro del grupo», con un dueño.
2. Cada persona elige **qué fotos aporta** y da su permiso (se puede retirar antes de imprimir). Para menores, lo decide un adulto responsable.
3. Permisos nuevos en la base de datos, probados a fondo.
4. Primera versión sencilla: **cada página la edita una persona cada vez**. Escribir todos a la vez en la misma página es mucho más difícil y pregunta más a la base (ver la regla de consumo de Supabase).

### Versión digital para compartir
Enlace privado y largo, con opción de apagarlo. Sin dirección del alojamiento, localizadores, asientos ni códigos. Fotos ligeras (`_vista`). Sin apellidos ni edades.

### Vídeo del libro
- [Remotion](https://www.remotion.dev/docs/license/pricing): gratis para personas o empresas de hasta 3 personas; si son más, 0,01 $ por vídeo con mínimo 100 $/mes, o 25 $ por persona y mes. El gasto de servidor va aparte.
- Otra vía: montarlo en el móvil (pasar las páginas y grabar). Más barato, pero hay que probarlo en cada teléfono.
- Música: solo con licencia que permita compartir en redes.
- **Dejarlo para el final.**

### Orden propuesto
1. Libro automático + cambios sencillos + PDF. 2. Imprimir y cobrar. 3. Textos con IA y más estilos. 4. Entre varios. 5. Enlace para compartir y vídeo.

---

## 4. Costes y derechos

### Guardar las fotos (Supabase)
Según las reglas del proyecto, hoy se usa el plan gratis ([precios](https://supabase.com/pricing)):

| | Gratis | Pro (desde 25 $/mes) |
|---|---|---|
| Almacén | 1 GB | 100 GB; luego 0,0213 $ por GB al mes |
| Descarga («egress») | 5 GB/mes | 250 GB; luego 0,09 $ por GB |

**Con fotos de unos 2 MB, en 1 GB caben unas 500**, y en 5 GB de descarga, muy pocos libros (cada uno mueve unos 0,65 GB). **Para el libro hace falta el plan Pro**, y seguramente también para las fotos de la app aunque no haya libro.

### Hacer el PDF
Supuesto: 2 minutos con 4 GB y 2 procesadores. Con las tarifas de [Vercel](https://vercel.com/pricing) (0,128 $ por hora de procesador, 0,0106 $ por GB y hora; Pro 20 $/mes) sale **1 céntimo por PDF**. Con 3 por libro, 3 céntimos. El tiempo real hay que medirlo.

### Mapas impresos: el punto delicado
**Mapbox** ([condiciones de producto, 21-jul-2026, 1.7 y 1.9](https://cdn.prod.website-files.com/609ed46055e27a02ffc0749b/6a60463142f6478d57642594_Mapbox%20Product%20Terms%20(July%2021,%202026).pdf)):
- **Prohíbe usar sus mapas en papel o vídeo** salvo lo que dice expresamente: promocionar la propia app (de pasada) y hasta 100 copias digitales de alta resolución en toda la vida de la cuenta, hechas con su herramienta Studio.
- Para vender libros hay que **comprar derechos de impresión** (precio no publicado).
- Además, por defecto no deja descargar ni guardar los mapas.
- Que la [imagen fija](https://www.mapbox.com/pricing) sea gratis hasta 50.000 al mes **no da derecho a imprimirla**. La [guía de atribución](https://docs.mapbox.com/help/dive-deeper/attribution/) habla de cómo citar en papel, pero no sustituye al permiso.

**Alternativas:**
| Opción | Impresión y venta | Coste |
|---|---|---|
| **Mapa dibujado por nosotros** con datos de OpenStreetMap | Permitido citando «© OpenStreetMap» y escribiendo openstreetmap.org/copyright ([guía](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines), [licencia ODbL](https://www.openstreetmap.org/copyright); si se modifican los datos, hay que compartirlos igual) | Trabajo de programación; sin cuota |
| [Geoapify, mapas fijos](https://www.geoapify.com/static-maps-api/) | Dice que se pueden guardar, imprimir y usar en productos comerciales, con créditos | [Plan gratis](https://www.geoapify.com/pricing/) con uso comercial (3.000 créditos al día); de pago desde 59 $/mes |
| [Stadia Maps, mapas guardables](https://stadiamaps.com/terms-of-service/) (30.3) | Hasta 5.000 copias impresas por imagen, también comerciales | De pago |
| Imágenes de los servidores de openstreetmap.org | **No**: prohíben descargas en cantidad ([política](https://operations.osmfoundation.org/policies/tiles/)) | — |

Aviso: «Tu viaje en el mapa» en pantalla sigue siendo Mapbox; esto es solo para PDF, papel y vídeo.

**Recomendación:** dibujo propio y sencillo (calles suaves, la línea dorada y los puntos). Mientras, Geoapify.

### El tiempo que hizo (Open-Meteo)
- El uso gratis es **solo no comercial** ([condiciones](https://open-meteo.com/en/terms)). El histórico para uso comercial pide el plan **Professional** ([precios](https://open-meteo.com/en/pricing)). Precio: **no confirmado** en la página oficial (un [artículo antiguo](https://openmeteo.substack.com/p/api-subscriptions-for-commercial) dice 99 $/mes). Datos con licencia CC BY 4.0: hay que citarlos.
- **Ojo, esto ya pasa hoy:** `server/tiempo.js` usa la dirección gratis de Open-Meteo. Si Jutrip cobra, hay que revisarlo aunque no haya libro.
- Para el libro: salir **sin el tiempo**, o que lo escriba el viajero.

### Letras
Las letras con licencia OFL [se pueden usar en libros que se venden y meter dentro del PDF](https://openfontlicense.org/ofl-faq/). [Google Fonts](https://fonts.google.com/faq) permite uso comercial e impreso. Antes de imprimir: comprobar la licencia de **cada** letra de la app (y guardarla).

### Fotos de la app en un libro que se vende
- **Fotos del viajero:** suyas; hace falta su permiso para imprimirlas y, en grupo, el de cada autor.
- **CC BY y BY-SA:** permiten vender, con autor, licencia y aviso de cambios (recortar cuenta como cambio) ([BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en)). Poner la foto en un libro, como colección, no cambia la licencia del resto; si la foto se **modifica creando una obra nueva** (un montaje), esa obra debe ir con la misma licencia ([preguntas de CC](https://creativecommons.org/faq/)).
- **Unsplash:** permite uso comercial, pero no vender las fotos «sin un cambio importante» ([licencia](https://unsplash.com/license)). En una postal o póster suelto es arriesgado; dentro de un libro, **no confirmado**.
- **Sin autor apuntado (60 en Roma):** **no usarlas**.
- **Recomendación:** primera versión solo con fotos del viajero y de Eric, y nuestros dibujos.

### Cuánto cuesta al mes
**Supuestos (nuestros, sin medir):**
- 40 páginas y 80 fotos por libro.
- Copia propia de las fotos (160 MB) y el PDF (200 MB): **0,36 GB por libro, guardados 12 meses**. Las cifras son las de un año después de empezar (al principio, menos).
- 0,65 GB de descarga por libro (hacer el PDF, imprenta, editar y mirar).
- IA con Sonnet 5.6 (0,27 $). PDF 0,03 $.
- Mapas propios (0 $). Sin el tiempo. Sin vídeo. Editor propio.

| Gasto al mes | 100 libros | 1.000 libros |
|---|---|---|
| Supabase Pro | 25 $ | 25 $ |
| Almacén de más | 7 $ (432 GB) | 90 $ (4.320 GB) |
| Descarga de más | 0 $ (65 GB) | 36 $ (650 GB) |
| IA | 27 $ | 270 $ |
| Hacer PDFs | 3 $ | 30 $ |
| Vercel Pro (plan actual: no confirmado) | 20 $ | 20 $ |
| **Total** | **unos 82 $** | **unos 471 $** |
| Por libro | 0,82 $ | 0,47 $ |

**Aparte:** imprimir y enviar, comisión de cobro, comisiones de tiendas en lo digital, impuestos, arreglos y reimpresiones, y el uso normal de la app (que también gasta del mismo Supabase). Opcionales: Open-Meteo (unos +99 $), Polotno (+99 a 299 $), Geoapify (desde +59 $ si no basta el gratis). Borrando los PDF a los 90 días (se pueden volver a hacer), el almacén baja bastante.

## Lo que hay que decidir o comprobar antes
1. Permiso de mapas: dibujo propio o Geoapify.
2. Pasar a Supabase Pro.
3. Revisar Open-Meteo (ya afecta a la app).
4. Aclarar los derechos de las fotos de la app.
5. Libro de prueba impreso.
6. Preguntar a Apple y Google por «impreso + digital de regalo».
7. Saber cuánta gente pidió el aviso (`travelers.avisar_libro_en`) antes de gastar.
