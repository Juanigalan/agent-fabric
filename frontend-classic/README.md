# Agentic Fabric · MVP de rediseño

Aplicación web de demo para el rediseño integral de Agentic Fabric bajo el flujo de seis etapas definido en `Agentic_Fabric.md`:

**Discovery → Analysis → Genesis → Implementation → Validation → Closure**

> ⚠️ **Demo · DATOS FICTICIOS**: todo el contenido es ilustrativo. No se ejecutan acciones reales contra sistemas externos.

## Ejecutar

No requiere build.

```bash
cd frontend-classic
npm start
```

Abrir `http://localhost:3000`.

También puede servirse con Python:

```bash
cd frontend-classic
python3 -m http.server 3000
```

## Flujo de la demo

1. Seleccionar un perfil de interfaz.
2. El proyecto demo "Gestión de solicitudes internas" se carga automáticamente.
3. Recorrer las seis etapas desde el dashboard o la barra lateral.
4. Revisar el ciclo Copilot ↔ Devin en **Tareas y agentes**.
5. Explorar trazabilidad, evidencias y prototipo navegable.

## Perfiles de interfaz

- **Solicitante de negocio:** define la necesidad y aprueba alcance.
- **Analista / Orquestador:** planifica y revisa como Copilot.
- **Investigador técnico:** ejecuta tareas como Devin.
- **Arquitecto:** diseña la solución objetivo y aprueba Genesis.
- **Aprobador:** aprueba transiciones críticas y cierre.

> Estos son perfiles de interfaz sujetos a validación, no roles oficiales de Santander.

## Capacidades del MVP

- Dashboard con estado del proyecto demo y etiquetas REAL / SIMULADO / PENDIENTE.
- Seis etapas navegables con propósito, responsable, entregables y aprobaciones.
- Contratos de tarea Copilot-Devin con estados y evidencias.
- Iteración focalizada: ejemplo de profundización sobre notificaciones.
- Trazabilidad básica con IDs estables y grafo de relaciones.
- Prototipo navegable de 4 pantallas (listado, alta, detalle, aprobación) con comentarios.
- Persistencia local en `localStorage`.
- Exportación demo de JSON y Markdown.

## Estado de integraciones

| Capacidad | Estado |
|---|---|
| Servidor de desarrollo | REAL (Express) |
| Persistencia local | REAL (localStorage) |
| Proyecto demo y datos | SIMULADO |
| Análisis de repositorio legacy | SIMULADO |
| Integración con backend Java | PENDIENTE |
| Exportación ZIP | PENDIENTE |

## Documentación

Ver en la raíz del repositorio:

- `IMPLEMENTATION_STATUS.md`
- `DEMO_WALKTHROUGH.md`
- `CHANGELOG_MVP.md`

## Diseño

Interfaz sobria, responsive y con contraste legible, basada en los colores institucionales de Softtek:

- Azul profundo `#00497B`
- Verde `#8EC44B`
