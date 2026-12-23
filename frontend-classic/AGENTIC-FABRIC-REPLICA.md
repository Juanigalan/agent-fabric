# Agentic Fabric · Softtek — Especificación para replicar el proyecto

Documento autocontenido. Describe qué hace la aplicación, cómo está modelada, qué reglas no deben cambiar y qué falta para producción. Sirve para reconstruir el proyecto en otro repositorio con cualquier herramienta o equipo de desarrollo.

---

## 1. Objetivo

Transformar una necesidad de negocio en una **especificación validada, trazable y lista para entregar a una IA o a un equipo de desarrollo**.

```text
Necesidad del cliente
        ↓
Discovery con el cliente (ficha, confirmación, revisión, aprobación)
        ↓
Solución y arquitectura
        ↓
Épicas, historias y criterios de aceptación
        ↓
Validación de decisiones y supuestos
        ↓
READY TO BUILD
        ↓
AI Development Package (.zip)
```

Fuera de alcance: desarrollar el producto final, reemplazar Jira o cubrir todo el ciclo de desarrollo. La aplicación termina en una especificación completa.

---

## 2. Stack y ejecución

- HTML, CSS y JavaScript plano. **Sin build, sin framework, sin dependencias de runtime.**
- Persistencia en `localStorage` del navegador bajo la clave `agentic-fabric-softtek-v3`.
- Pantalla actual, rol y página se guardan bajo una clave de UI y se restauran al recargar.
- Archivos principales: `index.html`, `app.js`, `styles.css`, `vendor/`, `favicon.svg`.

Ejecutar:

```bash
cd agentic-fabric-softtek
python3 -m http.server 8080
```

Abrir `http://localhost:8080`. Puede abrirse `index.html` directamente, pero un servidor local hace que descargas y `localStorage` se comporten de forma consistente.

Prueba de humo existente: `tests/` (recorre rol, discovery, validación, gate y exportación).

---

## 3. Roles y páginas

Página inicial obligatoria: selección de rol. Los cuatro roles trabajan sobre la misma iniciativa.

| Rol | Enfoque | Páginas visibles |
|---|---|---|
| Business / TPO | Necesidad, ficha de Discovery, contexto de negocio, validación de negocio | Discovery con el cliente, Requirements, Validation, Ready to Build |
| Solution Architect | Workflow, capacidades, integraciones, autonomía, arquitectura, seguridad y NFR | Solution, Architecture, Requirements, Validation |
| Developer / Technical | Épicas, historias, criterios, backlog, testing, implementabilidad | Requirements, Validation, Ready to Build |
| Reviewer / Approver | Trazabilidad, estados, supuestos, decisiones bloqueantes y gate final | Validation, Ready to Build |

Los permisos de edición se controlan con `canEdit(seccion)` según el rol. **Hoy el control es solo de frontend** (ver sección 10).

Navegación: barra lateral con las páginas del rol y una guía contextual con el "Siguiente paso sugerido" y el botón **"Retomar aquí"**, que lleva a la página del paso pendiente si el rol tiene acceso.

---

## 4. Modelo de datos

El estado global contiene `initiatives[]` e `initiativeId` (iniciativa activa). Cada iniciativa:

```text
Initiative {
  id:          "AF-<año>-<NNN>"
  title, client, industry, owner, stage: "discovery"
  createdAt, updatedAt            (ISO)
  transcript:  ""                 (legado; la transcripción vigente está en callFicha.transcript)
  prep:        { answers, completedAt }                 (legado, solo migración)
  callFicha:   CallFicha
  discovery:   { problem, objective, users, volume, currentProcess, scope, outOfScope,
                 businessRules, data, constraints, success,
                 statuses: { <mismo campo>: "confirmed"|"proposed"|"assumption"|"missing" } }
  solution:    { summary, workflow[], agents[], integrations[], humanControl,
                 aiRequirements[], provider, risks[], status }
  architecture:{ experience, orchestrator, capabilities[], tools[], dataStore,
                 security, nfr, status }
  epics:       Epic[]
  backlog:     BacklogItem[]
  testing:     { strategy, pocScope, environments, status }
  decisions:   Decision[]
  approvals:   { business, architect, technical, reviewer }   (booleanos por rol)
  history:     [{ date, actor, action }]
}
```

