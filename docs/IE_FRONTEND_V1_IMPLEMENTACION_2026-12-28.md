# IE — Auditoría e implementación frontend V1
Fecha: 2026-12-28

## Alcance y límites
- Repositorio: `Hugonator19/Inteligencia-economica`.
- Rama base: `portal-integration-v1`.
- Rama de trabajo: `audit-frontend-v1-implementation-2026-12-28`.
- Alcance ejecutado: cambios exclusivamente en frontend y documentación de auditoría.
- Sin cambios en backend, motor IE, bases de datos, credenciales, infraestructura, rama `main` ni despliegues.
- Sin merge ni creación de pull request.
- La rama de trabajo se mantiene basada directamente en `portal-integration-v1`; el conteo de commits puede cambiar con cada corrección y debe consultarse en GitHub.
- Archivos modificados: `assets/js/portal.js`, `assets/js/sitio.js`, `index.html`, `privacidad.html` y este documento.

## Correcciones implementadas
1. Formato de importes: el portal conserva dos decimales MXN y muestra como no disponible cualquier valor nulo, vacío o no numérico.
2. Rankings de productos/categorías: se excluyen importes faltantes del ordenamiento; no se convierten a cero. Se informa cuántos registros fueron omitidos.
3. Periodo del ranking: el texto indica el comportamiento predeterminado de la API (último mes completo), en lugar de describirlo como agregado sin filtro temporal.
4. Actualización del resumen: usa `updated_at` y, como alternativa, `loaded_at`.
5. Gráfica diaria: el tooltip identifica fuente y estado; la leyenda muestra rango visible, periodo general, estado y cobertura informada por el servidor (`source_rows`, `partial_month_rows`). No presenta ingresos como utilidad.
6. Autenticación: el formulario identifica el correo electrónico, que es el identificador aceptado por el endpoint de login.
7. Sesión: el cambio de contraseña pasa por el manejador autenticado; las descargas detectan HTTP 401 y limpian la sesión.
8. Analítica del sitio: se desactivó el envío de eventos a una ruta que no existe en el backend inspeccionado. El panel administrativo informa que la analítica no está disponible, sin inventar métricas ni mostrar ceros.
9. Privacidad: el consentimiento y la página de privacidad aclaran que la analítica aún no está habilitada.
10. Fallos parciales: un error en el detalle diario, productos o categorías ya no descarta los KPI recibidos correctamente en el resumen. Cada bloque informa su propia indisponibilidad.
11. Rankings: los tooltips incluyen el periodo efectivo y la fuente.
12. Contexto de plataforma: al abrir una empresa desde el directorio global, el frontend no intenta consultar analítica de tenant. Informa que el acceso administrativo auditado no concede por sí mismo permiso a los datos. El contexto se limpia al salir y no altera la autorización del servidor.
13. Configuración: se eliminó un separador duplicado en el formulario de ajustes.
14. Accesibilidad del acceso: el diálogo de login contiene el foco con Tab/Mayús+Tab, se cierra con Escape, devuelve el foco al disparador al cerrarse y mueve el foco al encabezado del portal después del login; al cerrar sesión devuelve el foco al acceso.

