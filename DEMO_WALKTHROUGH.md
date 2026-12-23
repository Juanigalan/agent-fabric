# Agentic Fabric MVP · Guion de demo (5-7 minutos)

**Proyecto demo:** Gestión de solicitudes internas  
**Objetivo:** mostrar el recorrido Discovery → Analysis → Genesis → Implementation → Validation → Closure con el caso ficticio de modernización de un proceso legacy.

## 1. Inicio y selección de perfil (30 s)

1. Abrir `http://localhost:3000`.
2. Ver el banner **DEMO / DATOS FICTICIOS**.
3. Seleccionar un perfil, por ejemplo **Analista / Orquestador**.
   - Resultado: se carga automáticamente el proyecto demo.

## 2. Dashboard (45 s)

1. Mostrar el Dashboard.
2. Señalar:
   - Proyecto actual y modo **SIMULADO**.
   - Etapas completadas (5/6).
   - Aprobación pendiente en **Validation**.
   - Tabla de conexiones con etiquetas REAL / SIMULADO / PENDIENTE.
3. Hacer clic en **Ver etapas** o en la barra lateral.

## 3. Discovery (1 min)

1. Navegar a **Discovery**.
2. Explicar:
   - Pregunta central: *¿Qué necesitamos comprender o resolver?*
   - Necesidad, alcance y restricciones editables.
   - Contrato de investigación a Devin con ID, alcance, preguntas y restricciones.
3. Mostrar los entregables visuales `01_Requirement.md` y `02_Discovery_Plan.md`.
4. Avanzar a **Analysis** (ya aprobado en el demo).

## 4. Analysis (1 min)

1. Mostrar hallazgos técnicos con archivo, método y líneas ficticias.
2. Mostrar reglas de negocio identificadas.
3. Explicar el ciclo de iteración:
   - Copilot solicita investigación inicial.
   - Devin entrega hallazgos.
   - Copilot detecta vacío (notificador) y pide **iteración focalizada** (AF-TASK-002).
   - Devin profundiza y completa.
4. Mostrar botón de aprobación (ya aprobado en demo).

## 5. Genesis (45 s)

1. Navegar a **Genesis**.
2. Mostrar arquitectura actual vs. objetivo.
3. Mostrar decisiones de diseño aprobadas.
4. Explicar el diagrama conceptual y la estrategia de transición.

## 6. Implementation (45 s)

1. Navegar a **Implementation**.
2. Mostrar backlog de cambios autorizados con agente responsable.
3. Explicar el contrato de ejecución y los límites de alcance.
4. Enfatizar que las ejecuciones son demo.

## 7. Validation (1 min)

1. Navegar a **Validation**.
2. Mostrar matriz requisito → criterio → prueba → resultado.
3. Señalar que la prueba de seguridad está **No ejecutada**.
4. Aprobar la validación con el botón **Aceptar validación**.
5. Confirmar que el proyecto avanza a **Closure**.

## 8. Closure (30 s)

1. Navegar a **Closure**.
2. Mostrar resumen de alcance, evidencias y riesgos residuales.
3. Mostrar conocimiento reutilizable.
4. Cerrar el proyecto con **Aceptar y cerrar proyecto**.

## 9. Trazabilidad, evidencias y prototipo (1-2 min)

1. Ir a **Trazabilidad**:
   - Mostrar grafo de relaciones.
   - Seleccionar un elemento y ver sus relaciones.
2. Ir a **Evidencias y conocimiento**:
   - Listar entregables.
   - Descargar JSON o Markdown demo.
3. Ir a **Prototipo navegable**:
   - Recorrer las 4 pantallas: listado, alta, detalle, aprobación.
   - Registrar un comentario o solicitud de cambio vinculada a un requisito.

## Cierre

- Recalcar que todo es **demo / datos ficticios**.
- Señalar que el backend Java y la integración real Copilot-Devin están **pendientes**.
- Mostrar que no se ejecutaron acciones reales contra sistemas externos.
