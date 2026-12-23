# Agentic Fabric MVP · Changelog

**Rama:** `mvp/agentic-fabric-rediseno`  
**Fecha:** 23 de diciembre de 2026

## Resumen

Rediseño integral del frontend de Agentic Fabric para adoptar el flujo de seis etapas definido en `Agentic_Fabric.md`: Discovery, Analysis, Genesis, Implementation, Validation y Closure.

## Archivos modificados

### Frontend (`frontend-classic/`)

| Archivo | Cambio | Notas |
|---|---|---|
| `index.html` | Reescrito | Carga solo `styles.css` y `app.js`. Se eliminaron scripts legacy. |
| `styles.css` | Reescrito | Nuevo diseño sobrio, responsive, tokens consistentes, estados de foco y contraste. |
| `app.js` | Reescrito | Nueva aplicación con dashboard, 6 etapas, ciclo Copilot-Devin, trazabilidad, evidencias y prototipo navegable. |
| `server.js` | Sin cambios funcionales | Se mantiene como servidor de desarrollo. |
| `package.json` | Sin cambios | Scripts `start` y `test` existentes. |
| `README.md` | Pendiente de actualización | Se deja para actualización futura. |

### Archivos legacy renombrados (preservados como punto de retorno)

- `app.js` → `app-legacy.js`
- `styles.css` → `styles-legacy.css`
- `index.html` → `index-legacy.html`

### Documentación nueva en raíz

- `IMPLEMENTATION_STATUS.md`: inventario de capacidades con etiquetas REAL / SIMULADO / PENDIENTE.
- `DEMO_WALKTHROUGH.md`: guion de demo de 5-7 minutos.
- `CHANGELOG_MVP.md`: este archivo.

### Backend (`backend/`)

- Sin cambios en este MVP. Queda pendiente la integración real.

## Funcionalidades reutilizadas

- Servidor Express de desarrollo (`server.js`).
- Persistencia local mediante `localStorage`.
- Estrategia de exportación mediante `Blob` y descarga del navegador.

## Funcionalidades nuevas

- Dashboard con proyecto demo, estado de etapas y tabla de conexiones.
- Navegación de seis etapas con barra de progreso.
- Pantallas de Discovery, Analysis, Genesis, Implementation, Validation y Closure.
- Ciclo Copilot-Devin con contratos de tarea, hallazgos e iteración focalizada.
- Trazabilidad básica con IDs estables (AF-REQ, AF-TASK, AF-FIND, etc.) y grafo de relaciones.
- Prototipo navegable de 4 pantallas con comentarios y solicitudes de cambio.
- Caso demo ficticio de gestión de solicitudes internas.
- Etiquetas visibles REAL / SIMULADO / PENDIENTE.

## Funcionalidades pendientes

- Integración con backend Java real.
- Exportación de paquete ZIP (se ofrece JSON/Markdown individual en demo).
- Pruebas automatizadas del nuevo frontend.
- Editor de arquitectura interactivo (conservado en `app-legacy.js` pero no conectado).

## Cómo iniciar

```bash
cd frontend-classic
npm start
```

Abrir `http://localhost:3000`.

## Notas de seguridad

- No se ejecutan acciones reales contra sistemas externos desde el modo demo.
- No se almacenan secretos ni API keys en frontend.
- Los datos del demo se guardan solo en `localStorage` del navegador.