## Validación estática realizada
- Se inspeccionaron los cinco scripts JavaScript del frontend.
- Revisión adicional de login: se eliminó la reapertura anticipada del botón de envío después de recibir el token; permanece deshabilitado hasta terminar la verificación de permisos y la carga de empresas, evitando envíos duplicados durante esa fase.
- Directorio de plataforma: su carga ahora conserva la sesión administrativa ante un fallo recuperable y ofrece un control de reintento; un error al consultar el directorio ya no cierra automáticamente una sesión válida. Corrección por inspección estática, no incidencia reproducida en navegador.
- El estado inicial del panel de analítica coincide ahora con la integración real: no disponible hasta que exista endpoint y servicio activos.
- Recuperación y cambio de contraseña: los formularios ahora impiden envíos duplicados, validan el correo antes de solicitar recuperación, comprueban que exista token antes de restablecer y reactivan sus botones al terminar. No se ha probado el flujo con correo real ni se ha validado expiración/uso único del token en backend.
- Comprobación estructural de delimitadores en los cinco scripts: balance correcto. Esto no sustituye un parser/compilador de JavaScript ni una ejecución en navegador.
- Verificaciones estáticas de precisión monetaria, exclusión de importes faltantes, fallback de fecha, tolerancia a fallos parciales, supresión de analítica en contexto de plataforma, manejo 401, formulario de correo, ausencia de llamadas a rutas de analítica no implementadas y gestión de foco: pasaron.
- Los usos de `innerHTML` inspeccionados construyen cadenas constantes o datos locales explícitamente ficticios de la demo; no se identificó interpolación de datos de clientes en esa revisión.
- La comparación GitHub confirma que la rama se mantiene basada en `portal-integration-v1` y concentra los cambios en cinco rutas; el conteo de commits se consulta dinámicamente para evitar cifras obsoletas.
- No se reportaron checks automatizados para la rama/commit inspeccionado.
- No se ejecutaron pruebas reales de navegador, consola, red, responsive ni autenticación contra el API. No se declara validación end-to-end.


## Tercera ronda — verificación estructural de páginas (solo lectura)
- `index.html`: 124 IDs declarados, sin duplicados; todos los destinos de etiquetas `label[for]` y enlaces internos `href="#..."` resuelven a un ID existente.
- `demo.html`: 17 IDs, sin duplicados; etiquetas y anclas internas resuelven correctamente. La demo mantiene la indicación de datos ficticios.
- `privacidad.html`: 4 IDs, sin duplicados; no se detectaron referencias rotas de etiquetas o anclas.
- En las tres páginas inspeccionadas no se encontraron manejadores inline `on...`; los scripts se enlazan mediante archivos externos.
- El catálogo estático contiene 18 módulos con IDs únicos. Esto confirma presencia estructural, no funcionalidad de los módulos.
- Los dos selectores de portal que no existen en el HTML (`dashSalesModuleStatus` y `salesDashboardData`) son creados dinámicamente por el código; no se consideran referencias rotas.
- El formulario de contacto se gestiona desde `sitio.js`, no desde `portal.js`; no se considera formulario sin manejador.
- La analítica del sitio no realiza solicitudes de red desde `sitio.js` en esta versión. La aceptación/rechazo de analítica no debe interpretarse como medición activa.
- Alcance de esta ronda: inspección estática del HTML y JavaScript obtenidos de la rama. No prueba ejecución DOM, carga real de recursos, comportamiento de formularios ni compatibilidad entre navegadores.

## Bloqueos que requieren backend o validación de servidor
1. **Analítica multiempresa:** el backend inspeccionado mantiene acoplamiento a un tenant/esquema concreto; necesita resolución de fuente por tenant.
2. **Contrato de calidad:** la API debe distinguir sin datos, cero real, faltantes, cobertura parcial y datos no conciliados; no debe convertir ausencia en cero.
3. **Acceso de plataforma:** el acceso administrativo auditado a una empresa no equivale a membresía ni a permiso de datos. En el código inspeccionado, `PlatformAdmin` tiene bypass global para documentos y branding (lectura y escritura); el backend debe sustituirlo por permisos granulares, auditados y de alcance limitado.
4. **Administración:** faltan endpoints de analítica del sitio, directorio detallado de usuarios/membresías, bitácora consultable y salud de fuentes.
5. **Sesiones:** se requiere estrategia consistente de revocación/expiración y política tras cambio o restablecimiento de contraseña.
6. **Archivos:** el servidor debe inspeccionar firma y contenido real del archivo, no confiar solo en extensión o MIME declarado.
7. **Rankings:** conviene devolver periodo efectivo y metadatos de fuente en la respuesta para evitar depender de supuestos del frontend.

## Matriz de pruebas manuales — pendiente
Los casos siguientes son un guion de QA; **ninguno se marca como aprobado** porque no se ha ejecutado en navegador contra un entorno controlado.

