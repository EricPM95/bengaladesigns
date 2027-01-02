# JUBOOK · 5. El plan (propuesta para decidir)

Sale de los documentos 1 a 4 de esta carpeta. Fecha: 2-ene-2027. Nada de esto está decidido ni programado.

## La idea en una frase
**«Vuelves del viaje y tu libro ya está hecho»**: montado con tu ruta de verdad, tus fotos en el sitio donde las hiciste y lo que has ganado. Tú solo retocas y pides.

## Primera versión (lo mínimo para enamorar)
**Entra:**
- El libro se monta solo: portada, sello del pasaporte, «cómo llegamos», un capítulo por día (mapa sencillo, paradas en orden, tus fotos en cada una), lo ganado, «el viaje en números» y créditos.
- Un solo estilo, muy cuidado (mármol, dorado y azul noche). Textos cortos ya preparados, en pasado, que se pueden cambiar.
- Retoques sencillos: cambiar, quitar y recortar fotos; cambiar la plantilla de una página; reordenar; escribir.
- Vista previa página a página, con aviso de «esta foto saldrá borrosa».
- Un formato: **cuadrado 21 × 21 cm, tapa dura**, desde 48 páginas.
- Pedido y pago del libro impreso, y seguimiento del envío.
- Solo fotos tuyas y las de Eric, y dibujos nuestros.

**Espera para después:**
1. Más estilos y textos escritos con IA.
2. Libro entre varios (cada uno elige qué fotos aporta).
3. Tapa blanda, otros tamaños y apertura plana.
4. Enlace privado para compartirlo; PDF digital de pago.
5. Libro de varios viajes («mi año»), códigos QR con la historia de un sitio, vídeo.
6. Edición en ordenador (web).

## Pantallas que tiene que dibujar Claude Design (primera versión)
| N.º | Pantalla | Qué enseña |
|---|---|---|
| 1 | Entrada al JUBOOK | Sustituye a «PRÓXIMAMENTE»: portada con tu foto, «Tu libro ya está hecho», [Ver mi libro], precio desde |
| 2 | Montando tu libro | Los pasos mientras se prepara (días, fotos, mapa) |
| 3 | Pocas fotos | Qué pasa si hay pocas: cuántas faltan y [Añadir fotos] |
| 4 | El libro (vista de conjunto) | Páginas en miniatura, mover, añadir, quitar; contador de páginas y precio |
| 5 | Editar una página | La página grande y sus acciones: foto, plantilla, texto, quitar |
| 6 | Elegir foto | Las fotos de esa parada, del día y de la galería; cuáles ya están usadas |
| 7 | Recortar una foto | Mover y ampliar; aviso de baja calidad |
| 8 | Escribir | Título, pie de foto y texto del día |
| 9 | Elegir plantilla | Las plantillas de página disponibles |
| 10 | Portada | Foto, título y color del lomo |
| 11 | Revisar antes de pedir | Pasar páginas como un libro; avisos pendientes; «he revisado los textos» |
| 12 | Entrega | Nombre, dirección, teléfono y, en México, Argentina y Chile, número fiscal |
| 13 | Pagar | Libro, páginas de más, envío, aviso de aduana fuera de la UE y total |
| 14 | Pedido hecho y seguimiento | Estados (preparando, imprimiendo, enviado, entregado) y enlace de envío |
| 15 | Mis libros | Borradores y pedidos; [Pedir otro igual] |
| 16 | Problemas | «Ha llegado mal» y cancelar |
| 17 | Las páginas del libro | **Lo más importante:** portada, sello, cómo llegamos, mapa del día, 4-6 plantillas de fotos, logros, números, créditos y contraportada |

## Antes de programar (lo hace Eric, con mi ayuda)
1. Mirar cuántos pidieron el aviso (`travelers.avisar_libro_en`).
2. Pedir muestras de 48 páginas a Peecho y Lulu (y precios a Gelato).
3. Preguntar al gestor por el IVA y las ventas fuera de la UE.
4. Aclarar los derechos de las fotos de la app (60 de Roma sin autor apuntado).
5. Decidir lo de abajo.

