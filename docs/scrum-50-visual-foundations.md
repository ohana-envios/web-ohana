# Base visual de envíos

Se conserva Plus Jakarta Sans y la identidad verde de Ohana. El listado usa columnas alineadas y filtros de dos columnas (una hasta 600 px). El detalle se abre en un diálogo nativo con fondo al 62 %, cierre por Escape, fondo o botón, bloqueo del fondo y devolución del foco.

## Lectura
Entrega y destinatario primero; retiro, contenido y fechas en secciones propias. Los iconos acompañan títulos y no sustituyen texto. No se infieren fechas, teléfonos ni estados faltantes.

## Reglas
- Texto base 16 px; etiquetas 14 px; encabezado del detalle 20–24 px.
- Espaciado de 4, 8, 12, 16, 24 y 32 px.
- Controles de al menos 44 px; radios 12 px en controles y 20 px en el panel.
- Pendiente: ámbar (#805400 sobre #fff3cd).
- En ruta: azul (#17569b sobre #e5efff).
- Entregado: verde (#0a5b42 sobre #e3f2ea).
- Cancelado/no entregado: rojo; reprogramado: ocre. Siempre se muestra el nombre del estado.
- El color verde de acciones se reserva para la identidad y la acción principal.

## Revisión local
/shipments-preview.html, disponible únicamente mediante Vite en desarrollo, usa datos ficticios de consulta. No forma parte del acceso autenticado ni consulta la API.

## Validación
Build web y TypeScript correctos. Suite funcional existente: 52 pruebas. Compilación móvil iOS/Android verificada; la prueba en dispositivo queda pendiente. La revisión en staging debe cubrir filtros, abrir/cerrar modal con ratón y teclado, etiquetas, comprobantes e historial según rol.
