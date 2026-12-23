# Portal de clientes — MVP

## Objetivo
Construir un portal web para que cada empresa cliente consulte indicadores, explicaciones y reportes de su operación mediante una membresía.

## Alcance inicial
1. **Tomografía:** vista general de los tableros disponibles.
2. **Radiografías:** ficha individual de cada indicador, con definición, periodo, fórmula documentada, interpretación, evidencia y limitaciones.
3. **Tycoon:** simuladores de escenarios empresariales, expansión y capacidad productiva. Los resultados se identificarán como simulaciones y no como pronósticos garantizados.
4. **Empleados:** indicadores laborales únicamente cuando existan datos suficientes y permisos apropiados.
5. **Finanzas:** entradas, salidas y flujo de efectivo; no se presentará utilidad sin costos comparables y validados.
6. **Inventario:** existencias, movimientos y abastecimiento cuando las fuentes estén conciliadas.
7. **Inteligencia:** hallazgos, anomalías y oportunidades con evidencia.
8. **Reportes:** informes periódicos e históricos.

## Primera entrega
- Acceso privado de clientes.
- Una empresa piloto: Las Curvas de la Sirena.
- Tomografía con indicadores comerciales ya validados.
- Radiografías para explicar los indicadores disponibles.
- Reporte semanal.
- Módulos incompletos claramente identificados como pendientes.

## Principios de producto
- Los indicadores deben ser reproducibles y trazables a sus fuentes.
- No confundir correlación con causalidad.
- No presentar anomalías como pérdidas comprobadas.
- No calcular utilidad, margen o productividad con datos incompletos.
- Separar la información de cada empresa cliente.
- Aplicar permisos de acceso y mínimo privilegio.
- Mantener el motor de análisis y las reglas propietarias fuera de este repositorio público.
- No almacenar contraseñas, tokens, claves, bases de datos de clientes ni archivos operativos en este repositorio.

## Estrategia de infraestructura inicial
Se evaluarán servicios gratuitos para prototipo y validación. La versión gratuita no se considerará infraestructura de producción ni se prometerá disponibilidad continua. Antes de incorporar datos reales se validarán autenticación, aislamiento entre clientes, copias de seguridad y condiciones de privacidad.

## Fuera del alcance del MVP
- Nómina y evaluaciones individuales de empleados sin permisos y fuentes verificadas.
- Pronósticos garantizados de ventas o utilidad.
- Automatización de decisiones empresariales sin revisión.
- Exposición del código del motor de Inteligencia Económica.

## Estado
Documento de planificación. No implica que los módulos estén implementados ni que el portal esté publicado.
