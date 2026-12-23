# Agentic Fabric MVP · Estado de implementación

**Rama:** `mvp/agentic-fabric-rediseno`  
**Fecha:** 23 de diciembre de 2026  
**Documentos de referencia:** `Agentic_Fabric.md` (Marcelo Ignacio Araya Cabello), `AGENTIC_FABRIC_RED_DISENO_MVP_FRIDA.md`, `PROMPT_EJECUCION_FRIDA.md`.

## Alcance del MVP

Rediseño integral del frontend de Agentic Fabric para el flujo **Discovery → Analysis → Genesis → Implementation → Validation → Closure**, con un caso demo navegable de gestión de solicitudes internas.

| Capacidad | Ubicación UI | Origen documento maestro | Estado | REAL / SIMULADO / PENDIENTE | Evidencia de prueba | Limitación |
|---|---|---|---|---|---|---|
| Selección de perfil / rol | Login | Roles de interfaz sugeridos en §8 del rediseño | Existente/reescrita | SIMULADO | Visual | No controla permisos reales |
| Dashboard con proyecto actual | `/dashboard` | §3 Mapa de experiencia | Nueva | SIMULADO | Visual | No conecta con backend Java |
| Navegación de 6 etapas | Barra lateral y barra de progreso | §4 Seis etapas | Nueva | SIMULADO | Visual | Estados editables solo en demo |
| Discovery: intake y contrato a Devin | `/project` → Discovery | §6 Fase 1-2 | Nueva | SIMULADO | Visual | Repositorio y evidencias ficticios |
| Analysis: hallazgos, reglas e iteración | `/project` → Analysis | §7 Ciclo de iteración | Nueva | SIMULADO | Visual | Hallazgos no provienen de código real |
| Genesis: diseño objetivo y decisiones | `/project` → Genesis | §8 Genesis | Nueva | SIMULADO | Visual | Diagrama ilustrativo |
| Implementation: backlog y contrato | `/project` → Implementation | §9 Implementation | Nueva | SIMULADO | Visual | No ejecuta cambios reales |
| Validation: matriz de pruebas | `/project` → Validation | §10 Validation | Nueva | SIMULADO | Visual | Pruebas no ejecutadas realmente |
| Closure: resumen y conocimiento | `/project` → Closure | §11 Gestión del conocimiento | Nueva | SIMULADO | Visual | Cierre solo afecta estado local |
| Ciclo Copilot-Devin con contratos | `/tasks` | §5 Contrato de comunicación | Nueva | SIMULADO | Visual | No hay agentes reales |
| Trazabilidad básica (tabla + grafo) | `/traceability` | §11.2 Identificadores, Anexo D | Nueva | SIMULADO | Visual | Relaciones precargadas en demo |
| Evidencias y conocimiento | `/evidence` | §11 Gestión del conocimiento | Nueva | SIMULADO | Descarga JSON/Markdown demo | Exportación ilustrativa |
| Prototipo navegable 4 pantallas | `/prototype` | §7 Prototipo navegable | Nueva | SIMULADO | Visual + comentarios | Estado local, no backend |
| Persistencia local | localStorage | §11 Persistencia | Reutilizada | REAL | Guarda/restaura estado | Solo en el navegador actual |
| Servidor Express de desarrollo | `server.js` | README anterior | Reutilizado | REAL | Inicia en puerto 3000 | Proxy a backend no activo |
| Integración con backend Java | - | Backend existente | Existente | PENDIENTE | No probado | Requiere Java 21 + base de datos |
| Exportación de paquete ZIP | - | Función anterior | PENDIENTE | PENDIENTE | - | No se reutilizó JSZip en esta versión |

## Leyenda

- **REAL:** funciona con recursos locales reales (servidor, localStorage, lógica de UI).
- **SIMULADO:** datos y comportamiento son ficticios, ilustrativos, no afectan sistemas externos.
- **PENDIENTE:** no implementado o no verificado en este MVP.

## Notas

- Todo el contenido del proyecto demo lleva la etiqueta **DEMO / DATOS FICTICIOS**.
- No se ejecutan acciones reales contra sistemas externos desde el modo demo.
- Las referencias a archivos, clases y líneas de código son inequívocamente ficticias.