### 4.1 CallFicha (ficha de Discovery con el cliente)

```text
CallFicha {
  status:           "draft" | ...
  version:          número de confirmaciones realizadas
  workRevision:     contador de revisión de trabajo (inicia en 1)
  answers: {
    problem:    { text, impact, team, users }
    case:       { trigger, steps, people, tools, result, example, volume, data }
    exceptions: { frequent, rule, businessRules, constraints }
    scope:      { in, out }
    success:    { expected, currentMetric }
  }
  answerStates:     { <respuesta>: estado }
  openItems:        OpenItem[]
  transcript:       { mode: "none"|..., text, link, authorized: bool, savedAt }
  suggestions:      Suggestion[]
  confirmedSnapshot: null | { reviewId, version, at, role, fields, openItems }
  approvedReview:    null | { reviewId, by, at }
}
```

- `OpenItem`: `{ id, text, blocking: bool, status: "open"|"closed", owner }`. Los pendientes se editan en línea y tienen checkbox **"Bloquea la aprobación"**.
- `Suggestion`: sugerencia generada desde la transcripción. Tipos incluidos: `contradiction` (con `versionA` y `versionB`) y propuestas de campo. **La IA solo sugiere: nunca escribe en un campo confirmado.**

### 4.2 Épicas, historias y criterios

```text
Epic  { id: "EPIC-NN", title, status, source, stories: Story[] }
Story { id: "HU-NNN", title, statement, status, requirement: "REQ-NNN", criteria: Criterion[] }
Criterion { id: "AC-NNN", text }
```

Estados: `confirmed`, `proposed`, `assumption`, `missing`.

### 4.3 Backlog, testing y decisiones

```text
BacklogItem { id: "BL-NN", title, type, priority, estimate, status }
Decision    { id: "DEC-NNN", title, detail, status, blocking: bool }
```

---

## 5. Flujo de Discovery con el cliente

Reunión de 15 minutos con ficha como única fuente.

1. **Ficha.** Se completan las respuestas por sección (problema, caso, excepciones, alcance, éxito). Cada sección tiene estado explícito.
2. **Transcripción opcional.** Se puede cargar un `.txt`, `.docx` o `.pdf` (el PDF se lee en el navegador con `DecompressionStream`). Se limpian marcas de tiempo, encabezados y etiquetas de orador. **La transcripción es solo complemento y no completa preguntas por sí misma.** La carga no analiza automáticamente.
3. **Sugerencias.** Desde la transcripción se generan sugerencias (palabras clave locales). Pueden marcar contradicciones entre la transcripción y la ficha.
4. **Pendientes.** Se agregan pendientes libres. Los bloqueantes impiden aprobar.
5. **Confirmación del contexto.** Valida problema y alcance inicial, crea `confirmedSnapshot` con `reviewId = "REV-<version>"`, invalida `approvedReview` y sube `workRevision`.
6. **Aprobación.** Solo se puede aprobar la revisión vigente (`confirmedSnapshot`), y se niega si quedan pendientes bloqueantes abiertos. Guarda `approvedReview = { reviewId, by, at }`.
7. **Propuesta de épicas e historias.** Se generan desde el alcance de la ficha confirmada (`confirmedSnapshot.fields`). Sin ficha confirmada no se propone nada.
8. **Puente a Discovery.** `syncCallToDiscovery` copia `problem`, `scope` y `outOfScope` a `discovery` sin pisar campos ya confirmados (los omite y lo informa).