| ID | Área | Escenario | Resultado esperado | Estado |
|---|---|---|---|---|
| AUTH-01 | Login | Correo y contraseña válidos | Sesión iniciada; empresa única abre directamente | Pendiente |
| AUTH-02 | Login | Contraseña incorrecta | Error comprensible; no revela si existe el correo | Pendiente |
| AUTH-03 | Login | Usuario sin empresas activas | Acceso denegado con estado explicativo; sin datos de tenant | Pendiente |
| AUTH-04 | Empresas | Usuario con varias membresías activas | Selector muestra solo empresas autorizadas | Pendiente |
| AUTH-05 | Autorización | Intentar abrir tenant no autorizado manipulando URL/estado | Backend rechaza; frontend no basta como control | Backend + navegador |
| AUTH-06 | Sesión | API devuelve 401 durante una operación | Token en memoria descartado y regreso al acceso | Pendiente |
| AUTH-07 | Contraseña | Cambio correcto/incorrecto | Mensaje fiel al servidor; comprobar invalidación de sesiones antiguas | Backend + navegador |
| AUTH-08 | Recuperación | Token vencido, reutilizado o inválido | Rechazo seguro; token de un solo uso | Backend |
| PLAT-01 | Plataforma | Admin abre empresa desde directorio | Acceso queda auditado; no implica permiso analítico automático | Backend + navegador |
| PLAT-02 | Plataforma | Admin intenta consultar analítica sin permiso explícito | API deniega y UI muestra indisponibilidad, nunca datos de otro tenant | Backend + navegador |
| DATA-01 | Resumen | Respuesta válida con importes decimales | Se conservan centavos y moneda | Pendiente |
| DATA-02 | Resumen | Campo nulo, vacío o no numérico | Se muestra no disponible, no cero | Pendiente |
| DATA-03 | Resumen | Resumen correcto y endpoint secundario falla | KPI disponibles permanecen; solo el bloque fallido indica error | Pendiente |
| DATA-04 | Rankings | Ingresos faltantes y ceros reales mezclados | Faltantes excluidos; cero real permanece como cero | Pendiente |
| DATA-05 | Rankings | API cambia periodo efectivo | UI identifica periodo y fuente reales | Backend + navegador |
| DATA-06 | Cobertura | Datos parciales o meses incompletos | Se distinguen cobertura, validación y confianza | Backend + navegador |
| DOC-01 | Documentos | Descarga autorizada | Archivo correcto y nombre/tipo coherentes | Pendiente |
| DOC-02 | Documentos | Descarga con sesión vencida | Manejo 401 y cierre de sesión | Pendiente |
| NAV-01 | Módulos | Abrir cada una de las 18 tarjetas | Cada módulo declara claramente funcional, parcial, bloqueado o no implementado | Pendiente |
| A11Y-01 | Accesibilidad | Login con teclado | Foco contenido, Escape, retorno de foco y orden lógico | Pendiente |
| A11Y-02 | Gráficas | Tooltip con ratón, teclado y toque | Valor, unidad, periodo, fuente, estado y cobertura legibles | Pendiente |
| RESP-01 | Responsive | 360 px, móvil grande, tablet y escritorio | Sin desbordamiento ni controles inaccesibles | Pendiente |
| SEC-01 | Navegador | Revisar consola y Network | Sin secretos, errores inesperados ni solicitudes a rutas inexistentes | Pendiente |
| DEP-01 | Publicación | Abrir GitHub Pages y verificar commit servido | La versión publicada corresponde al commit aprobado | Pendiente |

### Orden recomendado de ejecución
1. **P0 — Seguridad y acceso:** AUTH-01 a AUTH-08 y PLAT-01/02. No probar con datos reales de clientes hasta contar con entorno y cuentas de prueba autorizadas.
2. **P1 — Integridad:** DATA-01 a DATA-06 y DOC-01/02. Usar fixtures sintéticos para nulos, ceros, parciales y fallos de red.
3. **P2 — Experiencia:** NAV-01, A11Y-01/02 y RESP-01.
4. **P3 — Operación:** SEC-01 y DEP-01. La verificación de Pages es solo lectura; no publicar ni modificar configuración durante QA.

