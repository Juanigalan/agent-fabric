# Agentic Fabric · Softtek

Aplicación web funcional para transformar una necesidad de negocio en una **especificación validada, trazable y lista para entregar a una IA o equipo de desarrollo**.

## Objetivo

```text
Necesidad del cliente
        ↓
Discovery manual o por transcripción
        ↓
Diseño de solución y arquitectura
        ↓
Épicas, historias y acceptance criteria
        ↓
Validación de supuestos y decisiones
        ↓
READY TO BUILD
        ↓
AI Development Package
```

Agentic Fabric termina en una especificación completa. No desarrolla el producto, no reemplaza Jira y no intenta cubrir todo el SDLC.

## Ejecutar

No requiere build ni conexión a internet.

```bash
cd agentic-fabric-softtek
python3 -m http.server 8080
```

Abrir `http://localhost:8080`.

También puede abrirse `index.html` directamente; se recomienda un servidor local para que las descargas y el almacenamiento del navegador se comporten de forma consistente.

## Experiencia por roles

- **Business / TPO:** necesidad, transcripción, discovery, contexto y validación de negocio.
- **Solution Architect:** workflow, capacidades, integraciones, autonomía, arquitectura, seguridad y NFR.
- **Developer / Technical:** épicas, historias, acceptance criteria, backlog, testing y revisión de implementabilidad.
- **Reviewer / Approver:** trazabilidad, estados, supuestos, decisiones bloqueantes y gate final.

Los cuatro roles trabajan sobre el mismo `canonical-spec`, persistido localmente en el navegador.

## Funciones principales

- Página inicial obligatoria de selección de rol.
- Nueva iniciativa o continuación de una existente.
- Industrias: banca, seguros, retail, manufactura, salud, energía, telecomunicaciones, sector público y otros.
- Captura manual o importación de transcripción.
- Extracción local de problema, objetivo, usuarios, volumen, sistemas, reglas, datos, restricciones y KPIs.
- Preguntas dinámicas únicamente para campos faltantes.
- Estados explícitos: `Confirmed`, `Proposed`, `Assumption` y `Missing`.
- Diseño visual de workflow y arquitectura conceptual.
- Épicas, historias, criterios de aceptación y trazabilidad.
- Backlog inicial, alcance de PoC y estrategia de testing.
- Gate de 16 controles reales para `READY TO BUILD`.
- Exportación de `canonical-spec.json`.
- Exportación ZIP del **AI Development Package** con documentación organizada e instrucciones estrictas para la IA de desarrollo.
- Persistencia con `localStorage` y diseño responsive.

## Paquete exportado

```text
AI-DEVELOPMENT-PACKAGE-<ID>/
├── 00_MASTER_SPEC.md
├── BUSINESS/
├── REQUIREMENTS/
├── SOLUTION/
├── QUALITY/
├── DELIVERY/
├── GOVERNANCE/
├── canonical-spec.json
└── BUILD_INSTRUCTIONS.md
```

`BUILD_INSTRUCTIONS.md` establece que la IA debe implementar solamente requisitos confirmados, respetar criterios y arquitectura, no convertir supuestos en decisiones y detenerse ante preguntas bloqueantes.

## Prueba incluida

Con la aplicación servida en el puerto `8080`:

```bash
python3 tests/smoke_test.py
```

La prueba recorre selección de rol, discovery, validación, gate `16/16` y exportación del ZIP, y verifica su contenido.

## Diseño

La interfaz toma como base la identidad pública de Softtek:

- azul profundo asociado a Pantone 295 (`#00497B` como aproximación digital);
- verde asociado a Pantone 376 (`#8EC44B` como aproximación digital);
- superficies blancas y grises;
- tipografía sobria, líneas finas y acentos mínimos;
- sin gradientes de IA, glassmorphism, slogans ni tarjetas decorativas innecesarias.

El lockup incluido mantiene juntos símbolo y nombre dentro de la interfaz. Para un despliegue oficial, reemplazar el lockup embebido por el recurso de marca autorizado por Global Image sin modificar proporciones, color ni área de protección.