Migración: iniciativas anteriores sin `callFicha` se completan con valores por defecto y, si la ficha está vacía, se llenan desde `discovery` y `prep` una sola vez.

---

## 6. Gate de Ready to Build

`readiness(i)` evalúa controles y devuelve `checks`, `done`, `total`, `percent`, `openBlocking`, `assumptions`, `unconfirmedFields`, `level` y `ready`.

Bloqueantes computados: decisiones con `blocking` no confirmadas más pendientes de la ficha con `blocking` y no cerrados. Supuestos y campos sin confirmar se reportan pero no bloquean.

Niveles: `not-ready`, `ready-with-assumptions`, `ready`.

Reglas de exportación:

- No se exporta si `ready` es falso.
- No se exporta si `reviewApproved(i)` es falso. Esto exige que `approvedReview.reviewId` coincida con `confirmedSnapshot.reviewId`.

---

## 7. AI Development Package (.zip)

Estructura:

```text
AI-DEVELOPMENT-PACKAGE-<ID>/
├── 00_MASTER_SPEC.md      (incluye la línea "Revisión exportada: REV-… · aprobada por … el …")
├── BUSINESS/
├── REQUIREMENTS/
├── SOLUTION/
├── QUALITY/
├── DELIVERY/
├── GOVERNANCE/
├── canonical-spec.json
└── BUILD_INSTRUCTIONS.md
```

`BUILD_INSTRUCTIONS.md` exige: implementar solo requisitos confirmados, respetar criterios y arquitectura, no convertir supuestos en decisiones y detenerse ante preguntas bloqueantes.

También existen descargas de `canonical-spec.json` y de la especificación en Markdown.

---

## 8. Reglas de negocio que no deben cambiar

1. **La ficha es la única fuente.** Las demás pantallas derivan de ella (vía snapshot y puente).
2. **La IA solo sugiere.** Nunca confirma ni modifica campos confirmados.
3. **La transcripción es complemento.** No responde preguntas por sí sola.
4. **Exportar solo desde revisión aprobada.** La aprobación apunta a un `reviewId` exacto; cualquier nueva confirmación la invalida.
5. **Bloqueantes impiden aprobar y dejar Ready.**
6. **No se simulan integraciones.** ServiceNow, SharePoint, Graph y modelos de IA están como decisiones o supuestos, no como conexiones falsas.
7. **Supuestos no son decisiones.** Un supuesto se reporta, no se confirma en silencio.

---

## 9. Diseño visual

- Azul profundo `#00497B` y verde `#8EC44B` como acentos de marca.
- Superficies blancas y grises; tipografía sobria, líneas finas.
- Sin gradientes de IA, glassmorphism ni tarjetas decorativas.
- Layout responsive con tarjetas, métricas, `grid-sidebar`, guía contextual y banner de gate.

---

## 10. Pendientes conocidos (qué construir para producción)

1. **Backend y base de datos.** Hoy todo es `localStorage`. Falta una API que persista iniciativas y revisiones.
2. **Permisos verificados en servidor.** `canEdit` y la aprobación son solo de frontend; cualquiera con acceso al almacenamiento puede saltarlos.
3. **Autenticación real.** No hay login; el rol se elige en pantalla.
4. **Revisiones como entidad propia.** Hoy `reviewId` vive dentro de la iniciativa. Falta historial inmutable de revisiones.
5. **Adaptador de IA.** No hay llamadas a modelos. Las sugerencias son palabras clave locales.
6. **Detección de contradicciones real.** Hoy es por palabra clave.
7. **Integraciones.** ServiceNow, SharePoint y Microsoft Graph no están conectados.
8. **Lector de .docx y .pdf robusto.** El PDF usa un lector propio; conviene una librería probada.
9. **Lockup de marca.** Para despliegue oficial, reemplazar el lockup embebido por el recurso autorizado sin modificar proporciones.

Orden sugerido: 1 → 2 → 3 → 4, después 5 a 8.