## Hallazgos de seguridad pendientes de backend
- El frontend retira el parámetro `reset_token` de la barra de direcciones mediante `history.replaceState` tan pronto como carga el documento. Aun así, el token llega inicialmente en la URL de navegación y puede quedar en registros de acceso del hosting/proxy antes de ejecutar JavaScript. Evaluar en backend un mecanismo de enlace que evite tokens sensibles en query strings, con expiración corta, uso único y protección contra reutilización.
- La interfaz no puede confirmar si el backend invalida JWT/sesiones existentes después de cambiar o restablecer contraseña. Debe verificarse y definirse en backend; cerrar sesión local no revoca otras sesiones.
- No se ha validado con backend que los tokens de recuperación sean de un solo uso, tengan expiración efectiva, no permitan enumeración de correos y se entreguen por un canal configurado.
- La recuperación y el cambio de contraseña ahora bloquean envíos duplicados y reactivan el botón al terminar; esto mejora la interacción, pero no sustituye controles del servidor ni pruebas end-to-end.

## Estado de cierre
La rama contiene correcciones frontend parciales y una matriz de QA reproducible. **No está lista para publicarse ni puede considerarse V1 terminada** hasta resolver los bloqueos de backend y completar las pruebas manuales. La rama base permanece intacta. No se ha creado PR, hecho merge ni realizado despliegue.

## Cuarta ronda — permisos de plataforma y biblioteca (solo frontend + revisión de contrato)
- Se confirmó en el código del backend de la rama `portal-integration-v1` que el helper de documentos permite a cualquier `PlatformAdmin` activo superar la comprobación de membresía. Esto incluye listar, descargar, consultar historial/actividad y, con `manage=true`, subir documentos y nuevas versiones. La ruta de branding también permite a un `PlatformAdmin` leer y modificar la identidad visual de cualquier empresa.
- El endpoint de acceso de plataforma únicamente registra el motivo y devuelve el contexto de la empresa; no crea membresía ni concede un permiso de datos granular. Sin embargo, otras rutas usan el rol global como bypass general. Es una discrepancia de autorización del backend y requiere corrección/decisión explícita del lado servidor; no se modificó el backend.
- En el frontend, el contexto de administrador global ahora se limita a inspección estructural: oculta el acceso a la biblioteca y los controles de carga/versión/actividad; no solicita ni presenta branding del cliente; impide abrir la biblioteca o enviar una carga desde ese contexto. La configuración de contraseña de la cuenta administrativa permanece disponible.
- Al entrar mediante una membresía normal, el acceso a biblioteca vuelve a estar visible. La carga de documentos y la personalización visual siguen mostrándose solo a perfiles `owner`/ `admin`, pero el servidor debe seguir siendo la autoridad definitiva.
- **Bloqueo P0 de backend:** eliminar el bypass global indiscriminado de `PlatformAdmin` en documentos y branding. Definir permisos de lectura y escritura específicos, con motivo, alcance, expiración y auditoría para cada acción sensible. El acceso a un contexto administrativo no debe equivaler a acceso automático a documentos o capacidad de modificar datos del cliente.
- La restricción de interfaz no constituye una barrera de seguridad: las rutas backend siguen siendo invocables directamente con un JWT de plataforma hasta que el servidor aplique autorización granular. No se realizaron llamadas de mutación ni pruebas con datos reales.
- Comprobaciones estáticas de esta ronda: contexto global oculta biblioteca y branding; no ejecuta carga de branding; bloquea apertura/carga de biblioteca y envío de archivos; bloquea envío del formulario de branding; acceso por membresía vuelve a mostrar la biblioteca. Todas pasaron por inspección de código.
- Validación de esta ronda: inspección estática de frontend y código fuente del backend; pendiente ejecutar QA de permisos en entorno controlado. No equivale a prueba end-to-end.