## Tandas de Code, en orden (2-3 puntos cada una)
| Tanda | Qué se hace |
|---|---|
| J2 | Prueba de imprenta: las plantillas base y un PDF de un viaje inventado que cumpla lo que pide la imprenta. Se imprime y se mira |
| J3 | «El libro se monta solo»: reparto de días, paradas y fotos, y guardar el borrador (migración nueva, con «Empezar de cero») |
| J4 | Mapa propio para imprimir (OpenStreetMap) y páginas de logros, sello y números |
| J5 | Vista del libro y edición de página (fotos, recortar, plantilla) |
| J6 | Textos, portada, reordenar y avisos de calidad |
| J7 | PDF en el servidor y copia propia de las fotos del libro |
| J8 | Pago (pasarela, fuera de Apple/Google) y datos de entrega, con privacidad |
| J9 | Pedido a la imprenta (pruebas), seguimiento y avisos |
| J10 | Repaso entero, libro de verdad de principio a fin y abrirlo a pocas personas |

Aparte, sin ser del libro: revisar el uso de Open-Meteo y el plan de Supabase.

## Preguntas para Eric (con mi propuesta)
| # | Pregunta | Propuesta | Por qué |
|---|---|---|---|
| 1 | ¿Dentro de Jutrip o aparte? | Dentro | Las fotos y la ruta ya están; no se esquiva ninguna norma saliendo |
| 2 | ¿Imprenta? | Peecho, Lulu de reserva, **tras ver muestras** | Precios públicos y API |
| 3 | ¿Tapa y tamaño? | Tapa dura, 21 × 21 cm | Un solo formato; la blanda sale cara de enviar a México (38,54 €) |
| 4 | ¿Precio? | **44,90 € el de 48 páginas, envío incluido** a España y México; 0,40 € por página de más | Ver cuentas abajo. Otros países, con suplemento de envío |
| 5 | ¿Qué es gratis? | Ver el libro montado y retocarlo; se paga al imprimir | Enamora antes de cobrar |
| 6 | ¿Hace falta el pase? | No para el libro. Las páginas de logros salen solo si hubo pase | Los logros son del pase |
| 7 | ¿PDF digital? | No en la primera versión | Obliga a la compra de Apple/Google y a resolver dudas |
| 8 | ¿Países al empezar? | España y resto de la UE; México después de recibir una muestra | Menos aduanas y reclamaciones |
| 9 | ¿IA en los textos? | No al principio | Los textos preparados bastan; menos coste y privacidad |
| 10 | ¿Cuánto guardar las fotos del libro? | 12 meses tras el pedido, y decirlo | Reimpresiones sin gastar de más |
| 11 | ¿Borrar el viaje borra el libro? | Un libro ya pedido se conserva; un borrador, no | Hay que ponerlo en la privacidad |

### Cuentas del precio (propuesta 4), tapa dura, 48 páginas, España
| Concepto | Euros | De dónde |
|---|---|---|
| Precio de venta (con IVA) | 44,90 | Propuesta |
| Imprimir y enviar (Peecho, con el impuesto de su calculadora) | −24,46 | Documento 3 |
| IVA de la venta | −1,73 si fuera 4 % · **−7,79 si fuera 21 %** | Sin confirmar: preguntar al gestor |
| Cobro con tarjeta (≈1,5 % + 0,25) | −0,92 | Supuesto |
| Almacén, PDF y mapas | −0,50 | Estimación |
| **Queda** | **17,29 (al 4 %) o 11,23 (al 21 %)** | Antes de devoluciones, reimpresiones y tu tiempo |

Para comparar: FindPenguins vende 50 páginas por 47,99 € + 4,99 € de envío (documento 2).
