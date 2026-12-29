# IE — Auditoría e implementación frontend V1
Fecha: 2026-12-28

## Alcance y límites
- Repositorio: `Hugonator19/Inteligencia-economica`.
- Rama base: `portal-integration-v1`.
- Rama de trabajo: `audit-frontend-v1-implementation-2026-12-28`.
- Alcance ejecutado: cambios exclusivamente en frontend.
- Sin cambios en backend, motor IE, bases de datos, credenciales, infraestructura, rama `main` ni despliegues.
- Sin merge ni creación de pull request.

## Correcciones implementadas
1. Formato de importes: el portal conserva dos decimales MXN y muestra como no disponible cualquier valor nulo, vacío o no numérico.
2. Rankings de productos/categorías: se excluyen importes faltantes del ordenamiento; no se convierten a cero. Se informa cuántos registros fueron omitidos.
3. Periodo del ranking: el texto ahora indica el comportamiento predeterminado de la API (último mes completo), en lugar de describirlo como agregado sin filtro temporal.
4. Actualización del resumen: usa `updated_at` y, como alternativa, `loaded_at`.
5. Gráfica diaria: el tooltip identifica fuente y estado; la leyenda muestra rango visible, periodo general, estado y cobertura informada por el servidor (`source_rows`, `partial_month_rows`). No presenta ingresos como utilidad.
6. Autenticación: el formulario identifica el correo electrónico, que es el identificador aceptado por el endpoint de login.
7. Sesión: el cambio de contraseña pasa por el manejador autenticado; las descargas detectan HTTP 401 y limpian la sesión.
8. Analítica del sitio: se desactivó el envío de eventos a una ruta que no existe en el backend inspeccionado. El panel administrativo informa que la analítica no está disponible, sin inventar métricas ni mostrar ceros.
9. Privacidad: el texto de consentimiento explica que la analítica aún no está habilitada.

## Validación realizada
- Comparación GitHub contra `portal-integration-v1`: 7 commits por delante, 0 por detrás.
- Archivos modificados: `assets/js/portal.js`, `assets/js/sitio.js`, `index.html`.
- Verificación estática posterior: confirmados los cambios de importes, filtros de faltantes, fallback de fecha, metadatos de gráfica, manejo 401 y ausencia de llamadas frontend a los endpoints de analítica no disponibles.
- Estado de checks del último commit: no se reportan checks automatizados.
- No se ejecutaron pruebas reales de navegador, consola, red, responsive ni autenticación contra el API. No se declara validación end-to-end.

## Bloqueos que requieren backend o validación de servidor
1. Analítica multiempresa: el backend inspeccionado mantiene acoplamiento a un tenant/esquema concreto; necesita resolución de fuente por tenant.
2. Contrato de calidad: la API debe distinguir sin datos, cero real, faltantes, cobertura parcial y datos no conciliados; no debe convertir ausencia en cero.
3. Acceso de plataforma: el acceso administrativo auditado a una empresa no equivale a membresía; el backend debe definir explícitamente cómo autoriza la lectura analítica de plataforma.
4. Administración: faltan endpoints de analítica del sitio, directorio detallado de usuarios/membresías, bitácora consultable y salud de fuentes.
5. Sesiones: se requiere estrategia de revocación/expiración consistente y política tras cambio o restablecimiento de contraseña.
6. Archivos: el servidor debe inspeccionar firma y contenido real del archivo, no confiar solo en extensión o MIME declarado.
7. Rankings: conviene devolver periodo efectivo y metadatos de fuente en la respuesta para evitar depender de supuestos del frontend.

## Pendiente de validación manual
- Login con correo válido e inválido; usuario sin empresas; una y varias empresas.
- Acceso de administrador de plataforma y lectura de analítica autorizada.
- Cambio y recuperación de contraseña, expiración 401 y descarga de documentos.
- Navegación por las 18 tarjetas y confirmación de estados reales.
- Tooltips con ratón, teclado y pantalla táctil; rangos y metadatos.
- Viewports móviles, tablet y escritorio; consola y pestaña Network.
- Verificación del despliegue de GitHub Pages y del API en un navegador real.

## Segunda ronda de correcciones
10. Fallos parciales de endpoints: un error en el detalle diario, productos o categorías ya no descarta los KPI que sí llegaron correctamente en el resumen. Cada bloque informa su propia indisponibilidad.
11. Rankings: los tooltips incluyen el periodo efectivo y la fuente.
12. Contexto de plataforma: al abrir una empresa desde el directorio global, el frontend no intenta consultar analítica de tenant. Informa que el acceso administrativo auditado no concede por sí mismo permiso a los datos. El contexto se limpia al salir y no altera la autorización del servidor.
13. Privacidad: el aviso de cookies y la página de privacidad aclaran que la analítica no está activa actualmente y que una eventual activación futura requerirá aceptación.
14. Configuración: se eliminó un separador duplicado en el formulario de ajustes.

15. Accesibilidad del acceso: el diálogo de login contiene el foco con Tab/Mayús+Tab, se cierra con Escape, devuelve el foco al disparador al cerrarse y mueve el foco al encabezado del portal después del login; al cerrar sesión devuelve el foco al acceso.
## Revisión estática adicional
- Se inspeccionaron los cinco scripts JavaScript del frontend.
- Comprobación estructural de delimitadores en los cinco scripts: balance correcto. Esto no sustituye un parser/compilador de JavaScript ni una ejecución en navegador.
- Verificaciones de presencia: precisión monetaria a dos decimales; exclusión de importes faltantes; tolerancia a fallos parciales de detalle; supresión de analítica en contexto de plataforma; manejo 401 en descargas; formulario de correo; ausencia de llamadas a rutas de analítica no implementadas. Todas las comprobaciones estáticas definidas pasaron.
- Los usos de `innerHTML` encontrados construyen cadenas constantes o datos locales explícitamente ficticios de la demo; no se identificó en esa inspección una interpolación de datos de clientes en HTML.
- La analítica opcional del sitio permanece desactivada en el frontend; no se envían eventos a la API.

## Estado de cierre
Implementación frontend parcial aplicada en rama aislada. La segunda ronda conserva KPI de resumen cuando fallan endpoints secundarios y evita consultas analíticas desde el contexto de acceso administrativo global. No está lista para publicarse ni puede considerarse V1 terminada hasta resolver los bloqueos de backend y completar las pruebas manuales. La rama base permanece intacta.