## Quinta ronda — recuperación de navegación, contexto y estados (solo frontend)
- Apertura de empresa por membresía: si la verificación del contexto falla con un error recuperable, el selector de empresas vuelve a mostrarse en vez de dejar la vista vacía.
- Apertura desde administración global: si falla el registro auditado de acceso, se restaura el directorio administrativo y se conserva el estado de sesión para reintentar.
- Descargas: cada operación captura el identificador de empresa y la versión de vista al iniciar; si la persona cambia de empresa, sale o cambia el contexto antes de completar la respuesta/lectura del archivo, el resultado antiguo se descarta y no se dispara la descarga.
- Estados de resumen: el portal distingue explícitamente `ready` y `pending_data`. Cualquier estado distinto y no reconocido se muestra como estado no reconocido, no como ausencia de datos. Esto evita etiquetar futuras respuestas parciales/no disponibles como “Sin datos”.
- Comprobaciones estáticas: se verificó la restauración del selector/directorio en los catches de apertura, el guard de contexto de descargas y el mapeo de estado no reconocido. También se revisaron los 124 IDs de `index.html` (sin duplicados), todos los selectores por ID usados en `portal.js` (sin referencias inexistentes en el HTML) y los botones de portal; los controles públicos se atienden desde `sitio.js`.
- Limitaciones: no se ejecutó un navegador ni se simuló latencia/cambio de tenant; el control de descargas se validó por inspección estática. El comportamiento de permisos sigue dependiendo del backend.

## Sexta ronda — coherencia de propuesta comercial pública
- Se retiraron del catálogo público los importes fijos, mensualidades y la promoción de primer mes sin costo. Las tarjetas conservan los nombres y alcances de cada nivel, pero muestran que el precio y la fecha de inicio se confirman después del diagnóstico.
- Se actualizó el texto legal del pie de página para indicar que precio, alcance, calendario y condiciones se formalizan después del diagnóstico.
- Comprobación estática: no permanecen en `sitio.js` los importes anteriores ni el texto de primer mes sin costo; el bloque de propuesta y el pie de página contienen el mensaje posterior al diagnóstico. Se confirmó que el nombre del piloto no aparece en el HTML público.
- Esta corrección se limita a la presentación pública de precios; no modifica contratos, propuestas enviadas, precios internos ni el alcance operativo de los planes.

## Séptima ronda — estado real de implementación de Ventas
- La API puede confirmar que el resumen de ventas está disponible, aunque los detalles diarios o los rankings fallen por separado. Antes, el portal elevaba ese resultado a “módulo disponible”.
- Ahora el estado de la fuente/resumen se conserva como “Disponible”, mientras que el estado del módulo se muestra como “Disponible parcialmente”; el contador de módulos también lo refleja. Los fallos de detalle siguen indicándose por separado.
- Se ajustó el estado inicial del HTML para que no contradiga el estado dinámico al cargar el portal.
- Comprobación estática: el código separa `statusText` (estado del resumen/fuente) de `moduleStatusText` (alcance parcial del módulo), y el HTML inicial muestra el mismo estado parcial.

## Octava ronda — integridad de recursos y preparación responsive (estática)
- Se recorrieron las referencias locales `src` y `href` de `index.html`, `demo.html` y `privacidad.html` contra el árbol Git de la rama. No se encontraron archivos locales faltantes; el árbol no reportó truncamiento.
- La política CSP de `index.html` limita scripts a origen propio, imágenes a origen propio/data/blob, fuentes a origen propio y conexiones a origen propio + API IE; no se encontraron enlaces con `target=_blank` que omitieran `rel=noopener` porque no hay enlaces externos en pestaña nueva.
- Las hojas CSS conservan breakpoints para móvil, tablet y escritorio, reglas `:focus-visible` y soporte `prefers-reduced-motion: reduce`.
- **Límite:** esta inspección confirma referencias y reglas declaradas, no demuestra que el layout se vea correctamente a 360 px, tablet o escritorio. No se ejecutó navegador, screenshot, pruebas de toque ni lector de pantalla.
