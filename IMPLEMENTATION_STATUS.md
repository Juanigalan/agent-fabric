# Agentic Fabric MVP · Estado de implementación

**Rama:** `mvp/agentic-fabric-rediseno`  
**Fecha:** 23 de diciembre de 2026  
**Documentos de referencia:**
- `Agentic_Fabric.md` (Marcelo Ignacio Araya Cabello)
- `AGENTIC_FABRIC_RED_DISENO_MVP_FRIDA.md`
- `PROMPT_EJECUCION_FRIDA.md`
- `design.md` y capturas del paquete `Descargar paquete completo para Devin.zip`

## Alcance del MVP

Rediseño visual del frontend de Agentic Fabric al diseño Santander aprobado: tema oscuro, proyecto CBS Clearing, header global, barra de etapas (Resumen, Discovery, Génesis, Business Model, Go-Fabric!), espacio de proyecto con tabs (Trabajo / Estado y actividad / Observaciones del equipo), y vistas de Génesis, Business Model y Go-Fabric!.

| Capacidad | Ubicación UI | Origen | Estado | REAL / SIMULADO / PENDIENTE | Evidencia de prueba | Limitación |
|---|---|---|---|---|---|---|
| Tema oscuro Santander | Todo el frontend | `design.md` §1 | Nueva | SIMULADO | Visual | Tokens aplicados sobre demo |
| Header global con proyecto CBS Clearing | Header | `design.md` §2 | Nueva | SIMULADO | Visual | Selector de proyecto deshabilitado |
| Barra de progreso de etapas | Debajo del header | `design.md` §2 | Nueva | SIMULADO | Visual | Progreso estático en demo |
| Vista Génesis principal | `/` con stage=genesis | `edit_directamente_la_ltima_imagen_cf97bce1dd.png` | Nueva | SIMULADO | Captura | Datos ficticios |
| Resumen expandible de entregables | Modal Entregables | `gener_una_imagen_horizontal_3_164e5db217.png` | Nueva | SIMULADO | Captura | Botón expandible vía toast en demo |
| Tablero Kanban de Génesis | Modal Kanban | `edit_the_last_generated_image_ccfcd4e275.png` | Nueva | SIMULADO | Captura | Datos estáticos |
| Motor de Inteligencia Arquitectónica | Modal Motor | `edit_la_ltima_maqueta_de_426962badf.png` | Nueva | SIMULADO | Captura | Grafo estático |
| Business Model Modelo | subtab model | `edit_la_ltima_maqueta_visible_ceae655449.png` | Nueva | SIMULADO | Captura | Datos ficticios |
| Entidades y atributos | subtab entities | `gener_una_imagen_panor_mica_c116c40187.png` | Nueva | SIMULADO | Captura | 4 entidades demo |
| Editor de diagramas | subtab diagrams | `edit_directamente_la_ltima_imagen_b61456c826.png` | Nueva | SIMULADO | Captura | No editable en demo |
| Go-Fabric | stage gofabric | `edit_directamente_la_ltima_imagen_22cd4b00f6.png` | Nueva | SIMULADO | Captura | Solicitud a Devin simulada |
| Persistencia local | localStorage | App existente | Reutilizada | REAL | Prueba manual | Solo preferencias de UI |
| Servidor Express | `server.js` | App existente | Reutilizado | REAL | `npm start` funciona | Sirve archivos estáticos |
| Backend Java | `backend/` | App existente | Sin cambios | PENDIENTE | No probado | No integrado al frontend |

## Comandos para ejecutar

```bash
cd "C:\Users\juan.galan\Downloads\agentic-fabric-softtek 2\agentic-fabric-enterprise\frontend-classic"
npm start
```

Abrir `http://localhost:3000`.

## URLs de demo

- Génesis: `http://localhost:3000/?autostart=architect&stage=genesis&section=work`
- Entregables: `http://localhost:3000/?autostart=architect&stage=genesis&section=work&modal=deliverables`
- Motor: `http://localhost:3000/?autostart=architect&stage=genesis&section=work&modal=motor`
- Kanban: `http://localhost:3000/?autostart=architect&stage=genesis&section=work&modal=kanban`
- Business Model Modelo: `http://localhost:3000/?autostart=architect&stage=business&section=work&subtab=model`
- Entidades: `http://localhost:3000/?autostart=architect&stage=business&section=work&subtab=entities`
- Diagramas: `http://localhost:3000/?autostart=architect&stage=business&section=work&subtab=diagrams`
- Go-Fabric: `http://localhost:3000/?autostart=analyst&stage=gofabric&section=work`
