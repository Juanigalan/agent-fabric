(() => {
  'use strict';

  const STORAGE_KEY = 'agentic-fabric-softtek-v3';
  const UI_KEY = 'agentic-fabric-softtek-ui-v1';
  const THEME_KEY = 'agentic-fabric-theme-v1';
  const STATUS = {
    confirmed: { label: 'Confirmado', className: 'badge-confirmed' },
    proposed: { label: 'Propuesto', className: 'badge-proposed' },
    assumption: { label: 'Supuesto', className: 'badge-assumption' },
    missing: { label: 'Pendiente', className: 'badge-missing' }
  };
  // Niveles del gate: listo, listo con supuestos, no listo.
  const READY_LABEL = { 'ready': 'Ready to Build', 'ready-with-assumptions': 'Listo con supuestos', 'not-ready': 'Not Ready to Build' };
  const LEVEL_BADGE = {
    ok: { tone: 'confirmed', label: 'Con evidencia' },
    assumption: { tone: 'assumption', label: 'Supuesto' },
    missing: { tone: 'missing', label: 'Falta evidencia' }
  };

  const ROLES = {
    business: {
      name: 'Business / TPO',
      short: 'Business / TPO',
      description: 'Captura la necesidad, valida el contexto y confirma que la especificación representa lo que pidió el cliente.',
      scope: 'Discovery, Business Model y validación de negocio',
      icon: '◎',
      pages: ['overview', 'discoveryCall', 'businessModel', 'requirements', 'validation']
    },
    architect: {
      name: 'Solution Architect',
      short: 'Solution Architect',
      description: 'Diseña el flujo, las integraciones, los límites de autonomía, la arquitectura y los controles de la solución.',
      scope: 'Genesis, solución y arquitectura',
      icon: '◇',
      pages: ['overview', 'discoveryCall', 'genesis', 'businessModel', 'solution', 'architecture', 'requirements', 'validation']
    },
    technical: {
      name: 'Developer / Technical',
      short: 'Developer / Technical',
      description: 'Convierte la definición validada en historias, criterios verificables, backlog y un paquete implementable.',
      scope: 'Genesis, especificación y paquete AI-ready',
      icon: '⌘',
      pages: ['overview', 'discoveryCall', 'genesis', 'requirements', 'architecture', 'backlog', 'ready']
    },
    reviewer: {
      name: 'Reviewer / Approver',
      short: 'Reviewer / Approver',
      description: 'Controla trazabilidad, supuestos y decisiones abiertas. Solo aprueba cuando no quedan bloqueantes.',
      scope: 'Control end-to-end de las cuatro etapas',
      icon: '✓',
      pages: ['overview', 'discoveryCall', 'genesis', 'businessModel', 'solution', 'requirements', 'architecture', 'backlog', 'validation', 'ready']
    }
  };

  const PAGES = {
    overview: { label: 'Overview', icon: '▦', group: 'Iniciativa' },
    discoveryCall: { label: 'Discovery', icon: '◉', group: 'Etapa 1 · Descubrimiento' },
    genesis: { label: 'Genesis', icon: '◇', group: 'Etapa 2 · Diseño técnico' },
    businessModel: { label: 'Business Model', icon: '◈', group: 'Etapa 3 · Modelo de negocio' },
    solution: { label: 'Solution', icon: '◐', group: 'Etapa 4 · Go Fabric' },
    requirements: { label: 'Requirements', icon: '≡', group: 'Etapa 4 · Go Fabric' },
    architecture: { label: 'Architecture', icon: '⌂', group: 'Etapa 4 · Go Fabric' },
    backlog: { label: 'Backlog', icon: '☷', group: 'Etapa 4 · Go Fabric' },
    validation: { label: 'Validation', icon: '✓', group: 'Control' },
    ready: { label: 'Ready to Build', icon: '→', group: 'Control' }
  };

  const state = {
    screen: 'login',
    role: null,
    page: 'overview',
    initiativeId: null,
    captureMode: 'manual',
    showTranscript: false,
    showManual: false,
    modal: null,
    mobileMenu: false,
    savedAt: null,
    initiatives: [],
    projects: [],
    selectedProjectId: null,
    initiativesList: [],
    currentUser: null,
    aiLoading: false,
    architectureMode: 'form',
    archWizardStep: 0,
    archWizardRecommendation: null,
    archImportResult: null
  };

  const uid = (prefix = 'ID') => `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const nowIso = () => new Date().toISOString();
  const escapeHtml = value => String(value ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
  const lines = value => String(value || '').split(/\n|;/).map(v => v.trim()).filter(Boolean);
  const csv = value => String(value || '').split(/,|\n|;/).map(v => v.trim()).filter(Boolean);
  const formatDate = iso => new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));
  const titleCase = s => String(s || '').replace(/(^|\s)\S/g, x => x.toUpperCase());

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }
  function getSavedTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || getSavedTheme();
    applyTheme(current === 'dark' ? 'light' : 'dark');
    render();
  }

  async function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
      reader.readAsText(file);
    });
  }

  async function extractDocxText(arrayBuffer) {
    if (!window.JSZip) throw new Error('JSZip no está disponible.');
    const zip = await JSZip.loadAsync(arrayBuffer);
    const xml = await zip.file('word/document.xml')?.async('string') || '';
    if (!xml) throw new Error('El documento no contiene word/document.xml.');
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('El documento Word no es válido o está dañado.');
    const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const paragraphs = Array.from(doc.getElementsByTagNameNS(W_NS, 'p')).map(p =>
      Array.from(p.getElementsByTagNameNS(W_NS, 't')).map(t => t.textContent).join('').trim()
    );
    return paragraphs.filter(Boolean).join('\n');
  }

  // PDF: extrae el texto de los operadores de texto (Tj/TJ) de los streams sin comprimir
  // o comprimidos con FlateDecode (DecompressionStream nativo). Sin dependencias.
  async function inflateBytes(bytes) {
    if (!window.DecompressionStream) throw new Error('Este navegador no puede leer PDF comprimidos.');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function extractPdfText(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const latin = new TextDecoder('latin1').decode(bytes);
    if (!latin.startsWith('%PDF')) throw new Error('El archivo no es un PDF válido.');
    const streamRe = /stream\r?\n/g;
    const pieces = [];
    let m;
    while ((m = streamRe.exec(latin))) {
      const start = m.index + m[0].length;
      const end = latin.indexOf('endstream', start);
      if (end < 0) break;
      const header = latin.slice(Math.max(0, m.index - 300), m.index);
      let raw = bytes.subarray(start, end);
      if (/FlateDecode/.test(header)) {
        try { raw = await inflateBytes(raw); } catch { continue; }
      }
      const content = new TextDecoder('latin1').decode(raw);
      if (!/\bT[jJ]\b/.test(content)) continue;
      const lines = [];
      const re = /\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\]\\]|\\.)*\]\s*TJ|T\*|ET/g;
      let t;
      let line = '';
      while ((t = re.exec(content))) {
        const tok = t[0];
        if (tok === 'ET' || tok === 'T*') { if (line) lines.push(line); line = ''; continue; }
        const parts = tok.match(/\((?:\\.|[^\\)])*\)/g) || [];
        line += parts.map(p => p.slice(1, -1).replace(/\\([()\\])/g, '$1').replace(/\\n/g, ' ')).join('');
      }
      if (line) lines.push(line);
      pieces.push(...lines);
    }
    const text = pieces.join('\n').trim();
    if (!text) throw new Error('No se encontró texto en el PDF. Si es un escaneo, pegá la transcripción en el campo.');
    return text;
  }

  async function readUploadedTranscript(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.txt')) {
      return cleanTranscript(await readFileAsText(file));
    }
    if (name.endsWith('.docx')) {
      return cleanTranscript(await extractDocxText(await file.arrayBuffer()));
    }
    if (name.endsWith('.pdf')) {
      return cleanTranscript(await extractPdfText(await file.arrayBuffer()));
    }
    throw new Error('Formato no soportado. Usá .txt, .docx o .pdf.');
  }

  // Quita el ruido de una transcripción: marcas de tiempo, encabezados ("Transcripción", "Negocio:")
  // y nombres de orador. Deja solo el contenido hablado.
  function cleanTranscript(raw) {
    return String(raw || '')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l && !/^(transcripci[oó]n|transcript|reuni[oó]n|fecha|participantes?)\b[^:]*$/i.test(l))
      .map(l => l
        .replace(/^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*[-–—]?\s*/, '')
        .replace(/^(transcripci[oó]n|transcript)?\s*\d{1,2}:\d{2}(?::\d{2})?\s*/i, '')
        .replace(/^(negocio|cliente|usuario|consultor|facilitador|analista|it|ti|l[ií]der|sponsor|operaciones|finanzas)\s*[:\-–]\s*/i, '')
        .replace(/^[A-ZÁÉÍÓÚÑ][\p{L} .]{1,30}:\s+(?=\S)/u, '')
      )
      .filter(l => l.length > 3)
      .join('\n');
  }



  function brandSvg() {
    // Logo simplificado de Santander: S roja dentro de un círculo + wordmark.
    return `<svg class="brand-logo" viewBox="0 0 140 34" aria-label="Santander" role="img">
      <g>
        <circle cx="17" cy="17" r="16" fill="#EC0000"/>
        <path d="M23.2 21.6c-1.1 2.0-3.3 3.2-6.0 3.2-4.1 0-7.1-2.7-7.1-6.5 0-3.7 3.0-6.4 7.1-6.4 2.7 0 4.9 1.2 6.0 3.2l-3.3 1.6c-.5-1.1-1.6-1.8-2.8-1.8-1.9 0-3.3 1.3-3.3 3.4s1.4 3.4 3.3 3.4c1.2 0 2.3-.7 2.8-1.8l3.3 1.7z" fill="#fff"/>
      </g>
      <text x="42" y="24" fill="var(--ink)" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', Arial, sans-serif" font-weight="700" font-size="20" letter-spacing="-.02em">Santander</text>
    </svg>`;
  }

  function brandLockup() {
    return `<div class="brand-lockup">${brandSvg()}<span class="brand-divider"></span><span class="brand-product">Agentic Fabric<small>Ready to Build</small></span></div>`;
  }

  function demoInitiative() {
    const created = nowIso();
    return {
      id: 'AF-2026-014',
      title: 'Análisis inteligente de reclamos',
      client: 'Organización de servicios financieros',
      industry: 'Banca y servicios financieros',
      owner: 'Juan Bautista Galan',
      stage: 'validation',
      createdAt: created,
      updatedAt: created,
      callFicha: blankCallFicha(),
      transcript: `Cliente: Hoy recibimos reclamos por correo y por el portal. Los analistas descargan los documentos, buscan el caso en ServiceNow y revisan todo manualmente.\n\nCliente: Queremos reducir el tiempo de análisis inicial y detectar documentación faltante. Manejamos cerca de 3.000 reclamos mensuales. Los usuarios serán analistas de reclamos y supervisores.\n\nCliente: La solución debe consultar ServiceNow y SharePoint. En la primera etapa será solo lectura: una persona debe aprobar cualquier recomendación antes de actualizar un caso. La información sensible no puede salir de nuestra nube.\n\nConsultor: ¿Cómo mediremos el resultado?\nCliente: Tiempo promedio de análisis, porcentaje de reclamos con documentación incompleta detectados y porcentaje de recomendaciones aceptadas.`,
      discovery: {
        problem: 'El análisis inicial de reclamos es manual, fragmentado entre correo, ServiceNow y SharePoint, y demora la identificación de documentación faltante. Llegan cerca de 3.000 reclamos mensuales.',
        objective: 'Reducir el tiempo de análisis inicial y concentrar a los analistas en excepciones y decisiones sensibles.',
        users: 'Analistas de reclamos; supervisores operativos',
        volume: '3.000 reclamos mensuales',
        currentProcess: 'Recepción por correo o portal → descarga de documentos → consulta manual en ServiceNow → búsqueda en SharePoint → análisis → recomendación del analista.',
        scope: 'Ingesta de reclamos; asociación de documentos; detección de faltantes; resumen del caso; recomendación con evidencia; aprobación humana.',
        outOfScope: 'Actualización automática de casos; resolución autónoma; reemplazo de ServiceNow; entrenamiento de modelos con datos productivos en el PoC.',
        businessRules: 'Toda recomendación debe indicar evidencia y fuente. Si falta información obligatoria, no se emite recomendación final. Un humano aprueba cualquier acción sobre el caso.',
        data: 'Reclamos; metadatos de casos; documentos adjuntos; catálogo de documentación requerida; historial de decisiones.',
        constraints: 'Datos sensibles dentro de la nube del cliente. Acceso inicial de solo lectura. Trazabilidad de fuentes obligatoria.',
        success: 'Reducir al menos 30% el tiempo promedio de análisis inicial; detectar ≥90% de documentos obligatorios faltantes; 100% de recomendaciones con evidencia.',
        statuses: {
          problem: 'confirmed', objective: 'confirmed', users: 'confirmed', volume: 'confirmed', currentProcess: 'confirmed',
          scope: 'confirmed', outOfScope: 'confirmed', businessRules: 'confirmed', data: 'confirmed', constraints: 'confirmed', success: 'proposed'
        }
      },
      solution: {
        summary: 'Un asistente de análisis consulta el caso y sus documentos, identifica faltantes, prepara un resumen trazable y propone una recomendación que debe aprobar una persona.',
        workflow: [
          { id: 'WF-01', name: 'Recibir caso', description: 'Capturar identificador y documentos asociados.' },
          { id: 'WF-02', name: 'Recuperar contexto', description: 'Consultar ServiceNow y SharePoint en modo lectura.' },
          { id: 'WF-03', name: 'Validar documentos', description: 'Comparar contra el catálogo requerido.' },
          { id: 'WF-04', name: 'Analizar y explicar', description: 'Resumir el caso con referencias de origen.' },
          { id: 'WF-05', name: 'Aprobación humana', description: 'El analista valida o rechaza la recomendación.' }
        ],
        agents: [
          { id: 'AG-01', name: 'Case Context Agent', purpose: 'Recuperar y estructurar la información del caso sin modificar fuentes.', autonomy: 'Solo lectura' },
          { id: 'AG-02', name: 'Document Analysis Agent', purpose: 'Detectar documentos faltantes y generar resumen con evidencia.', autonomy: 'Propone; no decide' }
        ],
        integrations: ['ServiceNow (consulta)', 'SharePoint (documentos)', 'Correo / portal de reclamos'],
        humanControl: 'El analista revisa evidencia, edita si corresponde y aprueba o rechaza cada recomendación. Las excepciones siempre escalan a supervisor.',
        aiRequirements: ['Razonamiento sobre documentos: alto', 'Salida estructurada: requerida', 'Tool calling: requerido', 'Contexto largo: medio', 'Visión/OCR: según formato'],
        provider: 'No definido; compatible con proveedores aprobados por el cliente',
        risks: ['Permisos de acceso insuficientes', 'Documentación con baja calidad', 'Reglas obligatorias no centralizadas', 'Falsos positivos en faltantes'],
        status: 'proposed'
      },
      architecture: {
        experience: 'Web Experience para analistas y supervisores',
        orchestrator: 'Orquestador de análisis con políticas y auditoría',
        capabilities: ['Context Retrieval', 'Document Analysis', 'Rule Validation'],
        tools: ['ServiceNow API', 'Microsoft Graph / SharePoint', 'Document parser / OCR'],
        dataStore: 'Repositorio de evidencias y auditoría dentro de la nube del cliente',
        security: 'SSO corporativo; RBAC por rol; cifrado en tránsito y reposo; secretos en vault; registros sin contenido sensible; trazabilidad de accesos.',
        nfr: 'Respuesta objetivo menor a 45 segundos por caso. Disponibilidad objetivo 99,5% en horario operativo. Reintentos controlados y degradación explícita.',
        status: 'proposed',
        guidedAnswers: {}
      },
      epics: [
        {
          id: 'EPIC-01', title: 'Consolidación del caso', status: 'confirmed', source: 'Reunión inicial',
          stories: [
            { id: 'HU-001', title: 'Consultar información del reclamo', statement: 'Como analista de reclamos, quiero consultar el caso y sus documentos relacionados en un único lugar para comenzar el análisis con el contexto completo.', status: 'confirmed', requirement: 'REQ-001', criteria: [
              { id: 'AC-001', text: 'Dado un identificador válido, cuando se inicia el análisis, entonces el sistema recupera los datos disponibles del caso sin modificar el origen.' },
              { id: 'AC-002', text: 'Si ServiceNow no está disponible, el sistema informa la dependencia fallida y no presenta información inventada.' },
              { id: 'AC-003', text: 'Cada dato recuperado conserva referencia a su sistema y registro de origen.' }
            ]},
            { id: 'HU-002', title: 'Asociar documentación disponible', statement: 'Como analista, quiero visualizar la documentación asociada al reclamo para no buscar manualmente en múltiples repositorios.', status: 'confirmed', requirement: 'REQ-002', criteria: [
              { id: 'AC-004', text: 'El sistema lista los documentos asociados y muestra nombre, tipo, fecha y fuente.' },
              { id: 'AC-005', text: 'Los documentos no accesibles se muestran como faltantes o sin permiso; no se omiten silenciosamente.' }
            ]}
          ]
        },
        {
          id: 'EPIC-02', title: 'Análisis asistido y control humano', status: 'proposed', source: 'Propuesta de solución',
          stories: [
            { id: 'HU-003', title: 'Detectar documentación faltante', statement: 'Como analista, quiero comparar los documentos del caso con el catálogo requerido para identificar faltantes antes de emitir una recomendación.', status: 'proposed', requirement: 'REQ-003', criteria: [
              { id: 'AC-006', text: 'El sistema utiliza la versión vigente del catálogo de documentación requerida.' },
              { id: 'AC-007', text: 'Cada faltante indica la regla que lo exige.' },
              { id: 'AC-008', text: 'Si el catálogo no está disponible, el análisis queda incompleto y se informa el bloqueo.' }
            ]},
            { id: 'HU-004', title: 'Revisar y aprobar la recomendación', statement: 'Como analista, quiero revisar la evidencia y aprobar o rechazar la recomendación para mantener la decisión bajo control humano.', status: 'confirmed', requirement: 'REQ-004', criteria: [
              { id: 'AC-009', text: 'La recomendación no produce una actualización automática del caso.' },
              { id: 'AC-010', text: 'El analista puede aprobar, rechazar o solicitar una nueva revisión.' },
              { id: 'AC-011', text: 'La decisión registra persona, fecha, resultado y versión de la recomendación.' }
            ]}
          ]
        }
      ],
      backlog: [
        { id: 'BL-01', title: 'Spike de acceso ServiceNow y SharePoint', type: 'Enabler', priority: 'Must', estimate: '3 días', status: 'confirmed' },
        { id: 'BL-02', title: 'Consulta unificada del caso', type: 'Feature', priority: 'Must', estimate: '5 días', status: 'confirmed' },
        { id: 'BL-03', title: 'Catálogo de documentos obligatorios', type: 'Feature', priority: 'Must', estimate: '4 días', status: 'proposed' },
        { id: 'BL-04', title: 'Resumen trazable y recomendación', type: 'Feature', priority: 'Should', estimate: '8 días', status: 'proposed' },
        { id: 'BL-05', title: 'Aprobación y auditoría', type: 'Feature', priority: 'Must', estimate: '5 días', status: 'confirmed' },
        { id: 'BL-06', title: 'Evaluación con conjunto controlado', type: 'Quality', priority: 'Must', estimate: '4 días', status: 'proposed' }
      ],
      testing: {
        strategy: 'Pruebas por criterio de aceptación; contratos de integración; evaluación con casos históricos anonimizados; pruebas de permisos y aislamiento; revisión humana de calidad.',
        pocScope: '100 casos históricos anonimizados; acceso de solo lectura; dos tipos de reclamo; un catálogo controlado de documentos; sin escritura en ServiceNow.',
        environments: 'Desarrollo y PoC aislados, con datos sintéticos o anonimizados.',
        status: 'proposed'
      },
      decisions: [
        { id: 'DEC-001', title: 'Mecanismo de autenticación contra ServiceNow', detail: 'Confirmar OAuth corporativo y cuenta técnica de solo lectura.', status: 'missing', blocking: true },
        { id: 'DEC-002', title: 'Retención de documentos y evidencias', detail: 'Definir período de retención y política de eliminación.', status: 'missing', blocking: true },
        { id: 'DEC-003', title: 'Proveedor de modelo', detail: 'Se definirá con arquitectura del cliente; la solución debe mantener interfaz agnóstica.', status: 'assumption', blocking: false }
      ],
      approvals: { business: true, architect: true, technical: false, reviewer: false },
      prep: { answers: { process: 'documented', volume: 'measured', users: 'internal_risk', scope: 'written', rules: 'documented' }, completedAt: created },
      history: [
        { date: created, actor: 'Business / TPO', action: 'Contexto de negocio confirmado' },
        { date: created, actor: 'Solution Architect', action: 'Solución y arquitectura propuestas' }
      ]
    };
  }

  function blankInitiative(title, industry, client) {
    const created = nowIso();
    return {
      id: `AF-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`,
      title: title || 'Nueva iniciativa', client: client || '', industry: industry || 'Otros', owner: 'Juan Bautista Galan', stage: 'discovery',
      createdAt: created, updatedAt: created, transcript: '',
      prep: { answers: {}, completedAt: null },
      callFicha: blankCallFicha(),
      discovery: {
        problem: '', objective: '', users: '', volume: '', currentProcess: '', scope: '', outOfScope: '', businessRules: '', data: '', constraints: '', success: '',
        statuses: { problem: 'missing', objective: 'missing', users: 'missing', volume: 'missing', currentProcess: 'missing', scope: 'missing', outOfScope: 'missing', businessRules: 'missing', data: 'missing', constraints: 'missing', success: 'missing' }
      },
      solution: { summary: '', workflow: [], agents: [], integrations: [], humanControl: '', aiRequirements: [], provider: 'No definido', risks: [], status: 'missing' },
      architecture: { experience: '', orchestrator: '', capabilities: [], tools: [], dataStore: '', security: '', nfr: '', status: 'missing', guidedAnswers: {} },
      epics: [], backlog: [],
      testing: { strategy: '', pocScope: '', environments: '', status: 'missing' },
      decisions: [], approvals: { business: false, architect: false, technical: false, reviewer: false }, history: []
    };
  }

  // Puente de fuente única: la ficha confirmada alimenta los campos de Discovery que leen Solution,
  // Architecture y los exports (problem, scope, outOfScope). No sobrescribe campos ya confirmados; devuelve qué actualizó y qué omitió.
  function syncCallToDiscovery(i) {
    const a = i.callFicha.answers;
    const d = i.discovery;
    const lines = v => String(v || '').split(/\n+/).map(s => s.trim()).filter(Boolean).join('\n');
    const plan = [
      ['problem', 'Problema', a.problem.text.trim()],
      ['scope', 'Alcance', lines(a.scope.in)],
      ['outOfScope', 'Fuera de alcance', lines(a.scope.out)]
    ];
    const updated = [];
    const skipped = [];
    plan.forEach(([key, label, value]) => {
      if (!value) return;
      const confirmed = d.statuses?.[key] === 'confirmed';
      if (confirmed && String(d[key] || '').trim() && d[key].trim() !== value) { skipped.push(label); return; }
      if (d[key] === value) return;
      d[key] = value;
      if (d.statuses) d.statuses[key] = 'confirmed';
      updated.push(label);
    });
    return { updated, skipped };
  }

  // Modelo de la ficha de Discovery con el cliente. Cada respuesta guarda texto y estado explícito.
  const CALL_FIELDS = {
    problem: ['text', 'impact', 'team', 'users'],
    case: ['trigger', 'steps', 'people', 'tools', 'result', 'example', 'volume', 'data'],
    exceptions: ['frequent', 'rule', 'businessRules', 'constraints'],
    scope: ['in', 'out'],
    success: ['expected', 'currentMetric']
  };
  function blankCallFicha() {
    const answers = {
      problem: { text: '', impact: '', team: '', users: '' },
      case: { trigger: '', steps: '', people: '', tools: '', result: '', example: '', volume: '', data: '' },
      exceptions: { frequent: '', rule: '', businessRules: '', constraints: '' },
      scope: { in: '', out: '' },
      success: { expected: '', currentMetric: '' }
    };
    return {
      status: 'draft', version: 0, workRevision: 1,
      answers, answerStates: {},
      openItems: [],
      transcript: { mode: 'none', text: '', link: '', authorized: false, savedAt: null },
      suggestions: [],
      confirmedSnapshot: null
    };
  }
  // Migración: lleva los datos de Discovery (y el texto de preparación) a la ficha, sin pisar respuestas ya cargadas.
  function mergeLegacyIntoCall(i, answers) {
    const d = i.discovery || {};
    const txt = v => String(v || '').trim();
    const map = [
      ['problem', 'text', d.problem], ['problem', 'users', d.users],
      ['case', 'volume', d.volume], ['case', 'data', d.data], ['case', 'steps', d.currentProcess],
      ['exceptions', 'businessRules', d.businessRules], ['exceptions', 'constraints', d.constraints],
      ['scope', 'in', d.scope], ['scope', 'out', d.outOfScope],
      ['success', 'expected', d.objective || d.success]
    ];
    map.forEach(([sec, key, val]) => { if (!txt(answers[sec][key]) && txt(val)) answers[sec][key] = txt(val); });
  }

  // Iniciativas guardadas antes de este módulo no tienen callFicha: se completa con valores por defecto.
  function migrateCallFicha(i) {
    const base = blankCallFicha();
    const cf = i.callFicha && typeof i.callFicha === 'object' ? i.callFicha : {};
    const answers = { ...base.answers };
    Object.keys(base.answers).forEach(k => { answers[k] = { ...base.answers[k], ...(cf.answers?.[k] || {}) }; });
    // Iniciativas previas: si la ficha está vacía, se completa desde discovery y prep (una sola vez).
    if (!cf.status || cf.status === 'draft') mergeLegacyIntoCall(i, answers);
    i.callFicha = {
      ...base, ...cf,
      answers,
      answerStates: { ...(cf.answerStates || {}) },
      transcript: { ...base.transcript, ...(cf.transcript || {}) },
      openItems: Array.isArray(cf.openItems) ? cf.openItems : [],
      suggestions: Array.isArray(cf.suggestions) ? cf.suggestions : []
    };
    return i;
  }

  async function load(initiativeId) {
    try {
      if (API.isLoggedIn()) {
        const loaded = await API.loadInitiative(initiativeId);
        if (loaded) {
          state.initiatives = [migrateCallFicha(loaded)];
          state.initiativeId = loaded.id;
          return;
        }
      }
    } catch (err) {
      console.error('Error cargando del backend:', err);
    }
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      state.initiatives = Array.isArray(stored?.initiatives) && stored.initiatives.length ? stored.initiatives.map(migrateCallFicha) : [demoInitiative()];
      state.initiativeId = stored?.initiativeId || state.initiatives[0].id;
    } catch {
      state.initiatives = [demoInitiative()];
      state.initiativeId = state.initiatives[0].id;
    }
  }

  async function save() {
    const initiative = current();
    if (initiative) initiative.updatedAt = nowIso();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ initiatives: state.initiatives, initiativeId: state.initiativeId }));
    state.savedAt = new Date();
    const node = document.querySelector('.save-state');
    if (node) node.textContent = 'Guardando...';
    try {
      if (API.isLoggedIn()) await API.saveInitiative(initiative);
      if (node) node.textContent = 'Guardado';
    } catch (err) {
      console.error('Error guardando en backend:', err);
      if (node) node.textContent = 'Guardado local (error remoto)';
    }
  }

  // Pantalla actual (pantalla, rol, página): se guarda aparte para que al recargar siga en el mismo lugar.
  function saveUi() {
    try {
      localStorage.setItem(UI_KEY, JSON.stringify({ screen: state.screen, role: state.role, page: state.page }));
    } catch { /* almacenamiento no disponible: la navegación sigue funcionando */ }
  }

  function restoreUi() {
    try {
      const ui = JSON.parse(localStorage.getItem(UI_KEY) || 'null');
      if (!ui || !ROLES[ui.role]) return;
      state.role = ui.role;
      if (state.screen !== 'login' && state.screen !== 'dashboard') {
        state.screen = ui.screen === 'app' ? 'app' : 'landing';
      }
      state.page = ROLES[ui.role].pages.includes(ui.page) ? ui.page : 'overview';
    } catch { /* ignorar estado corrupto */ }
  }

  function current() { return state.initiatives.find(i => i.id === state.initiativeId) || state.initiatives[0]; }

  function getPath(obj, path) { return path.split('.').reduce((acc, key) => acc?.[key], obj); }
  function setPath(obj, path, value) {
    const parts = path.split('.');
    const key = parts.pop();
    const target = parts.reduce((acc, part) => acc[part], obj);
    target[key] = value;
  }

  function badge(status, label) {
    const s = STATUS[status] || STATUS.missing;
    return `<span class="badge ${s.className}">${escapeHtml(label || s.label)}</span>`;
  }

  function toast(message, type = '') {
    const region = document.getElementById('toast-region');
    const item = document.createElement('div');
    item.className = `toast ${type}`;
    item.textContent = message;
    region.appendChild(item);
    setTimeout(() => item.remove(), 3200);
  }

  function statusCounts(i) {
    const counts = { confirmed: 0, proposed: 0, assumption: 0, missing: 0 };
    Object.values(i.discovery.statuses || {}).forEach(s => counts[s]++);
    if (i.solution.status) counts[i.solution.status]++;
    if (i.architecture.status) counts[i.architecture.status]++;
    if (i.testing.status) counts[i.testing.status]++;
    i.epics.forEach(e => { counts[e.status]++; e.stories.forEach(s => counts[s.status]++); });
    i.decisions.forEach(d => counts[d.status]++);
    return counts;
  }

  function statusSummary(i) {
    const c = statusCounts(i);
    return `<div class="status-summary">
      <span class="status-pill"><i class="status-dot" style="background:#8ec44b"></i><strong>${c.confirmed}</strong> confirmados</span>
      <span class="status-pill"><i class="status-dot" style="background:#175cd3"></i><strong>${c.proposed}</strong> propuestos</span>
      <span class="status-pill"><i class="status-dot" style="background:#d8a300"></i><strong>${c.assumption}</strong> supuestos</span>
      <span class="status-pill"><i class="status-dot" style="background:#b42318"></i><strong>${c.missing}</strong> pendientes</span>
    </div>`;
  }

  // Evidencia concreta: un control se cumple solo si el contenido es verificable, no por tener texto.
  const hasNumber = text => /\d/.test(String(text || ''));
  const hasMeasure = text => /\d|%|≥|<|>|menor|mayor|máximo|mínimo|100%/i.test(String(text || ''));

  // Una historia está aprobada solo si el revisor aprobó su revisión actual; editarla invalida la aprobación.
  // Revisión vigente aprobada: la aprobación apunta al reviewId exacto del snapshot actual.
  function reviewApproved(i) {
    const cf = i.callFicha || {};
    return Boolean(cf.approvedReview && cf.confirmedSnapshot && cf.approvedReview.reviewId === cf.confirmedSnapshot.reviewId);
  }

  function storyApproved(s) {
    return s.approvedRevision != null && s.approvedRevision === (s.revision ?? 1);
  }

  function readiness(i) {
    const d = i.discovery;
    const stories = i.epics.flatMap(e => e.stories || []);
    const callOpenBlocking = (i.callFicha?.openItems || []).filter(x => x.blocking && x.status !== 'closed');
    const openBlocking = i.decisions.filter(dec => dec.blocking && dec.status !== 'confirmed');
    const assumptions = i.decisions.filter(dec => !dec.blocking && dec.status === 'assumption');
    const unconfirmedFields = Object.entries(d.statuses || {}).filter(([k, s]) => s !== 'confirmed' && String(d[k] || '').trim()).map(([k]) => k);
    const listOf = text => String(text || '').split(/\n|;/).map(s => s.trim()).filter(Boolean);
    const goodStory = s => (s.criteria || []).length >= 2 && s.criteria.every(c => hasMeasure(c.text) || /dado|cuando|entonces|debe|muestra|registra|informa/i.test(c.text));

    // Cada control: [nombre, nivel, detalle]. nivel: 'ok' | 'assumption' | 'missing'.
    const rows = [
      ['Problema', d.problem && hasNumber(d.problem) ? 'ok' : (d.problem?.trim() ? 'assumption' : 'missing'),
        d.problem?.trim() ? (hasNumber(d.problem) ? 'Problema con dato medible' : 'Problema sin cifra o referencia medible') : 'Falta describir el problema'],
      ['Valor esperado', hasMeasure(d.success) ? 'ok' : (d.success?.trim() ? 'assumption' : 'missing'),
        hasMeasure(d.success) ? 'Meta con umbral o número' : 'Falta una meta con número'],
      ['Usuarios', d.users?.trim() ? 'ok' : 'missing', d.users?.trim() ? 'Usuarios y actores definidos' : 'Faltan usuarios'],
      ['Alcance', listOf(d.scope).length >= 2 ? 'ok' : 'missing', listOf(d.scope).length >= 2 ? `${listOf(d.scope).length} capacidades en alcance` : 'Hacen falta al menos 2 capacidades'],
      ['Fuera de alcance', listOf(d.outOfScope).length >= 1 ? 'ok' : 'missing', listOf(d.outOfScope).length ? 'Límites explícitos' : 'Falta al menos un límite explícito'],
      ['Reglas de negocio', d.businessRules?.trim() ? 'ok' : 'missing', d.businessRules?.trim() ? 'Reglas documentadas' : 'Faltan reglas y excepciones'],
      ['Flujo punta a punta', i.solution.workflow.length >= 3 ? 'ok' : 'missing', `${i.solution.workflow.length} pasos en el flujo (mínimo 3)`],
      ['Épicas', i.epics.length ? 'ok' : 'missing', i.epics.length ? `${i.epics.length} épica(s)` : 'Sin épicas'],
      ['Historias', !stories.length ? 'missing' : stories.every(storyApproved) ? 'ok' : 'assumption',
        !stories.length ? 'Sin historias' : stories.every(storyApproved) ? `${stories.length} historia(s) aprobadas en su revisión` : `${stories.filter(s => !storyApproved(s)).length} historia(s) sin aprobación de la revisión actual`],
      ['Criterios verificables', stories.length && stories.every(goodStory) ? 'ok' : (stories.some(goodStory) ? 'assumption' : 'missing'),
        stories.length && stories.every(goodStory) ? 'Cada historia tiene criterios verificables' : 'Hay historias sin criterios verificables (mínimo 2, con umbral o resultado observable)'],
      ['Integraciones', i.solution.integrations.length ? 'ok' : 'missing', i.solution.integrations.length ? 'Sistemas de origen y destino' : 'Falta al menos un sistema'],
      ['Datos', d.data?.trim() ? 'ok' : 'missing', d.data?.trim() ? 'Datos y fuentes' : 'Faltan datos y fuentes'],
      ['Arquitectura', i.architecture.orchestrator?.trim() && i.architecture.capabilities.length ? 'ok' : 'missing', 'Componentes y límites'],
      ['Seguridad', i.architecture.security?.trim() ? 'ok' : 'missing', 'Acceso, protección y auditoría'],
      ['Pruebas', i.testing.strategy?.trim() ? 'ok' : 'missing', 'Estrategia de verificación'],
      ['Contexto inicial confirmado', i.callFicha?.status === 'confirmed' ? 'ok' : 'missing', i.callFicha?.status === 'confirmed' ? `Versión ${i.callFicha.version} confirmada por ${i.callFicha.confirmedSnapshot?.role || 'n/a'}: ${i.callFicha.confirmedSnapshot?.by || 'n/a'}` : 'Falta confirmar el contexto inicial de la reunión'],
      ['Genesis completado', i.genesisDesign ? 'ok' : 'missing', i.genesisDesign ? 'Decisiones técnicas iniciales registradas' : 'Falta completar el wizard de Genesis'],
      ['Business Model Canvas', (i.businessModelCanvas?.valuePropositions || '').trim() ? 'ok' : 'missing', (i.businessModelCanvas?.valuePropositions || '').trim() ? 'Canvas completado' : 'Falta completar el Business Model Canvas'],
      ['Decisiones bloqueantes', openBlocking.length + callOpenBlocking.length === 0 ? 'ok' : 'missing', openBlocking.length + callOpenBlocking.length ? `${openBlocking.length + callOpenBlocking.length} decisión(es) o pendiente(s) bloqueante(s)` : 'Sin bloqueantes'],
      ['Supuestos y campos sin confirmar', unconfirmedFields.length || assumptions.length ? 'assumption' : 'ok',
        unconfirmedFields.length || assumptions.length ? `${unconfirmedFields.length + assumptions.length} elemento(s) sin confirmar` : 'Todo confirmado']
    ];
    const checks = rows.map(([name, level, detail]) => ({ name, level, done: level === 'ok', detail }));
    const done = checks.filter(c => c.level === 'ok').length;
    const missing = checks.filter(c => c.level === 'missing').length;
    const level = missing ? 'not-ready' : checks.some(c => c.level === 'assumption') ? 'ready-with-assumptions' : 'ready';
    return {
      checks, done, total: checks.length, percent: Math.round(done / checks.length * 100), openBlocking, assumptions, unconfirmedFields,
      level, ready: level !== 'not-ready'
    };
  }

  function canEdit(area) {
    if (!state.role) return false;
    const matrix = {
      discovery: ['business'], discoveryCall: ['business'],
      genesis: ['architect'], businessModel: ['business', 'architect'],
      solution: ['architect'], architecture: ['architect'], requirements: ['technical'],
      manualStories: ['business', 'technical'],
      backlog: ['technical'], validation: ['reviewer'], approvalBusiness: ['business'], approvalArchitect: ['architect'],
      approvalTechnical: ['technical'], approvalReviewer: ['reviewer']
    };
    return (matrix[area] || []).includes(state.role);
  }

  function field({ label, path, value, type = 'input', help = '', placeholder = '', area = 'discovery', statusPath = null }) {
    const readOnly = !canEdit(area);
    const safe = escapeHtml(value || '');
    const control = type === 'textarea'
      ? `<textarea class="textarea" data-field="${path}" ${readOnly ? 'readonly' : ''} placeholder="${escapeHtml(placeholder)}">${safe}</textarea>`
      : `<input class="input" data-field="${path}" value="${safe}" ${readOnly ? 'readonly' : ''} placeholder="${escapeHtml(placeholder)}" />`;
    const status = statusPath ? badge(getPath(current(), statusPath)) : '';
    return `<div class="field"><label>${escapeHtml(label)} ${status}</label>${control}${help ? `<div class="help">${escapeHtml(help)}</div>` : ''}</div>`;
  }

  function renderLanding() {
    return `<div class="landing">
      <header class="landing-header">${brandLockup()}</header>
      <main class="landing-main" id="main">
        <section class="landing-intro">
          <h1>Especificaciones listas para desarrollar</h1>
          <p class="lede">Del requerimiento del cliente a una fuente de verdad que el equipo o una IA pueden implementar.</p>
          <div class="landing-actions">
            <button class="btn btn-primary" data-action="new-initiative">Nueva iniciativa</button>
            <button class="btn" data-action="continue-initiative">Continuar iniciativa</button>
          </div>
        </section>
        <section class="landing-section" aria-label="Seleccionar rol">
          <h2 class="landing-label">Elegí tu rol</h2>
          <div class="role-grid">
            ${Object.entries(ROLES).map(([key, role]) => `<button class="role-card" data-action="select-role" data-role="${key}">
              <span class="role-name">${role.name}</span>
              <span class="role-desc">${role.description}</span>
              <span class="role-scope">${role.scope}</span>
            </button>`).join('')}
          </div>
        </section>
        <section class="landing-section" aria-label="Flujo">
          <h2 class="landing-label">Flujo</h2>
          <ol class="process-line">
            ${[
              ['Cargar evidencia', 'Word, texto o transcripción'],
              ['Revisar lo detectado', 'Confirmá o corregí'],
              ['Completar lo que falta', 'Solo preguntas que cambian el diseño'],
              ['Confirmar y delegar', 'Business, Architect, Technical, Reviewer'],
              ['Exportar', 'AI Development Package']
            ].map(([t, d], idx) => `<li><span class="process-index">${String(idx + 1).padStart(2, '0')}</span><strong>${t}</strong><span>${d}</span></li>`).join('')}
          </ol>
        </section>
      </main>
    </div>`;
  }

  function renderNav(i) {
    const role = ROLES[state.role];
    let lastGroup = '';
    const items = role.pages.map(page => {
      const p = PAGES[page];
      const group = p.group !== lastGroup ? `<div class="nav-group-title">${p.group}</div>` : '';
      lastGroup = p.group;
      const count = page === 'validation' ? i.decisions.filter(d => d.status !== 'confirmed').length : page === 'requirements' ? i.epics.reduce((n,e) => n + e.stories.length, 0) : '';
      return `${group}<button class="nav-btn ${state.page === page ? 'active' : ''} ${page === 'ready' ? 'nav-ready' : ''}" data-action="go-page" data-page="${page}">
        <span class="nav-left"><span class="nav-icon">${p.icon}</span>${p.label}</span>${count !== '' ? `<span class="nav-count">${count}</span>` : ''}
      </button>`;
    }).join('');
    return `<aside class="sidebar ${state.mobileMenu ? 'open' : ''}" aria-label="Navegación principal">
      ${brandLockup()}
      <div class="initiative-switcher"><div class="initiative-label">Iniciativa</div><button class="switcher-btn" data-action="switch-initiative"><span>${escapeHtml(i.title)}</span><span>⌄</span></button></div>
      <nav class="sidebar-nav">${items}</nav>
      <div class="sidebar-bottom"><div class="user-card"><div class="avatar">${state.currentUser ? state.currentUser.fullName.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() : 'U'}</div><div class="user-meta"><strong>${escapeHtml(state.currentUser?.fullName || 'Usuario')}</strong><span>${role.short}</span></div><button class="role-change" data-action="change-role" title="Cambiar rol">⇄</button></div></div>
    </aside>${state.mobileMenu ? '<div class="mobile-overlay" data-action="close-mobile"></div>' : ''}`;
  }

  function renderShell() {
    const i = current();
    const page = ROLES[state.role].pages.includes(state.page) ? state.page : 'overview';
    state.page = page;
    return `<div class="shell">${renderNav(i)}<section class="workspace">
      <header class="topbar"><div style="display:flex;align-items:center;gap:10px"><button class="icon-btn mobile-menu" data-action="toggle-mobile" aria-label="Abrir menú">☰</button><div class="breadcrumb"><span>${escapeHtml(i.id)}</span> / <strong>${PAGES[page].label}</strong></div></div>
      <div class="topbar-actions"><button class="theme-toggle" data-action="toggle-theme" title="Cambiar tema" aria-label="Cambiar tema">${(document.documentElement.getAttribute('data-theme') || getSavedTheme()) === 'dark' ? '☀️' : '🌙'}</button><span class="save-state">Guardado</span><button class="btn btn-sm topbar-summary" data-action="view-source" title="Ver la especificación compartida por todos los roles" aria-label="Ver resumen de la especificación"><span aria-hidden="true">≡</span> Resumen</button></div></header>
      <main class="content" id="main">${renderPage(page, i)}</main>
    </section></div>`;
  }

  function pageHead(title, description, actions = '') {
    return `<header class="page-head"><div class="page-title"><h2>${title}</h2><p>${description}</p></div>${actions ? `<div class="page-actions">${actions}</div>` : ''}</header>`;
  }

  function renderStageWizard(activeStage) {
    const stages = [
      { key: 'discovery', label: 'Discovery', icon: '◉' },
      { key: 'genesis', label: 'Genesis', icon: '◇' },
      { key: 'businessModel', label: 'Business Model', icon: '◈' },
      { key: 'gofabric', label: 'Go Fabric', icon: '→' }
    ];
    const stageIndex = { discovery: 0, genesis: 1, businessModel: 2, gofabric: 3 };
    const activeIdx = stageIndex[activeStage] ?? 0;
    const steps = stages.map((s, idx) => {
      const done = idx < activeIdx;
      const active = idx === activeIdx;
      const cls = active ? 'active' : done ? 'done' : '';
      return `<button class="stage-step ${cls}" data-action="go-stage" data-stage="${s.key}"><span class="stage-step-num">${done ? '✓' : idx + 1}</span><span class="stage-step-label">${s.label}</span></button>`;
    }).join('<span class="stage-step-divider"></span>');
    return `<div class="stage-wizard">${steps}</div>`;
  }

  function renderContextualGuide(i) {
    const r = readiness(i);
    const role = ROLES[state.role]?.name || '';
    const guides = {
      overview: `Vista general de la iniciativa. Revisá el progreso y hacé clic en "Continuar trabajo" para ir al siguiente paso pendiente.`,
      discoveryCall: `Como ${role}, completá la ficha de 15 minutos con el cliente. Cargá una transcripción como complemento, no como sustituto de la validación humana.`,
      genesis: `Como ${role}, respondé las decisiones técnicas iniciales. El wizard es adaptativo: cada respuesta condiciona las siguientes. Pedí recomendación de IA cuando no estés seguro.`,
      businessModel: `Como ${role}, completá los 9 bloques del canvas. Los campos se pueden pre-llenar desde el Discovery confirmado.`,
      solution: `Como ${role}, revisá la propuesta de solución generada desde Discovery y Genesis. Editá lo necesario y confirmá cuando represente lo acordado con el cliente.`,
      requirements: `Como ${role}, verificá que las historias y criterios sean implementables sin adivinar. Confirmá la revisión técnica cuando esté listo.`,
      architecture: `Como ${role}, completá la arquitectura conceptual: experiencia, orquestador, capacidades, herramientas, seguridad y NFR.`,
      backlog: `Como ${role}, revisá el backlog inicial, el alcance del PoC y la estrategia de testing. Ajustá lo que sea necesario.`,
      validation: `Como ${role}, resolvé supuestos y decisiones bloqueantes. Ningún ítem pendiente puede pasar a Ready to Build sin evidencia.`,
      ready: `Este es el gate final. Cuando los 16 controles estén completos, podés exportar el AI Development Package.`
    };
    const simple = false;
    const glossary = {
      genesis: 'Genesis: decisiones técnicas iniciales que condicionan la arquitectura. No reemplazan el diseño detallado.',
      businessModel: 'Canvas: 9 bloques que describen cómo la solución crea valor y se sostiene.',
      solution: 'Orquestador: la pieza que coordina los pasos. Capacidades: lo que la solución hace. Control humano: quién aprueba antes de actuar.',
      architecture: 'Orquestador: coordina los pasos. Tool calling: la IA usa herramientas externas (un sistema, una base). NFR: requisitos de calidad, como seguridad, velocidad o disponibilidad.',
      requirements: 'Épica: un bloque grande de funcionalidad. Historia: una acción concreta desde el punto de vista de un usuario. Criterio de aceptación: cómo sabemos que quedó bien.'
    };
    const simpleNote = simple && glossary[state.page] ? `<div class="context-guide-next" style="margin-top:6px">Glosario: ${glossary[state.page]}</div>` : '';
    const nextStep = !i.callFicha?.confirmedSnapshot ? 'Discovery con el cliente'
      : !i.genesisDesign ? 'Genesis'
      : !i.businessModelCanvas ? 'Business Model'
      : !i.solution.summary ? 'Solution'
      : !i.architecture.orchestrator ? 'Architecture'
      : !i.epics.length ? 'Requirements'
      : r.openBlocking.length ? 'Validation'
      : 'Ready to Build';
    const nextHint = {
      'Discovery con el cliente': 'Falta confirmar la ficha de Discovery con el cliente.',
      Genesis: 'Falta completar el wizard de decisiones técnicas iniciales.',
      'Business Model': 'Falta completar el canvas de modelo de negocio.',
      Solution: 'Falta el resumen de la solución. Generala desde Discovery + Genesis.',
      Architecture: 'Falta definir el orquestador en la arquitectura.',
      Requirements: 'Todavía no hay épicas. Proponelas desde Discovery o cargá las tuyas.',
      Validation: `Quedan ${r.openBlocking.length} bloqueante(s) por resolver.`,
      'Ready to Build': 'Todo listo: podés exportar el paquete.'
    }[nextStep];
    const stepPage = { 'Discovery con el cliente': 'discoveryCall', Genesis: 'genesis', 'Business Model': 'businessModel', Solution: 'solution', Architecture: 'architecture', Requirements: 'requirements', Validation: 'validation', 'Ready to Build': 'ready' }[nextStep];
    const resumeBtn = stepPage && stepPage !== state.page && ROLES[state.role]?.pages.includes(stepPage) ? `<button class="btn btn-sm" data-action="go-page" data-page="${stepPage}">Retomar aquí →</button>` : '';
    return `<div class="context-guide"><div><strong>Acción esperada en esta pantalla</strong><p>${guides[state.page] || ''}</p></div><div class="context-guide-next"><span>Siguiente paso sugerido: ${nextStep}</span><strong>${nextHint}</strong>${resumeBtn}</div>${simpleNote}</div>`;
  }

  function renderPage(page, i) {
    return ({
      overview: renderOverview, discoveryCall: renderDiscoveryCall, genesis: renderGenesis,
      businessModel: renderBusinessModel, solution: renderSolution, requirements: renderRequirements,
      architecture: renderArchitecture, backlog: renderBacklog, validation: renderValidation, ready: renderReady
    }[page] || renderOverview)(i);
  }

  // Discovery con el cliente: ficha de 15 minutos. Los tiempos son guía visual, no cronómetro.
  const CALL_BLOCKS = [
    { id: 'problem', time: '0–2 min', title: 'Problema e impacto' },
    { id: 'case', time: '2–6 min', title: 'Caso reciente' },
    { id: 'exceptions', time: '6–8 min', title: 'Excepciones y límites' },
    { id: 'scope', time: '8–10 min', title: 'Alcance inicial' },
    { id: 'success', time: '10–12 min', title: 'Señal de éxito' },
    { id: 'confirm', time: '12–15 min', title: 'Confirmación y pendientes' }
  ];

  // Campo de la ficha: texto + estado explícito (sin responder / por confirmar / respondido).
  function callInput({ path, label, value, help = '', rows = 2, can, answerStates = {} }) {
    const explicit = answerStates[path];
    const state_ = explicit || (value && String(value).trim() ? 'answered' : 'empty');
    const badgeHtml = state_ === 'to-confirm'
      ? badge('assumption', 'Por confirmar')
      : state_ === 'answered' ? badge('confirmed', 'Respondido') : badge('missing', 'Sin responder');
    return `<div class="field"><label>${escapeHtml(label)} ${badgeHtml}</label><textarea class="textarea" rows="${rows}" data-field="callFicha.answers.${path}" ${can ? '' : 'readonly'} placeholder="Respuesta del cliente">${escapeHtml(value || '')}</textarea>${help ? `<div class="help">${escapeHtml(help)}</div>` : ''}</div>`;
  }

  // Repreguntas: se despliegan solo cuando el facilitador las necesita.
  function callFollowUps(items) {
    return `<details class="call-followups"><summary>Repreguntas</summary><ul>${items.map(q => `<li>${escapeHtml(q)}</li>`).join('')}</ul></details>`;
  }

  function renderDiscoveryCall(i) {
    const cf = i.callFicha;
    const can = canEdit('discoveryCall');
    const a = cf.answers;
    const callInputFor = opts => callInput({ ...opts, can, answerStates: cf.answerStates });
    const block = (idx, body) => {
      const b = CALL_BLOCKS[idx];
      return `<section class="card call-block" id="call-block-${b.id}"><div class="card-head"><div><h3>${idx + 1}. ${b.title}</h3><p>${b.time}</p></div></div><div class="card-body">${body}</div></section>`;
    };
    const blocks = [
      block(0, `${callInputFor({ path: 'problem.text', label: 'Problema de negocio', value: a.problem.text, rows: 3 })}
        ${callInputFor({ path: 'problem.impact', label: 'Impacto', value: a.problem.impact })}
        ${callInputFor({ path: 'problem.team', label: 'Equipo afectado', value: a.problem.team })}
        ${callInputFor({ path: 'problem.users', label: 'Quién lo usa o lo vive', value: a.problem.users, help: 'Por ejemplo: "Administrativos de cuentas por pagar". Si no lo sabés, dejalo vacío.' })}
        ${callFollowUps(['¿Qué pasa hoy y qué se rompe?', '¿Cuánto cuesta o cuánto tarda hoy?', '¿Quién lo sufre primero?'])}`),
      block(1, `${callInputFor({ path: 'case.trigger', label: 'Qué lo dispara', value: a.case.trigger })}
        ${callInputFor({ path: 'case.steps', label: 'Pasos que se hicieron', value: a.case.steps, rows: 3 })}
        ${callInputFor({ path: 'case.people', label: 'Personas involucradas', value: a.case.people })}
        ${callInputFor({ path: 'case.tools', label: 'Herramientas usadas', value: a.case.tools })}
        ${callInputFor({ path: 'case.result', label: 'Resultado final', value: a.case.result })}
        ${callInputFor({ path: 'case.volume', label: 'Cuánto pasa', value: a.case.volume, help: 'Por ejemplo: "unas 40 facturas por día". Si no tenés el número, está bien dejarlo vacío.' })}
        ${callInputFor({ path: 'case.data', label: 'Qué sistemas o planillas usan', value: a.case.data, help: 'Por ejemplo: "el ERP y una planilla de Excel".' })}
        ${callInputFor({ path: 'case.example', label: 'Ejemplo concreto (opcional)', value: a.case.example })}
        ${callFollowUps(['¿Cuál fue el último caso real?', '¿Qué parte tomó más tiempo?'])}`),
      block(2, `${callInputFor({ path: 'exceptions.frequent', label: 'Casos que se salen de lo normal', value: a.exceptions.frequent })}
        ${callInputFor({ path: 'exceptions.rule', label: 'Regla o límite que aplica', value: a.exceptions.rule })}
        ${callInputFor({ path: 'exceptions.businessRules', label: 'Reglas que siempre se cumplen', value: a.exceptions.businessRules, rows: 3, help: 'Por ejemplo: "una factura mayor a $500.000 siempre la aprueba el gerente".' })}
        ${callInputFor({ path: 'exceptions.constraints', label: 'Restricciones (datos sensibles, permisos, plazos)', value: a.exceptions.constraints, rows: 3 })}
        ${callFollowUps(['¿Qué casos quedan siempre para una persona?', '¿Hay tolerancias o umbrales?'])}`),
      block(3, `${callInputFor({ path: 'scope.in', label: 'Qué sí entra en el primer alcance', value: a.scope.in, rows: 3 })}
        ${callInputFor({ path: 'scope.out', label: 'Qué no entra', value: a.scope.out, rows: 3 })}
        ${callFollowUps(['¿Qué mínimo tiene que funcionar en la primera versión?', '¿Qué queda explícitamente afuera?'])}`),
      block(4, `${callInputFor({ path: 'success.expected', label: 'Qué debería mejorar', value: a.success.expected })}
        ${callInputFor({ path: 'success.currentMetric', label: 'Métrica actual (si se conoce)', value: a.success.currentMetric, help: 'Si no se conoce, dejalo vacío: queda como pendiente, no como número inventado.' })}
        ${callFollowUps(['¿Cómo sabremos que funcionó?', '¿Hoy existe algún número de referencia?'])}`),
      block(5, `<div class="call-summary-placeholder">${renderCallSummary(i)}</div>`)
    ];
    const transcriptToggle = `<button class="btn" data-action="toggle-transcript" aria-expanded="${state.showTranscript}">${state.showTranscript ? 'Ocultar transcripción' : 'Cargar transcripción'}</button>`;
    const actions = can ? `${transcriptToggle}<button class="btn" data-action="save-call-draft">Guardar borrador</button><button class="btn btn-primary" data-action="confirm-call-context">Confirmar contexto inicial</button>` : '';
    return `${renderContextualGuide(i)}${renderStageWizard('discovery')}${pageHead('Discovery con el cliente', 'En 15 minutos, registrá el problema, acordá un primer alcance y dejá asignado lo que falta confirmar', actions)}
      <div class="callout" style="margin-bottom:16px"><div class="callout-title">${cf.status === 'confirmed' ? `Contexto confirmado · versión ${cf.version}` : 'Borrador'}</div><p>Los tiempos son una guía visual para la reunión, no un cronómetro.</p></div>
      ${state.showTranscript ? renderCallTranscript(i, can) : ''}
      ${blocks.join('')}`;
  }

  // Revisión local (s6): heurística, no IA. Solo produce sugerencias; nunca escribe en answers.
  function runCallReview(i) {
    const cf = i.callFicha;
    const text = cf.transcript.text || '';
    const sentences = text.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
    const found = [];
    const fieldsByKeyword = [
      { field: 'exceptions.rule', re: /\b(a veces|tolerancia|diferencia|umbral|excepci[oó]n)\b/i, kind: 'question' },
      { field: 'scope.in', re: /\b(solo|sólo|primero|comparar|mostrar)\b/i, kind: 'detail' },
      { field: 'success.currentMetric', re: /\b(tarda|minutos|horas|por factura|tiempo)\b/i, kind: 'question' }
    ];
    sentences.forEach(sentence => {
      fieldsByKeyword.forEach(rule => {
        if (!rule.re.test(sentence)) return;
        const current = getPath(cf, `answers.${rule.field}`) || '';
        const filled = String(current).trim().length > 0;
        // Detalle: el campo está vacío y la frase lo completaría. Contradicción: el campo ya tiene texto distinto.
        const kind = filled ? 'contradiction' : rule.kind;
        found.push({
          id: 's' + Date.now() + Math.random().toString(36).slice(2, 6),
          kind, field: rule.field, fragment: sentence, timecode: '',
          versionA: filled ? String(current) : '', versionB: sentence,
          status: 'pending'
        });
      });
    });
    // Evita duplicar sugerencias iguales ya pendientes.
    const seen = new Set(cf.suggestions.filter(s => s.status === 'pending').map(s => s.field + '|' + s.fragment));
    cf.suggestions = cf.suggestions.concat(found.filter(s => !seen.has(s.field + '|' + s.fragment)));
    return found.length;
  }

  function renderCallReview(i, can) {
    const cf = i.callFicha;
    const pending = cf.suggestions.filter(s => s.status === 'pending');
    const labels = { detail: 'Detalle', contradiction: 'Contradicción', question: 'Pregunta' };
    const rows = pending.length ? pending.map(s => `<div class="call-suggestion" data-kind="${s.kind}">
        <div class="help">${labels[s.kind]} · campo: ${escapeHtml(s.field)} · origen: transcripción${s.source === 'ai' ? ' · sugerido por IA' : ''}</div>
        <blockquote>“${escapeHtml(s.fragment)}”</blockquote>
        ${s.kind === 'contradiction' ? `<div class="call-compare"><div><strong>Formulario</strong><p>${escapeHtml(s.versionA)}</p></div><div><strong>Transcripción</strong><p>${escapeHtml(s.versionB)}</p></div></div><p class="help">Decide una persona: esta vista no modifica la ficha.</p>` : ''}
        ${can ? `<div style="display:flex;gap:6px"><button class="btn btn-sm" data-action="accept-call-suggestion" data-id="${s.id}">Aceptar</button><button class="btn btn-sm" data-action="defer-call-suggestion" data-id="${s.id}">Dejar pendiente</button><button class="btn btn-sm" data-action="dismiss-call-suggestion" data-id="${s.id}">Descartar</button></div>` : ''}
      </div>`).join('') : `<div class="empty"><strong>Sin sugerencias pendientes.</strong>Ejecutá la revisión después de guardar la transcripción.</div>`;
    return `<div class="call-review">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px">
        ${can ? `<button class="btn btn-sm" data-action="run-call-review">Revisar transcripción (local)</button>` : ''}
        ${can ? `<button class="btn btn-sm" data-action="run-ai-suggest" title="Pide sugerencias a Gemini (Vertex AI) vía el servidor local. La IA no confirma ni aprueba nada.">Pedir sugerencias con IA</button>` : ''}
      </div>
      ${rows}
    </div>`;
  }

  // Transcripción de la reunión (s5): guardar no dispara análisis. Requiere autorización declarada.
  function renderCallTranscript(i, can) {
    const t = i.callFicha.transcript;
    return `<section class="card call-block" id="call-transcript"><div class="card-head"><div><h3>Transcripción de la reunión</h3><p>Opcional. Cargá un Word, PDF o texto, o pegá el contenido. Guardar no analiza nada: la revisión de hallazgos es una acción aparte.</p></div>${t.mode !== 'none' ? badge('confirmed', t.mode === 'link' ? 'Enlace guardado' : 'Texto guardado') : badge('missing', 'Sin fuente')}</div><div class="card-body">
      ${can ? `<div class="file-dropzone" id="transcript-dropzone">
        <div class="file-dropzone-icon">📄</div>
        <div class="file-dropzone-text"><strong>Arrastrá un archivo aquí</strong><span>o hacé clic para seleccionar .docx, .pdf o .txt</span></div>
        <input type="file" id="transcript-file" accept=".txt,.docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style="position:absolute;inset:0;opacity:0;cursor:pointer">
      </div>` : ''}
      <div class="field"><label>Texto de la transcripción</label><textarea class="textarea" rows="6" data-field="callFicha.transcript.text" ${can ? '' : 'readonly'} placeholder="Pegá la transcripción de la reunión...">${escapeHtml(t.text || '')}</textarea></div>
      <div class="field"><label>O enlace a la grabación o documento</label><input class="input" data-field="callFicha.transcript.link" ${can ? '' : 'readonly'} placeholder="https://..." value="${escapeHtml(t.link || '')}"></div>
      <label class="help" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-field-auth ${t.authorized ? 'checked' : ''} ${can ? '' : 'disabled'}> Tengo autorización para almacenar y procesar esta fuente. <em>(declarado por quien carga; no verificado)</em></label>
      ${can ? `<div style="display:flex;gap:8px;margin-top:12px"><button class="btn btn-sm" data-action="save-call-transcript">Guardar fuente</button></div>` : ''}
      ${t.mode !== 'none' ? `<h4 style="margin:16px 0 8px">Hallazgos de la revisión</h4>${renderCallReview(i, can)}` : ''}
    </div></section>`;
  }

  // Bloque 6 (s3): resumen desde los campos de los bloques 1 a 5 y pendientes con responsable.
  function renderCallSummary(i) {
    const cf = i.callFicha;
    const can = canEdit('discoveryCall');
    const a = cf.answers;
    const summary = [
      ['Problema', 'problem.text', a.problem.text], ['Impacto', 'problem.impact', a.problem.impact], ['Caso reciente', 'case.result', a.case.result],
      ['Excepciones', 'exceptions.frequent', a.exceptions.frequent], ['Alcance (entra)', 'scope.in', a.scope.in], ['Alcance (no entra)', 'scope.out', a.scope.out],
      ['Señal de éxito', 'success.expected', a.success.expected]
    ];
    const pending = cf.openItems;
    const blocking = pending.filter(x => x.blocking && x.status !== 'closed').length;
    const suggested = cf.suggestions.filter(s => s.status === 'pending').length;
    // Tres marcas visuales (plan, paso 8): Confirmado, Pendiente, Sugerido. Nunca se mezclan.
    const mark = (path, v) => {
      const st = cf.answerStates[path] || '';
      if (st === 'to-confirm') return badge('missing', 'Por confirmar');
      if (v && String(v).trim()) return badge('confirmed', cf.status === 'confirmed' ? 'Confirmado' : 'Respondido');
      return badge('missing', 'Sin responder');
    };
    const pendingRows = pending.length
      ? pending.map(x => `<div class="call-pending ${x.blocking ? 'is-blocking' : ''}"><div>${can ? `<input class="input" data-field-pending="${x.id}" value="${escapeHtml(x.question)}" placeholder="Escribí qué falta confirmar" style="margin-bottom:4px">` : `<strong>${escapeHtml(x.question)}</strong>`}<span class="help">${escapeHtml(x.area || 'General')}${x.blocking ? ' · bloquea la confirmación' : ''}</span></div>${can
        ? `<label class="help"><input type="checkbox" data-field-blocking="${x.id}" ${x.blocking ? 'checked' : ''}> Bloquea la aprobación</label> <label class="help">Responsable <select class="input" data-field-owner="${x.id}"><option value="">Sin asignar</option>${['Finanzas', 'Operaciones', 'TI', 'Cliente'].map(o => `<option ${x.owner === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
        : `<span class="help">Responsable: ${x.owner ? escapeHtml(x.owner) : 'Sin asignar'}</span>`}</div>`).join('')
      : `<div class="empty"><strong>Sin pendientes.</strong>Si algo no se sabe, agregalo como pendiente con responsable.</div>`;
    return `<div class="call-summary">
      ${suggested ? `<div class="callout" style="margin-bottom:12px"><div class="callout-title">Sugerido · ${suggested} pendiente(s)</div><p>Hay hallazgos de la transcripción sin decidir. No cambian la ficha hasta que los aceptes.</p></div>` : ''}
      <div class="detected-grid">${summary.map(([l, p, v]) => `<div class="detected-item"><div class="detected-label"><span>${l}</span>${mark(p, v)}</div><div class="detected-value">${escapeHtml(v || 'Sin responder')}</div></div>`).join('')}</div>
      <h4 style="margin:16px 0 8px">Pendientes ${blocking ? `· ${blocking} bloqueante(s)` : ''}</h4>
      ${pendingRows}
      ${can ? `<button class="btn btn-sm" data-action="add-call-pending">+ Agregar pendiente</button>` : ''}
    </div>`;
  }

  function renderOverview(i) {
    const r = readiness(i);
    const stories = i.epics.reduce((n, e) => n + e.stories.length, 0);
    const actions = `<button class="btn" data-action="print">Imprimir resumen</button><button class="btn btn-primary" data-action="go-page" data-page="${r.ready ? 'ready' : state.role === 'business' ? 'discoveryCall' : state.role === 'architect' ? 'solution' : state.role === 'technical' ? 'requirements' : 'validation'}">Continuar trabajo →</button>`;
    const phases = [
      ['Discovery', Boolean(i.discovery.problem), 'Contexto, usuarios, alcance y reglas'],
      ['Solution design', Boolean(i.solution.summary), 'Flujo, capacidades y control humano'],
      ['Specification', i.epics.length > 0, 'Épicas, historias y criterios'],
      ['Validation', r.openBlocking.length === 0, 'Decisiones, supuestos y trazabilidad'],
      ['Ready to Build', r.ready, 'Paquete implementable y aprobado']
    ];
    const activeIndex = Math.min(phases.findIndex(p => !p[1]), phases.length - 1);
    return `${renderContextualGuide(i)}${pageHead(i.title, `${i.industry} · ${i.client || 'Cliente sin identificar'} · Actualizado ${formatDate(i.updatedAt)}`, actions)}
      <div class="grid grid-4" style="margin-bottom:16px">
        <div class="metric"><div class="metric-label">Readiness</div><div class="metric-value">${r.done}/${r.total}</div><div class="metric-caption">controles completos</div></div>
        <div class="metric"><div class="metric-label">Historias</div><div class="metric-value">${stories}</div><div class="metric-caption">con criterios trazables</div></div>
        <div class="metric"><div class="metric-label">Integraciones</div><div class="metric-value">${i.solution.integrations.length}</div><div class="metric-caption">sistemas identificados</div></div>
        <div class="metric"><div class="metric-label">Bloqueantes</div><div class="metric-value" style="color:${r.openBlocking.length ? 'var(--danger)' : 'var(--green-strong)'}">${r.openBlocking.length}</div><div class="metric-caption">antes de desarrollar</div></div>
      </div>
      <div class="grid grid-sidebar">
        <div class="stack">
          <section class="card card-pad"><div class="progress-meta"><div><div class="metric-label">Completitud de la especificación</div><strong>${r.percent}%</strong></div>${badge(r.ready ? 'confirmed' : 'proposed', r.ready ? 'Ready to Build' : 'En definición')}</div><div class="progress-track"><div class="progress-bar" style="width:${r.percent}%"></div></div></section>
          <section class="card"><div class="card-head"><div><h3>Fuente de verdad actual</h3><p>Lo confirmado, propuesto y pendiente en una sola vista.</p></div></div><div class="card-body">
            <h4>Problema</h4><p class="small">${escapeHtml(i.discovery.problem || 'Todavía no definido.')}</p>
            <div class="divider"></div><div class="grid grid-2"><div><h4>Objetivo</h4><p class="small muted">${escapeHtml(i.discovery.objective || 'Pendiente')}</p></div><div><h4>Alcance</h4><p class="small muted">${escapeHtml(i.discovery.scope || 'Pendiente')}</p></div></div>
            <div class="divider"></div>${statusSummary(i)}
          </div></section>
          ${r.openBlocking.length ? `<div class="callout callout-danger"><div class="callout-title">${r.openBlocking.length} decisión(es) bloqueante(s)</div><p>${r.openBlocking.map(d => escapeHtml(d.title)).join(' · ')}</p></div>` : `<div class="callout"><div class="callout-title">Sin decisiones bloqueantes</div><p>La iniciativa puede avanzar a revisión final.</p></div>`}
        </div>
        <aside class="card"><div class="card-head"><div><h3>Camino a Ready to Build</h3><p>Cada rol mejora la misma especificación.</p></div></div><div class="card-body phase-list">${phases.map((p, idx) => `<div class="phase ${p[1] ? 'done' : idx === activeIndex ? 'active' : ''}"><span class="phase-index">${p[1] ? '✓' : idx + 1}</span><div><div class="phase-title">${p[0]}</div><div class="phase-desc">${p[2]}</div></div>${p[1] ? badge('confirmed', 'Completo') : ''}</div>`).join('')}</div></aside>
      </div>`;
  }

  function renderTranscriptCapture(i, can) {
    return `<section class="card"><div class="card-head"><div><h3>Evidencia complementaria: conversación o archivo</h3><p>Opcional. Cargá un Word (.docx) o texto (.txt), o pegá la transcripción para respaldar el formulario. El análisis es local y no reemplaza la validación humana.</p></div>${i.transcript ? badge('confirmed', 'Fuente guardada') : badge('missing', 'Sin fuente')}</div><div class="card-body">
      ${can ? `<div class="file-dropzone" id="transcript-dropzone">
        <div class="file-dropzone-icon">📄</div>
        <div class="file-dropzone-text"><strong>Arrastrá un archivo aquí</strong><span>o hacé clic para seleccionar .docx, .pdf o .txt</span></div>
        <input type="file" id="transcript-file" accept=".txt,.docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style="position:absolute;inset:0;opacity:0;cursor:pointer">
      </div>` : ''}
      <div class="field"><label>Conversación o notas <span>No reemplaza la validación humana</span></label><textarea class="textarea" style="min-height:210px" data-field="transcript" ${can ? '' : 'readonly'} placeholder="Pegá aquí la transcripción completa de la reunión o cargala desde un archivo...">${escapeHtml(i.transcript)}</textarea></div>
      ${can ? `<div style="display:flex;gap:8px"><button class="btn btn-primary" data-action="analyze-transcript">Analizar y completar</button><button class="btn" data-action="clear-transcript">Limpiar</button></div>` : ''}
    </div></section>`;
  }

  function analyzeTranscript(text, i) {
    const t = text.trim();
    if (!t) { toast('Pegá una transcripción antes de analizar.', 'error'); return; }
    const sentences = t.replace(/\n+/g, ' ').split(/[.!?]+/).map(s => s.replace(/^[^:]{2,25}:\s*/, '').trim()).filter(s => s.length > 20);
    const pick = regex => sentences.find(s => regex.test(s)) || '';
    // Interpretación por intención: resume cada campo en lenguaje propio, sin copiar oraciones.
    const sys = [...new Set((t.match(/\b(ServiceNow|SharePoint|SAP|Salesforce|Dynamics 365|Oracle|Workday|Jira|Azure DevOps)\b/gi) || []).map(titleCase))];
    const channelsFound = [...new Set((t.match(/\b(correo|portal)\b/gi) || []).map(titleCase))];
    const hasReadOnly = /solo lectura|sólo lectura/i.test(t);
    const hasApproval = /aprob/i.test(t);
    const hasCloud = /nube/i.test(t);
    const hasSensitive = /sensible/i.test(t);
    const hasDocs = /documentaci[oó]n faltante|documentos/i.test(t);
    const hasAnalysis = /an[aá]lisis inicial|analiz/i.test(t);
    const metricsNamed = /tiempo promedio|porcentaje|m[eé]tric|kpi/i.test(t);
    const volumeMatch = t.match(/\b(?:cerca de|aproximadamente|unos?|alrededor de)?\s*([\d.]+)\s*(facturas|reclamos|casos|documentos|transacciones|solicitudes)(?:\s+(mensuales|por mes|diarios|por día|semanales))?/i);
    const users = [...new Set((t.match(/\b(analistas?(?: de [a-záéíóúñ]+)?|supervisores?|empleados?|operadores?|clientes?|proveedores?|auditores?|administradores?)\b/gi) || []).map(titleCase))];
    const channelsTxt = channelsFound.length ? ` Los casos llegan por ${channelsFound.map(c => c.toLowerCase()).join(' y ')}.` : '';
    const manual = /manual|a mano|revis\w* todo/i.test(t);
    // Problema: se redacta con palabras clave, no se copia la oración original del cliente.
    const painTopic = (t.match(/\b(demora|demoras|retraso|retrasos|errores?|reprocesos?|pierden tiempo|carga manual|manual)\b/gi) || []).length;
    const problem = manual || painTopic
      ? `El proceso depende de trabajo manual y genera demoras o retrabajo.${channelsTxt}`
      : '';
    // Objetivo: verbo de mejora + lo que el cliente quiere mejorar, en forma propia.
    const goalMatch = t.match(/\b(reducir|mejorar|automatizar|acelerar|detectar|optimizar)\s+([^,.;\n]+)/i);
    const objective = goalMatch ? `${titleCase(goalMatch[1].toLowerCase()).replace(/^./, c => c.toUpperCase())} ${goalMatch[2].trim()}.` : '';
    const constraints = [
      hasReadOnly ? 'Primera etapa solo lectura; no se modifica ningún caso automáticamente.' : '',
      hasApproval ? 'Una persona aprueba cualquier recomendación antes de actualizar un caso.' : '',
      hasSensitive && hasCloud ? 'La información sensible no puede salir de la nube del cliente.' : ''
    ].filter(Boolean).join(' ');
    const metricNames = [...new Set((t.match(/tiempo promedio[^,.;\n]*|porcentaje de [^,.;\n]+|m[eé]tricas?[^,.;\n]*|kpi[^,.;\n]*/gi) || []).map(m => m.trim()))];
    const success = metricsNamed && metricNames.length
      ? `Medir: ${metricNames.join('; ')}.`
      : '';
    const rules = hasApproval ? 'Toda recomendación requiere aprobación humana antes de actualizar un caso.' : '';
    const data = [
      sys.length ? `Información de casos y documentos en ${sys.join(' y ')}.` : '',
      hasDocs ? 'Documentos adjuntos a cada reclamo para verificar completitud.' : ''
    ].filter(Boolean).join(' ');
    const steps = [];
    if (/descarg/i.test(t)) steps.push('descargan los documentos');
    if (/busc/i.test(t)) steps.push('buscan el caso en el sistema');
    if (/revis/i.test(t)) steps.push('revisan la información');
    const process = [
      channelsFound.length ? `Entrada: ${channelsFound.map(c => c.toLowerCase()).join(' y ')}.` : '',
      steps.length ? `Pasos actuales: ${steps.join(', ')}.` : ''
    ].filter(Boolean).join(' ');
    const proposed = {
      problem,
      objective,
      users: users.join('; '),
      volume: volumeMatch ? `${volumeMatch[1]} ${volumeMatch[2]} ${volumeMatch[3] || ''}`.trim() : '',
      currentProcess: process,
      scope: goalMatch ? `Asistir el proceso para ${goalMatch[1].toLowerCase()} ${goalMatch[2].trim()}.` : '',
      businessRules: rules,
      data,
      constraints,
      success
    };
    Object.entries(proposed).forEach(([key, value]) => {
      if (value) { i.discovery[key] = value; i.discovery.statuses[key] = 'proposed'; }
    });
    if (sys.length) {
      i.solution.integrations = sys;
      i.solution.status = 'proposed';
    }
    i.transcript = t;
    i.history.unshift({ date: nowIso(), actor: 'Agentic Fabric', action: `Transcripción analizada; ${Object.values(proposed).filter(Boolean).length} campos detectados` });
    save();
    render();
    toast('Transcripción analizada. Revisá y confirmá lo detectado.', 'success');
  }

  // Genesis: wizard de arquitectura guiada que usa el contexto de Discovery.
  function renderGenesis(i) {
    const can = canEdit('genesis');
    const step = state.archWizardStep || 0;
    const actions = can
      ? `<button class="btn" data-action="genesis-clear">Reiniciar wizard</button><button class="btn btn-primary" data-action="genesis-confirm">Confirmar diseño Genesis</button>`
      : '';
    const body = typeof ArchitectureWizard === 'undefined'
      ? `<div class="card"><div class="card-body"><p class="muted">Cargando componente de Genesis…</p></div></div>`
      : `<section class="card"><div class="card-head"><div><h3>Genesis · Arquitectura guiada</h3><p>Respondé una pregunta a la vez. Las recomendaciones usan el contexto de Discovery.</p></div>${badge(i.genesisDesign ? 'confirmed' : 'proposed')}</div><div class="card-body">${ArchitectureWizard.render(i, step, state.archWizardRecommendation, state.aiLoading)}</div></section>`;
    return `${renderContextualGuide(i)}${renderStageWizard('genesis')}${pageHead('Genesis', 'Decisiones técnicas iniciales: despliegue, usuarios, integraciones, datos y seguridad.', actions)}
      ${!can ? `<div class="callout" style="margin-bottom:16px"><div class="callout-title">Vista de consulta para ${ROLES[state.role].name}</div><p>Solution Architect define Genesis; Business valida el impacto en el modelo de negocio.</p></div>` : ''}
      <div class="grid grid-sidebar"><div class="stack">${body}</div>
        <aside class="stack"><section class="card"><div class="card-head"><div><h3>Contexto de Discovery</h3></div></div><div class="card-body"><p class="small"><strong>Problema:</strong> ${escapeHtml(i.discovery.problem || 'Pendiente')}</p><p class="small"><strong>Usuarios:</strong> ${escapeHtml(i.discovery.users || 'Pendiente')}</p><p class="small"><strong>Alcance:</strong> ${escapeHtml(i.discovery.scope || 'Pendiente')}</p><p class="small"><strong>Restricciones:</strong> ${escapeHtml(i.discovery.constraints || 'Pendiente')}</p></div></section></aside>
      </div>`;
  }

  function renderBusinessModel(i) {
    const can = canEdit('businessModel');
    const bmc = i.businessModelCanvas || {};
    const blocks = [
      { key: 'customerSegments', label: 'Segmentos de clientes', hint: '¿Quiénes son los usuarios o clientes?' },
      { key: 'valuePropositions', label: 'Propuesta de valor', hint: '¿Qué problema resuelve y para quién?' },
      { key: 'channels', label: 'Canales', hint: '¿Cómo llega la solución a los usuarios?' },
      { key: 'customerRelationships', label: 'Relaciones con clientes', hint: '¿Cómo se interactúa con los usuarios?' },
      { key: 'revenueStreams', label: 'Flujos de ingreso', hint: '¿Cómo se mide el valor o el retorno?' },
      { key: 'keyResources', label: 'Recursos clave', hint: '¿Qué datos, sistemas o equipos son críticos?' },
      { key: 'keyActivities', label: 'Actividades clave', hint: '¿Qué proceso debe hacer la solución?' },
      { key: 'keyPartnerships', label: 'Alianzas clave', hint: '¿Qué sistemas o proveedores integran?' },
      { key: 'costStructure', label: 'Estructura de costos', hint: '¿Qué costos o riesgos hay que controlar?' }
    ];
    const grid = blocks.map(b => `<div class="field"><label>${escapeHtml(b.label)}</label><textarea class="textarea" rows="3" data-bmc="${b.key}" ${can ? '' : 'readonly'} placeholder="${escapeHtml(b.hint)}">${escapeHtml(bmc[b.key] || '')}</textarea></div>`).join('');
    const prefill = can && i.callFicha?.confirmedSnapshot
      ? `<button class="btn btn-sm" data-action="bmc-prefill">Pre-llenar desde Discovery</button>`
      : '';
    const actions = can
      ? `${prefill}<button class="btn btn-primary" data-action="bmc-save">Guardar Business Model</button>`
      : '';
    return `${renderContextualGuide(i)}${renderStageWizard('businessModel')}${pageHead('Business Model', 'Los 9 bloques del canvas vinculados al contexto confirmado en Discovery.', actions)}
      ${!can ? `<div class="callout" style="margin-bottom:16px"><div class="callout-title">Vista de consulta para ${ROLES[state.role].name}</div><p>Business / TPO y Solution Architect definen el canvas.</p></div>` : ''}
      <div class="card"><div class="card-body"><div class="grid grid-3">${grid}</div></div></div>`;
  }

  function buildGenesisDesignFromWizard(i) {
    const answers = ArchitectureWizard.getAnswers(i);
    const q = ArchitectureWizard.QUESTIONS;
    const get = key => answers[key]?.value || '';
    const patterns = [];
    if (get('deployment') === 'cloud') patterns.push('Cloud-native');
    if (get('deployment') === 'on-premise') patterns.push('On-premise');
    if (get('deployment') === 'hybrid') patterns.push('Hybrid');
    if (get('security') === 'sso') patterns.push('SSO / Identity federation');
    if (get('security') === 'high') patterns.push('Zero-trust / high security');
    if (get('data') === 'events') patterns.push('Event-driven');
    if (get('data') === 'documents') patterns.push('Document processing');

    return {
      deployment: get('deployment'),
      cloudProvider: get('cloudProvider'),
      usersChannel: get('users'),
      integrationProfile: get('integrations'),
      dataType: get('data'),
      securityProfile: get('security'),
      patterns: { items: patterns },
      infrastructure: { deployment: get('deployment'), provider: get('cloudProvider') },
      security: { profile: get('security'), sso: get('security') === 'sso', highSecurity: get('security') === 'high' },
      integrations: { profile: get('integrations'), systems: i.solution.integrations || [] },
      summary: `Despliegue ${get('deployment') || 'por definir'} para usuarios por ${get('users') || 'canal por definir'}, integración ${get('integrations') || 'por definir'}, datos ${get('data') || 'por definir'} y seguridad ${get('security') || 'por definir'}.`
    };
  }

  function renderSolution(i) {
    const can = canEdit('solution');
    const actions = can ? `<button class="btn" data-action="generate-solution">Generar desde discovery</button><button class="btn" data-action="executive-summary">Resumen ejecutivo</button><button class="btn btn-primary" data-action="confirm-solution">Guardar propuesta</button>` : '<button class="btn" data-action="executive-summary">Resumen ejecutivo</button>';
    return `${renderContextualGuide(i)}${renderStageWizard('gofabric')}${pageHead('Solution', 'Diseñá solamente las capacidades necesarias. La solución puede ser agéntica o no; la necesidad manda.', actions)}
      ${!can ? `<div class="callout" style="margin-bottom:16px"><div class="callout-title">Vista de consulta para ${ROLES[state.role].name}</div><p>Solution Architect es responsable de diseñar y proponer esta sección.</p></div>` : ''}
      <div class="stack">
        <section class="card"><div class="card-head"><div><h3>Diseño funcional</h3><p>Qué hará la solución y dónde interviene una persona.</p></div>${badge(i.solution.status)}</div><div class="card-body">
          ${field({label:'Resumen de la solución',path:'solution.summary',value:i.solution.summary,type:'textarea',area:'solution'})}
          <div class="grid grid-2">${field({label:'Control humano',path:'solution.humanControl',value:i.solution.humanControl,type:'textarea',area:'solution'})}${field({label:'Proveedor de IA',path:'solution.provider',value:i.solution.provider,type:'textarea',area:'solution',help:'Debe poder cambiar sin redefinir el workflow.'})}</div>
        </div></section>
        <section class="card"><div class="card-head"><div><h3>Workflow propuesto</h3><p>Del disparador al resultado, con fallas y aprobación explícitas.</p></div></div><div class="card-body">${i.solution.workflow.length ? `<div class="flow">${i.solution.workflow.map((w,idx) => `<div class="flow-node"><small>${escapeHtml(w.id)}</small><strong>${escapeHtml(w.name)}</strong><p>${escapeHtml(w.description)}</p></div>${idx < i.solution.workflow.length - 1 ? '<div class="flow-arrow">→</div>' : ''}`).join('')}</div>` : '<div class="empty"><strong>No hay workflow.</strong>Generalo desde el discovery o completalo en arquitectura.</div>'}</div></section>
        <div class="grid grid-2">
          <section class="card"><div class="card-head"><div><h3>Capacidades / agentes</h3><p>Solo los componentes que agregan valor real.</p></div></div><div class="card-body">${i.solution.agents.length ? `<ul class="clean-list">${i.solution.agents.map(a => `<li><div class="item-row"><div class="item-row-main"><span class="item-id">${a.id}</span><span class="item-row-title">${escapeHtml(a.name)}</span><div class="item-row-desc">${escapeHtml(a.purpose)}</div></div>${badge('neutral', a.autonomy)}</div></li>`).join('')}</ul>` : '<div class="empty">Sin capacidades propuestas.</div>'}</div></section>
          <section class="card"><div class="card-head"><div><h3>Integraciones y requisitos AI</h3><p>Dependencias tecnológicas sin atar el diseño al proveedor.</p></div></div><div class="card-body"><h4>Integraciones</h4><ul class="clean-list">${i.solution.integrations.map(x => `<li class="small">${escapeHtml(x)}</li>`).join('') || '<li class="muted small">Pendientes</li>'}</ul><div class="divider"></div><h4>Requisitos de IA</h4><ul class="clean-list">${i.solution.aiRequirements.map(x => `<li class="small">${escapeHtml(x)}</li>`).join('') || '<li class="muted small">Pendientes</li>'}</ul></div></section>
        </div>
        <section class="card"><div class="card-head"><div><h3>Riesgos de solución</h3><p>Cada riesgo debe transformarse en una mitigación o decisión.</p></div></div><div class="card-body">${i.solution.risks.length ? `<div class="grid grid-3">${i.solution.risks.map((risk,idx) => `<div class="soft-panel"><span class="item-id">RISK-${String(idx+1).padStart(2,'0')}</span><div class="small">${escapeHtml(risk)}</div></div>`).join('')}</div>` : '<div class="empty">No se identificaron riesgos todavía.</div>'}</div></section>
      </div>`;
  }

  // Apartado de carga manual de épicas e historias por el cliente. Se guardan con origen "Carga manual".
  function renderManualSection(i) {
    const epicOptions = i.epics.map(e => `<option value="${e.id}">${e.id} · ${escapeHtml(e.title)}</option>`).join('');
    const toggle = `<div style="display:flex;justify-content:flex-end;margin-bottom:12px"><button class="btn ${state.showManual ? '' : 'btn-primary'}" data-action="toggle-manual" aria-expanded="${state.showManual}">${state.showManual ? 'Ocultar formulario' : '+ Épica / historia'}</button></div>`;
    if (!state.showManual) return toggle;
    return `${toggle}<section class="card" id="manual-section">
      <div class="card-head"><div><h3>Épicas e historias definidas por el cliente</h3><p>Cargá lo que vos necesitás, con tus palabras. Queda con origen manual y pasa la misma revisión que las historias generadas.</p></div></div>
      <div class="card-body stack">
        <div class="field"><label>Épica existente o nueva</label><select class="input" id="manual-epic" data-manual-epic><option value="new">Nueva épica</option>${epicOptions}</select></div>
        <div class="field"><label>Título de la épica</label><input class="input" id="manual-epic-title" placeholder="Ej.: Análisis inicial de reclamos"></div>
        <div class="field"><label>Título de la historia</label><input class="input" id="manual-story-title" placeholder="Ej.: Ver documentación faltante por caso"></div>
        <div class="field"><label>Historia (como… quiero… para…)</label><textarea class="textarea" id="manual-story-statement" placeholder="Como analista, quiero ver qué documentos faltan en cada reclamo, para resolverlo sin revisar todo a mano."></textarea></div>
        <div class="field"><label>Criterios de aceptación <span>uno por línea</span></label><textarea class="textarea" id="manual-story-criteria" placeholder="Dado un reclamo con documentos faltantes, cuando se abre, entonces se listan los faltantes."></textarea></div>
      </div>
      </div>
      <div class="card-footer" style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" data-action="toggle-manual">Cancelar</button><button class="btn btn-primary" data-action="save-manual-story">Guardar épica / historia</button></div>
    </section>`;
  }

  function saveManualStory(i) {
    const pad = (n, size = 2) => String(n).padStart(size, '0');
    const val = id => document.getElementById(id)?.value.trim() || '';
    const epicSel = val('manual-epic');
    const epicTitle = val('manual-epic-title');
    const storyTitle = val('manual-story-title');
    const statement = val('manual-story-statement');
    const criteria = val('manual-story-criteria').split('\n').map(s => s.trim()).filter(Boolean);
    if (epicSel === 'new' && !epicTitle) { toast('Escribí el título de la épica.', 'error'); return; }
    if (!storyTitle && !statement) { toast('Cargá al menos el título o el enunciado de la historia.', 'error'); return; }
    let epic = epicSel !== 'new' ? i.epics.find(e => e.id === epicSel) : null;
    if (epic) {
      // Épica seleccionada: se edita su título con lo que quedó en el campo.
      if (epicTitle && epicTitle !== epic.title) { epic.title = epicTitle; epic.revision = (epic.revision || 1) + 1; }
    } else {
      const n = i.epics.length + 1;
      epic = { id: `EPIC-${pad(n)}`, title: epicTitle, status: 'proposed', source: 'Carga manual', stories: [] };
      i.epics.push(epic);
    }
    if (storyTitle || statement) {
      const seq = i.epics.reduce((n, e) => n + e.stories.length, 0) + 1;
      epic.stories.push({
        id: `HU-${pad(seq, 3)}`, title: storyTitle || statement.slice(0, 60), status: 'proposed',
        statement: statement || storyTitle, requirement: 'Carga manual',
        evidence: { source: 'manual', quote: statement || storyTitle, by: 'Cliente', at: nowIso() }, revision: 1, approvedRevision: null,
        criteria: criteria.map((text, k) => ({ id: `AC-${pad(seq, 3)}-${k + 1}`, text }))
      });
    }
    i.history.unshift({ date: nowIso(), actor: 'Cliente', action: `Carga manual: ${epic.id}` });
    save(); render();
    toast('Épica/historia cargada manualmente.', 'success');
  }

  function renderEmptyStories(i) {
    // Fuente única: las épicas e historias salen solo de la ficha confirmada.
    const confirmed = Boolean(i.callFicha?.confirmedSnapshot);
    const steps = [
      { label: '1. Ficha de Discovery con el cliente', ok: confirmed, okText: `Confirmada · versión ${i.callFicha?.confirmedSnapshot?.version || ''}`.trim(), missText: 'Falta: completá la ficha y confirmá el contexto inicial' },
      { label: '2. Épicas e historias', ok: false, okText: '', missText: 'Se crean desde la ficha confirmada con el botón de arriba' }
    ];
    return `<section class="card">
      <div class="card-head"><div><h3>Todavía no hay épicas ni historias</h3><p>Se proponen a partir de la ficha confirmada con el cliente. Cada historia conserva su origen.</p></div></div>
      <div class="card-body"><div class="stack">
        ${steps.map(s => `<div class="detected-item"><div class="detected-label"><span>${s.label}</span>${s.ok ? badge('confirmed', s.okText) : badge('missing', s.missText)}</div></div>`).join('')}
      </div></div>
    </section>`;
  }

  function renderRequirements(i) {
    const can = canEdit('requirements');
    const storyCount = i.epics.reduce((n,e) => n + e.stories.length,0);
    const confirmedFicha = Boolean(i.callFicha?.confirmedSnapshot);
    const canPropose = ['business', 'technical'].includes(state.role);
    const proposeBtn = canPropose ? `<button class="btn btn-primary" data-action="propose-stories" ${confirmedFicha ? '' : 'disabled title="Confirmá primero la ficha de Discovery"'}>Generar épicas e historias</button>` : '';
    const actions = can ? `${proposeBtn}<button class="btn" data-action="generate-requirements">Generar desde especificación</button><button class="btn" data-action="validate-quality">Validar calidad</button><button class="btn btn-primary" data-action="confirm-technical">Confirmar revisión técnica</button>` : `${proposeBtn}<button class="btn" data-action="validate-quality">Validar calidad</button>`;
    return `${renderContextualGuide(i)}${renderStageWizard('gofabric')}${pageHead('Requirements', `${i.epics.length} épica(s), ${storyCount} historia(s) y criterios verificables con trazabilidad de origen.`, actions)}
      ${!can ? `<div class="callout" style="margin-bottom:16px"><div class="callout-title">Las historias generadas las revisa Technical.</div><p>Agentic Fabric las genera desde la conversación y el cliente puede cargar las suyas en el apartado de carga manual; Technical asegura que puedan implementarse sin adivinar.</p></div>` : ''}
      ${canEdit('manualStories') ? renderManualSection(i) : ''}
      <div class="stack">${i.epics.length ? i.epics.map(epic => `<section class="card epic"><div class="epic-title"><div><div class="epic-id">${epic.id}</div><h3>${escapeHtml(epic.title)}</h3><div class="micro muted">Origen: ${escapeHtml(epic.source)}</div></div>${badge(epic.status)}</div>
        ${epic.stories.map(story => `<article class="story"><div class="story-head"><div><div class="story-title"><span class="item-id">${story.id}</span>${escapeHtml(story.title)}</div></div>${badge(story.status)}</div>
          <div class="micro muted">Revisión ${story.revision ?? 1} · ${storyApproved(story) ? 'Aprobada en esta revisión' : 'Pendiente de aprobación'}${story.evidence ? ` · Origen: ${escapeHtml(story.evidence.source)}` : ''}</div>
          <div class="story-statement">${escapeHtml(story.statement)}</div><ul class="ac-list">${story.criteria.map(ac => `<li><span class="ac-id">${ac.id}</span><span>${escapeHtml(ac.text)}</span></li>`).join('')}</ul>
          ${canEdit('requirements') ? `<div class="story-actions" style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-sm" data-action="edit-story" data-id="${story.id}">Editar (nueva revisión)</button>${storyApproved(story) ? '' : `<button class="btn btn-sm btn-primary" data-action="approve-story" data-id="${story.id}">Aprobar revisión ${story.revision ?? 1}</button>`}</div>` : ''}
          <div class="trace"><span>CLIENT NEED</span>→<span>${story.requirement}</span>→<span>${epic.id}</span>→<span>${story.id}</span>→<span>${story.criteria.map(c=>c.id).join(' · ')}</span></div>
        </article>`).join('')}</section>`).join('') : renderEmptyStories(i)}</div>`;
  }

  function splitLines(text) {
    return String(text || '').split(/\n|;/).map(s => s.trim()).filter(Boolean);
  }

  function detectChannels(text) {
    const t = String(text || '').toLowerCase();
    const channels = [];
    if (/correo|email|mail/.test(t)) channels.push('Correo');
    if (/portal/.test(t)) channels.push('Portal');
    return channels;
  }

  function shortText(text) {
    const t = String(text || '').replace(/\s*\(.*?\)\s*$/, '').trim();
    return t.length > 34 ? `${t.slice(0, 32).trimEnd()}…` : t;
  }

  // Diagrama de componentes: cajas con nombre corto y flechas etiquetadas con la relación.
  function archBox(name, detail, cls = '') {
    return `<div class="arch-comp ${cls}"><strong>${escapeHtml(name)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}</div>`;
  }

  function archEdge(label) {
    return `<div class="arch-edge"><span>${escapeHtml(label)}</span><i></i></div>`;
  }

  // Resume la seguridad en 2-3 controles clave, sin el texto completo.
  function securityTags(text) {
    const t = String(text || '').toLowerCase();
    const tags = [];
    if (/sso/.test(t)) tags.push('SSO');
    if (/rbac|rol/.test(t)) tags.push('RBAC');
    if (/cifrado/.test(t)) tags.push('Cifrado');
    if (/vault|secreto/.test(t)) tags.push('Secretos');
    if (/auditor/.test(t)) tags.push('Auditoría');
    return tags.length ? tags.slice(0, 3).join(' · ') : (text ? shortText(text) : 'Por definir');
  }

  function renderArchFlow(i) {
    const channels = detectChannels(i.discovery.currentProcess);
    const users = splitLines(i.discovery.users);
    const steps = (i.architecture.capabilities || []).slice(0, 3);
    const sources = i.architecture.tools || [];
    const approval = i.solution.humanControl;
    const userName = users[0] || 'Usuario';
    const channelName = channels.join(' / ') || 'Canal de entrada';
    const orchestrator = i.architecture.orchestrator ? 'Orquestador' : 'Orquestador (por definir)';
    const stepsRow = steps.length
      ? steps.map((s, idx) => `${idx ? archEdge('') : ''}${archBox(shortText(s), 'Paso', 'green')}`).join('')
      : archBox('Pasos por definir', '', 'missing');
    const sourcesRow = sources.length
      ? sources.map(t => archBox(shortText(t), /por confirmar/i.test(t) ? 'por confirmar' : 'integración', /por confirmar/i.test(t) ? 'dashed' : '')).join('')
      : archBox('Fuentes por definir', '', 'missing');
    return `<div class="arch-diagram">
      <div class="arch-row">${archBox(userName, 'Actor')}${archEdge('usa')}${archBox(channelName, 'Entrada')}${archEdge('envía solicitud')}${archBox(orchestrator, 'Estado y auditoría', 'blue')}</div>
      <div class="arch-vert"><i></i><span>ejecuta</span></div>
      <div class="arch-row">${stepsRow}</div>
      <div class="arch-vert"><i></i><span>${approval ? 'requiere aprobación' : 'sin aprobación definida'}</span></div>
      <div class="arch-row">${archBox(approval ? 'Aprobación humana' : 'Aprobación por definir', approval ? shortText(i.solution.humanControl) : '', approval ? '' : 'missing')}</div>
      <div class="arch-vert"><i></i><span>consulta</span></div>
      <div class="arch-row">${sourcesRow}</div>
    </div>`;
  }

  function renderArchitecture(i) {
    const can = canEdit('architecture');
    const mode = state.architectureMode || 'form';
    const tab = (id, label, icon, active) => `<button class="arch-tab ${active ? 'active' : ''}" data-action="arch-set-mode" data-mode="${id}"><span>${icon}</span>${label}</button>`;
    const tabs = `<div class="arch-tabs">
      ${tab('form', 'Definición técnica', '✎', mode === 'form')}
      ${tab('wizard', 'Arquitectura guiada', '▷', mode === 'wizard')}
      ${tab('diagram', 'Diagrama interactivo', '⌂', mode === 'diagram')}
      ${tab('import', 'Importar imagen', '⇧', mode === 'import')}
    </div>`;
    const actions = can ? `<button class="btn" data-action="generate-architecture">Proponer arquitectura</button><button class="btn btn-primary" data-action="save-architecture">Guardar diseño</button>` : '';
    const body = mode === 'wizard' ? renderArchitectureWizard(i)
      : mode === 'diagram' ? renderArchitectureDiagram(i)
      : mode === 'import' ? renderArchitectureImport(i)
      : renderArchitectureForm(i);
    return `${renderContextualGuide(i)}${pageHead('Architecture', 'Arquitectura conceptual, integraciones, datos y controles suficientes para construir sin fijar prematuramente un proveedor.', actions)}
      ${!can ? `<div class="callout" style="margin-bottom:16px"><div class="callout-title">Vista de consulta para ${ROLES[state.role].name}</div><p>Solution Architect mantiene esta definición; Technical valida que sea implementable.</p></div>` : ''}
      ${tabs}
      <div class="grid grid-sidebar">
        <div class="stack">${body}</div>
        <aside class="stack"><section class="card"><div class="card-head"><div><h3>AI requirements</h3><p>Capacidades, no proveedor.</p></div></div><div class="card-body"><ul class="clean-list">${i.solution.aiRequirements.map(x => `<li class="small">${escapeHtml(x)}</li>`).join('') || '<li class="muted small">Pendiente</li>'}</ul><div class="divider"></div><h4>Provider</h4><p class="small muted">${escapeHtml(i.solution.provider)}</p></div></section>
          <section class="card"><div class="card-head"><div><h3>Límites de autonomía</h3></div></div><div class="card-body"><p class="small">${escapeHtml(i.solution.humanControl || 'Pendiente')}</p></div></section></aside>
      </div>`;
  }

  function renderArchitectureForm(i) {
    return `<section class="card"><div class="card-head"><div><h3>Vista conceptual</h3><p>Flujo de punta a punta: quién entra, cómo se procesa, qué fuentes usa y dónde aprueba una persona.</p></div>${badge(i.architecture.status)}</div><div class="card-body"><div class="architecture-canvas">
            ${renderArchFlow(i)}
            <div class="arch-row arch-support">${archBox('Datos', i.architecture.dataStore ? shortText(i.architecture.dataStore) : 'Por definir', i.architecture.dataStore ? '' : 'missing')}${archBox('Seguridad', securityTags(i.architecture.security), i.architecture.security ? '' : 'missing')}</div>
          </div></div></section>
          <section class="card"><div class="card-head"><div><h3>Definición técnica</h3><p>Contenido editable solo por Architecture.</p></div></div><div class="card-body"><div class="grid grid-2">
            ${field({label:'Experiencia',path:'architecture.experience',value:i.architecture.experience,type:'textarea',area:'architecture'})}
            ${field({label:'Orquestador',path:'architecture.orchestrator',value:i.architecture.orchestrator,type:'textarea',area:'architecture'})}
            ${field({label:'Capacidades (una por línea)',path:'architecture.capabilities',value:i.architecture.capabilities.join('\n'),type:'textarea',area:'architecture'})}
            ${field({label:'Herramientas / APIs (una por línea)',path:'architecture.tools',value:i.architecture.tools.join('\n'),type:'textarea',area:'architecture'})}
            ${field({label:'Datos y persistencia',path:'architecture.dataStore',value:i.architecture.dataStore,type:'textarea',area:'architecture'})}
            ${field({label:'Seguridad',path:'architecture.security',value:i.architecture.security,type:'textarea',area:'architecture'})}
            ${field({label:'Requisitos no funcionales',path:'architecture.nfr',value:i.architecture.nfr,type:'textarea',area:'architecture'})}
          </div></div></section>`;
  }

  function renderArchitectureWizard(i) {
    if (typeof ArchitectureWizard === 'undefined') {
      return `<div class="card"><div class="card-body"><p class="muted">Cargando componente de arquitectura guiada…</p></div></div>`;
    }
    const step = state.archWizardStep || 0;
    return `<section class="card"><div class="card-head"><div><h3>Arquitectura guiada</h3><p>Respondé una pregunta a la vez. Podés pedir una recomendación de IA cuando no estés seguro.</p></div>${badge(i.architecture.status)}</div><div class="card-body">${ArchitectureWizard.render(i, step, state.archWizardRecommendation, state.aiLoading)}</div></section>`;
  }

  function renderArchitectureDiagram(i) {
    const can = canEdit('architecture');
    return `<section class="card"><div class="card-head"><div><h3>Diagrama interactivo</h3><p>Crear, conectar y configurar componentes. Guardá para persistir la versión.</p></div>${badge(i.architecture.status)}</div><div class="card-body"><div id="architecture-diagram-root" class="diagram-root ${can ? '' : 'diagram-readonly'}" data-can-edit="${can ? '1' : '0'}"><p class="muted">Cargando editor…</p></div></div></section>`;
  }

  function renderArchitectureImport(i) {
    const can = canEdit('architecture');
    if (!can) return `<section class="card"><div class="card-body"><p class="muted">Solo Solution Architect puede importar arquitecturas.</p></div></section>`;
    const result = state.archImportResult;
    return `<section class="card"><div class="card-head"><div><h3>Importar arquitectura desde imagen</h3><p>Subí un diagrama PNG, JPG o JPEG. La IA identificará componentes y conexiones; vos confirmás antes de incorporarlos.</p></div>${badge(i.architecture.status)}</div><div class="card-body">
      <div class="import-dropzone">
        <input type="file" id="arch-import-file" accept="image/png,image/jpeg,image/jpg" data-action="arch-import-file">
        <label for="arch-import-file">Seleccionar imagen</label>
        <p class="small muted">Formatos: PNG, JPG, JPEG. Máximo 5 MB.</p>
      </div>
      ${result ? renderImportResult(result) : ''}
    </div></section>`;
  }

  function renderImportResult(result) {
    const nodes = (result.nodes || []).map((n, idx) => `<li class="import-item import-${n.confidence?.toLowerCase() || 'inferido'}"><strong>${escapeHtml(n.name)}</strong> <span class="badge badge-${n.confidence === 'CLARO' ? 'confirmed' : n.confidence === 'INFERIDO' ? 'assumption' : 'missing'}">${escapeHtml(n.confidence || 'inferido')}</span><div class="small muted">${escapeHtml(n.description || '')}</div></li>`).join('');
    const edges = (result.edges || []).map(e => `<li class="import-item import-${e.confidence?.toLowerCase() || 'inferido'}">${escapeHtml(e.sourceName)} → ${escapeHtml(e.targetName)} <span class="small muted">(${escapeHtml(e.label || e.type || '')})</span></li>`).join('');
    return `<div class="import-result">
      <h4>Componentes identificados</h4><ul class="clean-list">${nodes || '<li class="muted">Sin componentes</li>'}</ul>
      <h4>Conexiones detectadas</h4><ul class="clean-list">${edges || '<li class="muted">Sin conexiones</li>'}</ul>
      ${result.ambiguities?.length ? `<h4>Ambigüedades</h4><ul class="clean-list">${result.ambiguities.map(a => `<li class="small muted">${escapeHtml(a)}</li>`).join('')}</ul>` : ''}
      ${result.missingInfo?.length ? `<h4>Información faltante</h4><ul class="clean-list">${result.missingInfo.map(m => `<li class="small muted">${escapeHtml(m)}</li>`).join('')}</ul>` : ''}
      <div style="margin-top:14px"><button class="btn btn-primary" data-action="arch-import-confirm">Incorporar al diagrama</button> <button class="btn" data-action="arch-import-discard">Descartar</button></div>
    </div>`;
  }

  function renderBacklog(i) {
    const can = canEdit('backlog');
    const actions = can ? `<button class="btn" data-action="generate-backlog">Regenerar backlog</button><button class="btn btn-primary" data-action="confirm-technical">Confirmar revisión técnica</button>` : '';
    return `${renderContextualGuide(i)}${pageHead('Backlog', 'Plan inicial de implementación priorizado. No reemplaza la gestión del delivery; empaqueta un punto de partida coherente.', actions)}
      <div class="grid grid-sidebar"><section class="card"><div class="card-head"><div><h3>Backlog inicial</h3><p>Features, enablers y calidad vinculados a la especificación.</p></div>${badge(i.testing.status)}</div><div class="table-wrap"><table><thead><tr><th>ID</th><th>Ítem</th><th>Tipo</th><th>Prioridad</th><th>Estimación</th><th>Estado</th></tr></thead><tbody>${i.backlog.map(b => `<tr><td><span class="item-id">${b.id}</span></td><td><strong>${escapeHtml(b.title)}</strong></td><td>${escapeHtml(b.type)}</td><td>${escapeHtml(b.priority)}</td><td>${escapeHtml(b.estimate)}</td><td>${badge(b.status)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No hay backlog generado.</td></tr>'}</tbody></table></div></section>
      <aside class="stack"><section class="card"><div class="card-head"><div><h3>PoC Scope</h3><p>La prueba más pequeña que reduce incertidumbre.</p></div></div><div class="card-body">${field({label:'Alcance del PoC',path:'testing.pocScope',value:i.testing.pocScope,type:'textarea',area:'backlog'})}${field({label:'Entornos',path:'testing.environments',value:i.testing.environments,type:'textarea',area:'backlog'})}</div></section>
      <section class="card"><div class="card-head"><div><h3>Testing strategy</h3></div></div><div class="card-body">${field({label:'Verificación',path:'testing.strategy',value:i.testing.strategy,type:'textarea',area:'backlog'})}</div></section></aside></div>`;
  }

  function renderValidation(i) {
    const can = canEdit('validation');
    const cf = i.callFicha || {};
    const snap = cf.confirmedSnapshot;
    const blockingCount = (cf.openItems || []).filter(x => x.blocking && x.status !== 'closed').length;
    const canApprove = ['business', 'reviewer'].includes(state.role) && snap;
    const approveBtn = canApprove && !reviewApproved(i) ? `<button class="btn btn-primary" data-action="approve-specification" ${blockingCount ? 'disabled title="Hay pendientes bloqueantes"' : ''}>Aprobar ${snap.reviewId}</button>` : '';
    const actions = (can ? `<button class="btn" data-action="publish-revision">Publicar revisión</button><button class="btn" data-action="add-decision">Agregar decisión</button><button class="btn btn-primary" data-action="review-all">Ejecutar control final</button>` : `<button class="btn" data-action="publish-revision">Publicar revisión</button>`) + approveBtn;
    const counts = statusCounts(i);
    return `${renderContextualGuide(i)}${pageHead('Validation', 'Ninguna inferencia de IA se convierte silenciosamente en requisito confirmado. Resolvé supuestos y bloqueantes con evidencia.', actions)}
      <div class="grid grid-4" style="margin-bottom:16px"><div class="metric"><div class="metric-label">Confirmados</div><div class="metric-value">${counts.confirmed}</div><div class="metric-caption">con evidencia</div></div><div class="metric"><div class="metric-label">Propuestos</div><div class="metric-value">${counts.proposed}</div><div class="metric-caption">requieren revisión</div></div><div class="metric"><div class="metric-label">Supuestos</div><div class="metric-value">${counts.assumption}</div><div class="metric-caption">no son decisiones</div></div><div class="metric"><div class="metric-label">Pendientes</div><div class="metric-value">${counts.missing}</div><div class="metric-caption">incluye bloqueantes</div></div></div>
      <div class="callout" style="margin-bottom:16px"><div class="callout-title">${snap ? (reviewApproved(i) ? `Revisión ${cf.approvedReview.reviewId} aprobada por ${escapeHtml(cf.approvedReview.by)}` : `Revisión ${snap.reviewId} sin aprobar`) : 'Sin revisión confirmada'}</div><p>${snap ? (reviewApproved(i) ? 'Solo esta revisión se puede exportar. Si cambia la ficha, la aprobación se invalida.' : (blockingCount ? `Quedan ${blockingCount} pendiente(s) bloqueante(s): no se puede aprobar.` : 'Lista para aprobar.')) : 'Confirmá el contexto inicial en Discovery con el cliente.'}</p></div>
      <section class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>Trazabilidad</h3><p>Relaciones entre Discovery, épicas, historias, componentes de arquitectura y decisiones.</p></div></div><div class="card-body"><ul class="clean-list">${(i.traceLinks || []).map(t => `<li><div class="item-row"><div class="item-row-main"><div><span class="badge ${t.status === 'VALID' ? 'badge-success' : 'badge-warning'}">${escapeHtml(t.sourceType)} → ${escapeHtml(t.targetType)}</span><span class="item-row-title">${escapeHtml(t.sourceId)} ${escapeHtml(t.linkType)} ${escapeHtml(t.targetId)}</span></div><div class="item-row-desc">${escapeHtml(t.justification || '')}</div></div></div></li>`).join('') || '<li class="empty">Aún no hay enlaces de trazabilidad. Se crearán al confirmar Discovery, generar requisitos e importar arquitectura.</li>'}</ul></div></section>
      <div class="grid grid-sidebar"><section class="card"><div class="card-head"><div><h3>Decisiones y pendientes</h3><p>Una decisión bloqueante impide Ready to Build.</p></div></div><div class="card-body"><ul class="clean-list">${i.decisions.map(d => `<li><div class="item-row"><div class="item-row-main"><div><span class="item-id">${d.id}</span><span class="item-row-title">${escapeHtml(d.title)}</span></div><div class="item-row-desc">${escapeHtml(d.detail)}</div><div style="margin-top:7px">${d.blocking ? badge('missing','Bloqueante') : badge('neutral','No bloqueante')} ${badge(d.status)}</div></div>${can && d.status !== 'confirmed' ? `<button class="btn btn-sm" data-action="resolve-decision" data-id="${d.id}">Confirmar</button>` : ''}</div></li>`).join('') || '<li class="empty">Sin decisiones registradas.</li>'}</ul></div></section>
      <aside class="stack"><section class="card"><div class="card-head"><div><h3>Aprobaciones por rol</h3><p>Cada responsable valida su parte.</p></div></div><div class="card-body">${Object.entries(ROLES).map(([key,role]) => `<div class="phase ${i.approvals[key] ? 'done' : ''}"><span class="phase-index">${i.approvals[key] ? '✓' : '–'}</span><div><div class="phase-title">${role.name}</div><div class="phase-desc">${i.approvals[key] ? 'Revisión registrada' : 'Pendiente'}</div></div>${state.role === key && !i.approvals[key] ? `<button class="btn btn-sm" data-action="approve-role" data-role="${key}">Aprobar</button>` : ''}</div>`).join('')}</div></section>
      <section class="card"><div class="card-head"><div><h3>Historial</h3></div></div><div class="card-body"><ul class="clean-list">${i.history.slice(0,6).map(h => `<li><div class="small"><strong>${escapeHtml(h.actor)}</strong></div><div class="micro muted">${formatDate(h.date)} · ${escapeHtml(h.action)}</div></li>`).join('')}</ul></div></section></aside></div>`;
  }

  function renderReady(i) {
    const r = readiness(i);
    const approved = reviewApproved(i);
    const exportOk = r.ready && approved;
    const actions = `<button class="btn" data-action="download-json">Descargar JSON</button><button class="btn" data-action="download-spec">Descargar especificación (.md)</button><button class="btn btn-primary" data-action="export-package" ${exportOk ? '' : 'disabled title="Aprobá una revisión de especificación primero"'}>Export AI Development Package (.zip)</button>`;
    return `${renderContextualGuide(i)}${pageHead('Ready to Build', 'El gate evalúa condiciones reales. No alcanza con haber recorrido pantallas: la especificación debe ser completa, trazable y sin bloqueantes.', actions)}
      <section class="card card-pad" style="margin-bottom:16px"><div class="readiness-hero"><div class="readiness-score" style="--score:${r.percent * 3.6}deg"><div class="readiness-score-inner"><strong>${r.done}/${r.total}</strong><span>checks completos</span></div></div><div><span class="ready-state ${r.ready ? 'yes' : 'no'}">${READY_LABEL[r.level]}</span><h2>${r.level === 'ready' ? 'La especificación puede entregarse a desarrollo.' : r.level === 'ready-with-assumptions' ? 'Se puede entregar, con supuestos que hay que confirmar.' : `${r.checks.filter(c => c.level === 'missing').length} control(es) faltan con evidencia.`}</h2><p class="muted">${r.level === 'ready' ? 'El paquete incluye la fuente de verdad validada, historias, arquitectura, controles e instrucciones de implementación.' : r.level === 'ready-with-assumptions' ? 'El paquete se exporta marcando cada supuesto como pendiente de confirmación.' : 'Resolvé los controles pendientes con evidencia concreta antes de exportar.'}</p>${statusSummary(i)}</div></div></section>
      <div class="grid grid-sidebar"><div class="stack"><section class="card"><div class="card-head"><div><h3>Readiness checks</h3><p>Cada control exige evidencia concreta: cifras, umbrales o elementos listados.</p></div></div><div class="card-body"><div class="check-grid">${r.checks.map(c => `<div class="check-item"><span class="check-icon ${c.level === 'ok' ? 'done' : 'todo'}">${c.level === 'ok' ? '✓' : c.level === 'assumption' ? '~' : '!'}</span><span><span class="check-name">${c.name}</span><span class="check-detail">${c.detail}</span></span>${badge(LEVEL_BADGE[c.level].tone, LEVEL_BADGE[c.level].label)}</div>`).join('')}</div></div></section>
        <div class="gate-banner ${r.level === 'ready' ? 'ready' : ''}"><div><div class="callout-title">${READY_LABEL[r.level].toUpperCase()}</div><div class="small muted">${r.level === 'ready' ? 'Fuente de verdad lista para implementación.' : r.level === 'ready-with-assumptions' ? `Supuestos sin confirmar: ${r.assumptions.length + r.unconfirmedFields.length}.` : r.openBlocking.length ? `Bloquea: ${r.openBlocking.map(d=>d.title).join(' · ')}` : 'Completá los controles indicados arriba.'}</div></div><button class="btn ${r.ready ? 'btn-green' : ''}" data-action="${r.ready ? 'export-package' : 'go-page'}" ${r.ready ? '' : 'data-page="validation"'}>${r.ready ? 'Exportar paquete' : 'Resolver pendientes'}</button></div></div>
      <aside class="card"><div class="card-head"><div><h3>AI Development Package</h3><p>Salida autocontenida y legible por humanos o IA.</p></div></div><div class="card-body"><div class="package-tree">AI-DEVELOPMENT-PACKAGE/
├── 00_MASTER_SPEC.md
├── BUSINESS/
│   ├── context.md
│   ├── users.md
│   └── scope.md
├── REQUIREMENTS/
│   ├── epics.md
│   ├── user-stories.md
│   └── acceptance-criteria.md
├── SOLUTION/
│   ├── flows.md
│   ├── architecture.md
│   ├── agents.md
│   └── integrations.md
├── QUALITY/
│   ├── nfr.md
│   ├── security.md
│   └── testing.md
├── DELIVERY/
│   ├── backlog.md
│   └── poc-scope.md
├── GOVERNANCE/
│   ├── decisions.md
│   ├── open-questions.md
│   └── traceability.md
├── canonical-spec.json
└── BUILD_INSTRUCTIONS.md</div></div></aside></div>`;
  }

  function renderModal() {
    if (!state.modal) return '';
    if (state.modal === 'new') return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal-panel><div class="modal-head"><div><h2 id="modal-title">Nueva iniciativa</h2><p>Comenzá con el problema del cliente; el resto se completa durante el discovery.</p></div><button class="close-btn" data-action="close-modal">×</button></div><div class="modal-body">
      <div class="field"><label>Nombre de la iniciativa</label><input class="input" id="new-title" placeholder="Ej. Automatización de facturas" autofocus></div>
      <div class="grid grid-2"><div class="field"><label>Industria</label><select class="select" id="new-industry">${['Banca y servicios financieros','Seguros','Retail','Manufactura','Salud','Energía','Telecomunicaciones','Sector público','Otros'].map(x=>`<option>${x}</option>`).join('')}</select></div><div class="field"><label>Cliente / organización</label><input class="input" id="new-client" placeholder="Nombre o descripción"></div></div>
    </div><div class="modal-footer"><button class="btn" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="create-initiative">Crear y comenzar</button></div></div></div>`;
    if (state.modal === 'initiatives') return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel><div class="modal-head"><div><h2>Iniciativas</h2><p>Todos los roles trabajan sobre la misma fuente de verdad.</p></div><button class="close-btn" data-action="close-modal">×</button></div><div class="modal-body"><div class="initiative-list">${state.initiatives.map(i => `<div class="initiative-row-wrap"><button class="initiative-row" data-action="open-initiative" data-id="${i.id}"><span><strong>${escapeHtml(i.title)}</strong><span>${escapeHtml(i.id)} · ${escapeHtml(i.industry)} · ${formatDate(i.updatedAt)}</span></span>${badge(readiness(i).ready ? 'confirmed' : 'proposed', readiness(i).done + '/' + readiness(i).total)}</button><button class="btn btn-sm initiative-delete" data-action="delete-initiative" data-id="${i.id}" title="Borrar iniciativa" aria-label="Borrar ${escapeHtml(i.title)}">Borrar</button></div>`).join('')}</div></div><div class="modal-footer"><button class="btn" data-action="new-initiative">Nueva iniciativa</button></div></div></div>`;
    if (state.modal === 'source') {
      const i = current();
      return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel><div class="modal-head"><div><h2>Fuente de verdad</h2><p>Vista resumida del canonical-spec compartido por todos los roles.</p></div><button class="close-btn" data-action="close-modal">×</button></div><div class="modal-body"><div class="package-tree" style="max-height:520px">${escapeHtml(JSON.stringify(i,null,2))}</div></div><div class="modal-footer"><button class="btn" data-action="download-json">Descargar JSON</button><button class="btn btn-primary" data-action="close-modal">Cerrar</button></div></div></div>`;
    }
    return '';
  }

  function render() {
    saveUi();
    let html;
    if (state.screen === 'login') html = renderLogin();
    else if (state.screen === 'dashboard') html = renderDashboard();
    else html = state.screen === 'landing' ? renderLanding() : renderShell();
    document.getElementById('app').innerHTML = html + renderModal();
    document.title = state.screen === 'login' ? 'Ingresar · Agentic Fabric' : state.screen === 'dashboard' ? 'Dashboard · Agentic Fabric' : state.screen === 'landing' ? 'Agentic Fabric · Softtek' : `${PAGES[state.page]?.label || 'Agentic Fabric'} · ${current().title}`;
    afterRender();
  }

  function afterRender() {
    if (state.screen === 'app' && state.page === 'architecture' && state.architectureMode === 'diagram') {
      const container = document.getElementById('architecture-diagram-root');
      if (container && typeof ArchitectureDiagramEditor !== 'undefined') {
        ArchitectureDiagramEditor.mount(container, current());
      }
    }
  }

  function renderLogin() {
    return `<div class="landing">
      <header class="landing-header">${brandLockup()}</header>
      <main class="landing-main" id="main">
        <section class="landing-intro">
          <h1>Ingresar</h1>
          <p class="lede">Seleccioná un usuario demo para probar la plataforma.</p>
          <div class="role-grid" style="max-width: 560px; margin: 24px auto;">
            ${[
              {email:'admin@softtek.demo', name:'Admin Softtek', desc:'Todos los roles', role:'business'},
              {email:'business@softtek.demo', name:'Ana Business', desc:'Discovery y negocio', role:'business'},
              {email:'architect@softtek.demo', name:'Carlos Architect', desc:'Solución y arquitectura', role:'architect'},
              {email:'technical@softtek.demo', name:'Diana Technical', desc:'Requerimientos y backlog', role:'technical'},
              {email:'reviewer@softtek.demo', name:'Roberto Reviewer', desc:'Control y aprobación', role:'reviewer'}
            ].map(u => `<button class="role-card" data-action="login" data-email="${u.email}" data-role="${u.role}">
              <span class="role-name">${u.name}</span>
              <span class="role-desc">${u.email}</span>
              <span class="role-scope">${u.desc}</span>
            </button>`).join('')}
          </div>
        </section>
      </main>
    </div>`;
  }

  function renderDashboard() {
    const project = state.projects.find(p => p.id === state.selectedProjectId) || state.projects[0];
    const initiatives = state.initiativesList || [];
    return `<div class="landing">
      <header class="landing-header">${brandLockup()}</header>
      <main class="landing-main" id="main">
        <section class="landing-intro">
          <h1>Proyectos e iniciativas</h1>
          <p class="lede">Seleccioná una iniciativa para continuar o creá una nueva.</p>
          <div class="landing-actions">
            <button class="btn btn-primary" data-action="new-initiative">Nueva iniciativa</button>
            <button class="btn" data-action="logout">Cerrar sesión</button>
          </div>
        </section>
        <section class="landing-section">
          <h2 class="landing-label">Proyecto</h2>
          <div class="field" style="max-width: 400px;">
            <select class="select" data-action="select-project">
              ${state.projects.map(p => `<option value="${p.id}" ${p.id === (project?.id) ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
        </section>
        <section class="landing-section">
          <h2 class="landing-label">Iniciativas</h2>
          ${initiatives.length ? `<div class="initiative-list">${initiatives.map(i => `<button class="initiative-row" data-action="open-initiative" data-id="${i.id}"><span><strong>${escapeHtml(i.title)}</strong><span>${escapeHtml(i.code)} · ${formatDate(i.updatedAt)}</span></span></button>`).join('')}</div>` : '<p>No hay iniciativas en este proyecto.</p>'}
        </section>
      </main>
    </div>`;
  }

  function generateSolution(i) {
    const d = i.discovery;
    i.solution.summary = `Una solución asiste a ${d.users || 'los usuarios definidos'} para ${d.objective || 'mejorar el proceso'}, utilizando los datos disponibles y manteniendo intervención humana en decisiones sensibles.`;
    const integrations = i.solution.integrations.length ? i.solution.integrations : csv(`${d.currentProcess};${d.data}`).filter(x => /SAP|ServiceNow|SharePoint|Salesforce|correo|portal/i.test(x));
    i.solution.integrations = integrations.length ? integrations : ['Sistema actual (por confirmar)', 'Repositorio documental (por confirmar)'];
    i.solution.workflow = [
      { id:'WF-01', name:'Recibir necesidad o caso', description:'Validar entrada e identidad del usuario.' },
      { id:'WF-02', name:'Recuperar contexto', description:'Consultar fuentes permitidas sin inventar datos.' },
      { id:'WF-03', name:'Analizar y validar', description:'Aplicar reglas, detectar faltantes y conservar evidencia.' },
      { id:'WF-04', name:'Proponer resultado', description:'Generar salida estructurada y explicable.' },
      { id:'WF-05', name:'Control humano', description:'Revisar excepciones o decisiones sensibles.' }
    ];
    i.solution.agents = [
      { id:'AG-01', name:'Context Agent', purpose:'Recuperar y estructurar información de las fuentes autorizadas.', autonomy:'Solo lectura' },
      { id:'AG-02', name:'Analysis Agent', purpose:'Aplicar reglas y preparar una propuesta trazable.', autonomy:'Propone; no ejecuta' }
    ];
    i.solution.humanControl = d.businessRules || 'Una persona debe aprobar decisiones sensibles y resolver excepciones.';
    i.solution.aiRequirements = ['Razonamiento: medio/alto', 'Salida estructurada: requerida', 'Tool calling: requerido', 'Trazabilidad de fuentes: requerida'];
    i.solution.risks = ['Acceso o calidad insuficiente de datos', 'Reglas de negocio incompletas', 'Resultados no explicables', 'Automatización fuera de límites acordados'];
    i.solution.status = 'proposed';
    i.history.unshift({date:nowIso(),actor:'Solution Architect',action:'Solución propuesta desde el discovery'});
  }

  function generateArchitecture(i) {
    const d = i.discovery;
    const automated = i.solution.workflow.filter(w => !/aprob|humana/i.test(w.name)).map(w => w.name);
    i.architecture.experience = d.users ? `Experiencia web para ${d.users.trim()}, con permisos por rol` : '';
    i.architecture.orchestrator = 'Orquestador con políticas, estado y auditoría; abstrae el proveedor de IA';
    i.architecture.capabilities = automated;
    i.architecture.tools = i.solution.integrations.slice();
    i.architecture.dataStore = d.data || '';
    i.architecture.security = 'Propuesto: SSO; RBAC; cifrado en tránsito y reposo; secretos gestionados; auditoría. Restricciones del cliente: ' + (d.constraints || 'por definir');
    i.architecture.nfr = d.volume ? `Volumen de referencia: ${d.volume}. Fallas de herramientas explícitas, sin información inventada.` : 'Por definir con el volumen del cliente';
    i.architecture.status = 'proposed';
    i.history.unshift({date:nowIso(),actor:'Solution Architect',action:'Arquitectura conceptual propuesta'});
  }

  async function generateRequirements(i) {
    // Fuente: la ficha confirmada (snapshot). Sin ficha confirmada no se propone nada.
    const snap = i.callFicha?.confirmedSnapshot;
    if (!snap) return;
    const f = snap.fields;
    const d = {
      users: [f.problem.users, f.case.people].filter(Boolean).join('; '),
      objective: f.problem.text,
      scope: f.scope.in,
      businessRules: f.exceptions.businessRules,
      constraints: f.exceptions.constraints,
      success: f.success.expected
    };
    const user = (d.users.split(/[;,]/)[0] || 'usuario').trim().toLowerCase();
    const pad = (n, size = 2) => String(n).padStart(size, '0');
    let acSeq = 0;
    const ac = text => ({ id: `AC-${pad(++acSeq, 3)}`, text });

    // Capacidades: solo del alcance confirmado en la ficha. La transcripción no es fuente de datos.
    let capabilities = lines(d.scope).slice(0, 6);
    if (!capabilities.length) capabilities = ['Resolver el proceso definido en la ficha confirmada'];

    const rules = lines(d.businessRules);
    const constraints = lines(d.constraints);
    const metrics = lines(d.success);
    const objective = d.objective || 'el objetivo definido en el discovery';

    // Cada capacidad es una épica; sus historias cubren un actor y un valor distinto (operar, revisar, auditar).
    let storySeq = 0;
    const storyId = () => `HU-${pad(++storySeq, 3)}`;
    const primaryUser = (d.users.split(/[;,]/)[0] || 'usuario').trim();
    const reviewer = /supervisor|revisor|analista|aprobador/i.test(d.users) ? (d.users.split(/[;,]/).find(u => /supervisor|revisor|analista|aprobador/i.test(u)) || 'revisor').trim() : 'revisor';

    i.epics = capabilities.map((item, idx) => {
      const n = idx + 1;
      const base = item.charAt(0).toLowerCase() + item.slice(1);
      const source = lines(d.scope).includes(item) ? 'Alcance del discovery' : 'Transcripción';
      const storyDefs = [
        {
          title: `Ejecutar ${base}`,
          statement: `Como ${primaryUser}, necesito ${base} para avanzar en ${objective}.`,
          criteria: [
            `Dada una solicitud válida, el sistema ejecuta "${item}" usando solo las fuentes autorizadas.`,
            'Cada resultado indica la fuente de origen de cada dato utilizado.',
            'Si una fuente no responde, el sistema informa la falla y no inventa valores.'
          ]
        },
        {
          title: `Revisar y aprobar el resultado de ${base}`,
          statement: `Como ${reviewer}, necesito revisar y aprobar o rechazar el resultado de ${base} antes de que se comunique.`,
          criteria: [
            'El revisor ve la evidencia asociada a cada resultado antes de decidir.',
            'Un rechazo queda registrado con motivo y no se envía al cliente final.',
            rules.length ? `El resultado cumple la regla de negocio: ${rules[idx % rules.length]}` : 'Las excepciones escalan al supervisor definido.'
          ]
        }
      ];
      if (constraints.length) {
        storyDefs.push({
          title: `Cumplir restricciones de ${base}`,
          statement: `Como responsable de seguridad, necesito que ${base} respete las restricciones del cliente.`,
          criteria: constraints.slice(0, 3).map(c => `Respeta la restricción: ${c}`)
        });
      }
      const stories = storyDefs.map(s => ({
        id: storyId(), title: s.title, statement: s.statement, status: 'proposed',
        requirement: `REQ-${pad(n, 3)}`, criteria: s.criteria.map(ac),
        // Origen explícito: regla sobre el alcance confirmado; la revisión humana aprueba una versión concreta.
        evidence: { source: 'rule', quote: item, by: 'Motor de reglas', at: nowIso() }, revision: 1, approvedRevision: null
      }));
      return { id: `EPIC-${pad(n)}`, title: item, status: 'proposed', source, stories };
    });

    if (metrics.length) {
      const n = i.epics.length + 1;
      i.epics.push({
        id: `EPIC-${pad(n)}`, title: 'Medición de resultados', status: 'proposed', source: 'Criterios de éxito',
        stories: [{
          id: storyId(), title: 'Medir el resultado del proceso',
          statement: `Como responsable del proceso, necesito medir el resultado para verificar: ${objective}.`,
          status: 'proposed', requirement: `REQ-${pad(n, 3)}`,
          criteria: metrics.slice(0, 3).map(m => ac(`Se mide y reporta: ${m}`))
        }]
      });
    }

    // Persistir catálogo de requisitos y trazabilidad hacia el snapshot de Discovery.
    i.requirementCatalog = { catalog: { epics: i.epics }, status: 'PROPOSED' };
    if (API.isLoggedIn()) {
      try {
        await API.saveRequirementCatalog(i.requirementCatalog);
        const snapshotId = i.callFicha.confirmedSnapshot.reviewId;
        for (const epic of i.epics) {
          await API.saveTraceLink({
            sourceType: 'DISCOVERY_SNAPSHOT',
            sourceId: snapshotId,
            targetType: 'EPIC',
            targetId: epic.id,
            linkType: 'DERIVES',
            justification: `Épica derivada del alcance confirmado en ${snapshotId}`
          });
          for (const story of epic.stories) {
            await API.saveTraceLink({
              sourceType: 'EPIC',
              sourceId: epic.id,
              targetType: 'USER_STORY',
              targetId: story.id,
              linkType: 'REFINES',
              justification: `Historia refinada desde ${epic.id}`
            });
          }
        }
      } catch (err) {
        console.warn('No se pudo sincronizar catálogo de requisitos:', err.message);
      }
    }

    await generateBacklog(i);
    i.history.unshift({date:nowIso(),actor:'Developer / Technical',action:'Requisitos e historias generados'});
  }

  async function generateBacklog(i) {
    try {
      const data = await API.generateBacklog();
      i.backlog = (data.epics || []).flatMap((e, ei) =>
        (e.stories || []).map((s, si) => ({
          id: s.code || `BL-${ei + 1}-${si + 1}`,
          title: s.title,
          type: 'Feature',
          priority: s.priority || 'Should',
          estimate: s.estimatedEffort || 'TBD',
          status: 'proposed'
        }))
      );
      i.testing.strategy = 'Pruebas vinculadas a cada criterio de aceptación; contratos de integración; evaluación humana de calidad y seguridad.';
      i.testing.pocScope = data.summary || 'Ver backlog propuesto.';
      i.testing.environments = 'Desarrollo y PoC aislados, con datos sintéticos o anonimizados.';
      i.testing.status = 'proposed';
    } catch (err) {
      toast('No se pudo generar backlog con IA: ' + err.message, 'error');
    }
  }

  // Ficha de Discovery exportable. Confirmado = snapshot; Pendiente y Sugerido se marcan aparte.
  function callFichaMd(i) {
    const cf = i.callFicha;
    const snap = cf.confirmedSnapshot;
    // Lo confirmado sale del snapshot; si no hay, se muestra el borrador marcado como no confirmado.
    const a = snap ? snap.fields : cf.answers;
    const line = (label, v, path) => `- **${label}:** ${String(v || '').trim() || 'Sin responder'}${!snap && cf.answerStates[path] === 'to-confirm' ? ' _(Por confirmar)_' : ''}`;
    const pendings = cf.openItems.map(x => `- [${x.status === 'closed' ? 'x' : ' '}] ${x.question} — responsable: ${x.owner || 'Sin asignar'} — área: ${x.area || 'General'}${x.blocking ? ' — BLOQUEANTE' : ''}`).join('\n') || 'Sin pendientes.';
    const suggested = cf.suggestions.filter(s => s.status === 'pending').map(s => `- (${s.kind}) ${s.field}: “${s.fragment}” — origen: transcripción`).join('\n') || 'Sin sugerencias pendientes.';
    const header = snap ? `Confirmado como versión ${snap.version} por ${snap.role}: ${snap.by} (${snap.at}).` : 'Sin confirmar. Es un borrador.';
    return `# Discovery con el cliente\n\n${header}\n\n## Contexto (confirmado / por confirmar)\n${line('Problema', a.problem.text, 'problem.text')}\n${line('Impacto', a.problem.impact, 'problem.impact')}\n${line('Caso reciente', a.case.result, 'case.result')}\n${line('Excepciones', a.exceptions.frequent, 'exceptions.frequent')}\n${line('Alcance (entra)', a.scope.in, 'scope.in')}\n${line('Alcance (no entra)', a.scope.out, 'scope.out')}\n${line('Señal de éxito', a.success.expected, 'success.expected')}\n\n## Pendientes\n${pendings}\n\n## Sugerido (sin decidir)\n${suggested}\n`;
  }

  function markdownPackage(i) {
    const r = readiness(i);
    const reviewLine = reviewApproved(i) ? `Revisión exportada: ${i.callFicha.approvedReview.reviewId} · aprobada por ${i.callFicha.approvedReview.by} el ${i.callFicha.approvedReview.at}` : 'Revisión exportada: ninguna (sin aprobación)';
    const storyMd = i.epics.flatMap(e => e.stories.map(s => `## ${s.id} · ${s.title}\n\n${s.statement}\n\n**Estado:** ${STATUS[s.status]?.label}\n**Revisión:** ${s.revision ?? 1} · **Aprobada en revisión:** ${s.approvedRevision ?? 'no'} · ${storyApproved(s) ? 'VIGENTE' : 'PENDIENTE'}\n**Origen:** ${s.evidence?.source || 'no registrado'} · **Cita:** ${s.evidence?.quote || 'n/a'} · **Autor:** ${s.evidence?.by || 'n/a'} · **Fecha:** ${s.evidence?.at || 'n/a'}\n**Trazabilidad:** ${s.requirement} → ${e.id} → ${s.id}`)).join('\n\n');
    const acMd = i.epics.flatMap(e => e.stories.flatMap(s => s.criteria.map(c => `- **${c.id}** (${s.id}) — ${c.text}`))).join('\n');
    const epicsMd = i.epics.map(e => `## ${e.id} · ${e.title}\n\nEstado: ${STATUS[e.status]?.label}. Origen: ${e.source}.\n\nHistorias: ${e.stories.map(s=>s.id).join(', ')}`).join('\n\n');
    const flowMd = i.solution.workflow.map((w,idx)=>`${idx+1}. **${w.id} · ${w.name}** — ${w.description}`).join('\n');
    const decisions = i.decisions.map(d=>`- **${d.id} · ${d.title}** — ${d.detail} — Estado: ${STATUS[d.status]?.label}${d.blocking?' — BLOQUEANTE':''}`).join('\n');
    const master = `# ${i.title}\n\n**ID:** ${i.id}  \n**Industria:** ${i.industry}  \n**Cliente:** ${i.client || 'No identificado'}  \n**Estado:** ${READY_LABEL[r.level].toUpperCase()} (${r.done}/${r.total} con evidencia)  \n**Actualizado:** ${i.updatedAt}  \n**${reviewLine}**\n\n## Problema\n\n${i.discovery.problem}\n\n## Objetivo\n\n${i.discovery.objective}\n\n## Usuarios\n\n${i.discovery.users}\n\n## Alcance\n\n${i.discovery.scope}\n\n## Fuera de alcance\n\n${i.discovery.outOfScope}\n\n## Solución\n\n${i.solution.summary}\n\n## Control humano\n\n${i.solution.humanControl}\n\n## Contexto del cliente\n\n${prepMd(i)}\n\n## Reglas de implementación\n\nVer BUILD_INSTRUCTIONS.md. Esta especificación canónica es la fuente de verdad.\n`;
    const build = `# Development Instructions\n\nThis package is the validated source of truth for the solution.\n\n## Rules\n\n1. Implement only CONFIRMED requirements.\n2. Do not introduce business behavior that is not supported by the specification.\n3. Respect scope, user stories, acceptance criteria, business rules, architecture, integrations, security constraints and human approval boundaries.\n4. PROPOSED items are recommendations, not confirmed requirements.\n5. ASSUMPTIONS must not silently become implementation decisions.\n6. If an OPEN QUESTION affects implementation, stop and request clarification.\n7. Every implemented feature must be traceable to a requirement or user story.\n8. Validate implementation against the defined acceptance criteria.\n9. Do not implement OUT OF SCOPE functionality.\n10. When ambiguity exists, do not guess. Request clarification.\n`;
    return {
      '00_MASTER_SPEC.md': master,
      'BUSINESS/context.md': `# Business Context\n\n## Problem\n${i.discovery.problem}\n\n## Objective\n${i.discovery.objective}\n\n## Current process\n${i.discovery.currentProcess}\n\n## Volume\n${i.discovery.volume}\n\n## Business rules\n${i.discovery.businessRules}\n`,
      'BUSINESS/users.md': `# Users and Actors\n\n${i.discovery.users}\n`,
      'BUSINESS/scope.md': `# Scope\n\n## In scope\n${i.discovery.scope}\n\n## Out of scope\n${i.discovery.outOfScope}\n`,
      'REQUIREMENTS/epics.md': `# Epics\n\n${epicsMd}\n`,
      'REQUIREMENTS/user-stories.md': `# User Stories\n\n${storyMd}\n`,
      'REQUIREMENTS/acceptance-criteria.md': `# Acceptance Criteria\n\n${acMd}\n`,
      'REQUIREMENTS/business-rules.md': `# Business Rules\n\n${i.discovery.businessRules}\n`,
      'SOLUTION/flows.md': `# Solution Flow\n\n${flowMd}\n`,
      'SOLUTION/architecture.md': `# Architecture\n\n## Experience\n${i.architecture.experience}\n\n## Orchestrator\n${i.architecture.orchestrator}\n\n## Capabilities\n${i.architecture.capabilities.map(x=>`- ${x}`).join('\n')}\n\n## Data store\n${i.architecture.dataStore}\n`,
      'SOLUTION/agents.md': `# Agents / Capabilities\n\n${i.solution.agents.map(a=>`## ${a.id} · ${a.name}\n\n${a.purpose}\n\nAutonomy: ${a.autonomy}`).join('\n\n')}\n`,
      'SOLUTION/integrations.md': `# Integrations\n\n${i.solution.integrations.map(x=>`- ${x}`).join('\n')}\n\n## Tools\n${i.architecture.tools.map(x=>`- ${x}`).join('\n')}\n`,
      'SOLUTION/data.md': `# Data Requirements\n\n${i.discovery.data}\n`,
      'QUALITY/nfr.md': `# Non-functional Requirements\n\n${i.architecture.nfr}\n`,
      'QUALITY/security.md': `# Security\n\n${i.architecture.security}\n\n## Constraints\n${i.discovery.constraints}\n`,
      'QUALITY/testing.md': `# Testing Strategy\n\n${i.testing.strategy}\n\n## Environments\n${i.testing.environments}\n`,
      'DELIVERY/backlog.md': `# Initial Backlog\n\n${i.backlog.map(b=>`- **${b.id} · ${b.title}** — ${b.type} — ${b.priority} — ${b.estimate} — ${STATUS[b.status]?.label}`).join('\n')}\n`,
      'DELIVERY/poc-scope.md': `# PoC Scope\n\n${i.testing.pocScope}\n\n## Success criteria\n${i.discovery.success}\n`,
      'GOVERNANCE/decisions.md': `# Decisions\n\n${decisions}\n`,
      'GOVERNANCE/open-questions.md': `# Open Questions\n\n${i.decisions.filter(d=>d.status!=='confirmed').map(d=>`- ${d.id}: ${d.title} — ${d.detail}`).join('\n') || 'None.'}\n`,
      'GOVERNANCE/traceability.md': `# Traceability\n\n${i.epics.flatMap(e=>e.stories.map(s=>`- CLIENT NEED → ${s.requirement} → ${e.id} → ${s.id} → ${s.criteria.map(c=>c.id).join(', ')}`)).join('\n')}\n`,
      'DISCOVERY/call-ficha.md': callFichaMd(i),
      'canonical-spec.json': JSON.stringify(i, null, 2),
      'BUILD_INSTRUCTIONS.md': build
    };
  }

  function downloadBlob(name, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  // Export de un solo archivo: la especificación maestra con épicas e historias, lista para compartir.
  function downloadSpec(i) {
    const files = markdownPackage(i);
    const epicsMd = i.epics.map(e => `## ${e.id} · ${e.title}\n\n${e.stories.map(s => `### ${s.id} · ${s.title}\n\n${s.statement}\n\n${s.criteria.map(c => `- ${c.text}`).join('\n')}`).join('\n\n')}`).join('\n\n');
    const content = `${files['00_MASTER_SPEC.md']}\n\n# Épicas e historias\n\n${epicsMd || 'Sin épicas definidas.'}\n`;
    downloadBlob(`ESPECIFICACION-${i.id}.md`, new Blob([content], { type: 'text/markdown;charset=utf-8' }));
    i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: 'Especificación (.md) descargada' });
    save();
    toast('Especificación descargada.', 'success');
  }

  async function exportPackage(i) {
    try {
      const blob = await API.exportPackage();
      downloadBlob(`AI-DEVELOPMENT-PACKAGE-${i.id}.zip`, blob);
      i.history.unshift({date:nowIso(),actor:ROLES[state.role].name,action:'AI Development Package exportado'});
      save();
      toast('Paquete AI-ready exportado.', 'success');
    } catch (err) {
      toast('No se pudo exportar: ' + err.message, 'error');
    }
  }

  function handleClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (button.matches('.modal-backdrop') && event.target.closest('[data-modal-panel]')) return;
    const action = button.dataset.action;
    const i = current();
    const actions = {
      'login': async () => {
        const email = button.dataset.email;
        try {
          await API.login(email);
          state.currentUser = await API.getCurrentUser();
          await loadDashboard();
          render();
        } catch (err) {
          toast('Error de login: ' + err.message, 'error');
        }
      },
      'logout': () => { API.logout(); state.screen='login'; state.role=null; state.initiatives=[]; state.initiativeId=null; render(); },
      'toggle-theme': () => toggleTheme(),
      'select-role': () => { state.role = button.dataset.role; state.screen='app'; state.page='overview'; render(); },
      'select-project': () => { state.selectedProjectId = button.value; loadDashboardProject(); },
      'new-initiative': () => { state.modal='new'; render(); },
      'continue-initiative': () => { state.modal='initiatives'; render(); },
      'close-modal': () => { state.modal=null; render(); },
      'manual-story': () => { state.page='requirements'; state.showManual = true; render(); document.getElementById('manual-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.getElementById('manual-epic-title')?.focus(); },
      'toggle-manual': () => { state.showManual = !state.showManual; render(); },
      'save-manual-story': () => saveManualStory(i),
      'create-initiative': async () => {
        const title = document.getElementById('new-title')?.value.trim();
        if (!title) { toast('Escribí un nombre para la iniciativa.', 'error'); return; }
        const projectId = state.selectedProjectId || state.projects[0]?.id;
        if (!projectId) { toast('No hay proyecto seleccionado.', 'error'); return; }
        try {
          const code = 'INI-' + String(state.initiativesList.length + 1).padStart(3, '0');
          const created = await API.createInitiative(projectId, code, title);
          await load(created.id);
          state.role = state.role || 'business';
          state.screen = 'app';
          state.page = 'discoveryCall';
          state.modal = null;
          await loadDashboard();
          render();
          toast('Iniciativa creada.', 'success');
        } catch (err) {
          toast('Error creando iniciativa: ' + err.message, 'error');
        }
      },
      'delete-initiative': () => {
        const target = state.initiatives.find(x => x.id === button.dataset.id);
        if (!target) return;
        if (!window.confirm(`¿Borrar la iniciativa "${target.title}"? Esta acción no se puede deshacer.`)) return;
        state.initiatives = state.initiatives.filter(x => x.id !== target.id);
        if (state.initiativeId === target.id) { state.initiativeId = state.initiatives[0]?.id || null; state.page = 'overview'; }
        state.modal = state.initiatives.length ? 'initiatives' : null;
        save(); render(); toast('Iniciativa borrada.', 'success');
      },
      'open-initiative': async () => {
        try {
          await load(button.dataset.id);
          state.modal = null;
          state.screen = state.role ? 'app' : 'landing';
          render();
        } catch (err) {
          toast('Error cargando iniciativa: ' + err.message, 'error');
        }
      },
      'switch-initiative': () => { state.modal='initiatives'; render(); },
      'change-role': () => { state.screen='landing'; state.role=null; state.mobileMenu=false; render(); },
      'go-page': () => { const p=button.dataset.page; if (ROLES[state.role].pages.includes(p)) state.page=p; state.mobileMenu=false; render(); window.scrollTo(0,0); },
      'go-stage': () => {
        const stagePages = { discovery: 'discoveryCall', genesis: 'genesis', businessModel: 'businessModel', gofabric: 'solution' };
        const p = stagePages[button.dataset.stage];
        if (p && ROLES[state.role].pages.includes(p)) { state.page = p; state.mobileMenu = false; render(); window.scrollTo(0, 0); }
      },
      'toggle-mobile': () => { state.mobileMenu=!state.mobileMenu; render(); },
      'close-mobile': () => { state.mobileMenu=false; render(); },
      'capture-mode': () => { state.captureMode=button.dataset.mode; render(); },
      'view-source': () => { state.modal='source'; render(); },
      'print': () => window.print(),
      'accept-call-suggestion': btn => {
        if (!canEdit('discoveryCall')) return;
        const cf = i.callFicha;
        const s = cf.suggestions.find(x => x.id === btn.dataset.id);
        if (!s || s.status !== 'pending') return;
        // Solo aceptar escribe en answers, y solo tras decisión explícita. Crea revisión de trabajo, no snapshot.
        if (s.kind === 'question') {
          // Preguntas no completan el dato: pasan a pendientes con responsable sin asignar.
          cf.openItems.push({ id: 'p' + Date.now(), question: s.fragment, owner: 'Sin asignar', area: s.field, blocking: false, status: 'open' });
        } else {
          setPath(cf, `answers.${s.field}`, s.fragment);
          cf.answerStates[s.field] = 'answered';
        }
        if (cf.status === 'confirmed') cf.status = 'draft';
        cf.workRevision = (cf.workRevision || 1) + 1;
        s.status = 'accepted';
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `Sugerencia aceptada en ${s.field}` });
        save(); render(); toast('Sugerencia aceptada en la revisión de trabajo.', 'success');
      },
      'defer-call-suggestion': btn => {
        if (!canEdit('discoveryCall')) return;
        const s = i.callFicha.suggestions.find(x => x.id === btn.dataset.id);
        if (!s) return;
        s.status = 'deferred'; save(); render();
      },
      'dismiss-call-suggestion': btn => {
        if (!canEdit('discoveryCall')) return;
        const s = i.callFicha.suggestions.find(x => x.id === btn.dataset.id);
        if (!s) return;
        s.status = 'dismissed'; save(); render();
      },
      'run-call-review': () => {
        if (!canEdit('discoveryCall')) return;
        if (i.callFicha.transcript.mode === 'none' || !i.callFicha.transcript.text.trim()) {
          toast('La revisión necesita el texto de la transcripción guardado.', 'error'); return;
        }
        const n = runCallReview(i);
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `Revisión local de transcripción: ${n} hallazgo(s) propuesto(s)` });
        save(); render(); toast(n ? `${n} hallazgo(s) propuesto(s). Nada cambió en la ficha.` : 'Sin hallazgos nuevos.', 'success');
      },
      'run-ai-suggest': async () => {
        if (!canEdit('discoveryCall')) return;
        const cf = i.callFicha;
        if (!cf.transcript.text.trim()) {
          toast('La IA necesita el texto de la transcripción guardado.', 'error'); return;
        }
        toast('Pidiendo sugerencias a la IA…');
        let data;
        try {
          data = await API.extractFromTranscription(cf.transcript.text);
        } catch (err) {
          toast(`IA no disponible: ${err.message}. Se usará la revisión local.`, 'error');
          const n = runCallReview(i);
          save(); render();
          toast(n ? `${n} hallazgo(s) local(es).` : 'Sin hallazgos locales.', n ? 'success' : '');
          return;
        }
        // Mapeo de campos sugeridos por IA a la ficha de Discovery.
        const fieldMap = {
          problem: 'problem.text',
          impact: 'problem.impact',
          objective: 'success.expected',
          users: 'problem.users',
          scope: 'scope.in',
          businessRules: 'exceptions.businessRules',
          assumptions: 'exceptions.frequent',
          constraints: 'exceptions.constraints',
          kpis: 'success.expected'
        };
        const suggestedFields = data.suggestedFields || {};
        const seen = new Set(cf.suggestions.filter(s => s.status === 'pending').map(s => s.field + '|' + s.fragment));
        let added = 0;
        Object.entries(suggestedFields).forEach(([backendField, fragment]) => {
          if (!fragment || !fieldMap[backendField]) return;
          const fichaField = fieldMap[backendField];
          if (seen.has(fichaField + '|' + fragment)) return;
          const current = String(getPath(cf, `answers.${fichaField}`) || '');
          const kind = current.trim() && current.trim() !== fragment.trim() ? 'contradiction' : 'detail';
          cf.suggestions.push({
            id: 'ai' + Date.now() + Math.random().toString(36).slice(2, 6),
            kind, field: fichaField, fragment: String(fragment), timecode: '',
            versionA: kind === 'contradiction' ? current : '', versionB: String(fragment),
            status: 'pending', source: 'ai'
          });
          seen.add(fichaField + '|' + fragment);
          added++;
        });
        i.history.unshift({ date: nowIso(), actor: 'IA', action: `Sugerencias de IA: ${added} propuesta(s). Pendientes de decisión humana.` });
        save(); render();
        toast(added ? `${added} sugerencia(s) de IA. Nada cambió en la ficha hasta que las aceptes.` : 'La IA no propuso nada nuevo.', added ? 'success' : '');
      },
      'save-call-transcript': () => {
        if (!canEdit('discoveryCall')) return;
        const t = i.callFicha.transcript;
        if (!t.text.trim() && !t.link.trim()) { toast('Pegá la transcripción o un enlace antes de guardar.', 'error'); return; }
        if (!t.authorized) { toast('Marcá la autorización para guardar esta fuente.', 'error'); return; }
        t.mode = t.text.trim() ? 'pasted' : 'link';
        t.savedAt = nowIso();
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `Fuente de transcripción guardada (${t.mode === 'link' ? 'enlace' : 'texto'})` });
        save(); render(); toast('Fuente guardada. No se analizó nada automáticamente.', 'success');
      },
      'toggle-transcript': () => { state.showTranscript = !state.showTranscript; render(); },
      'save-call-draft': () => {
        if (!canEdit('discoveryCall')) return;
        i.callFicha.savedAt = nowIso();
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: 'Borrador de discovery con el cliente guardado' });
        save(); render(); toast('Borrador guardado.', 'success');
      },
      'confirm-call-context': async () => {
        if (!canEdit('discoveryCall')) return;
        const cf = i.callFicha;
        const missing = [];
        if (!cf.answers.problem.text.trim()) missing.push('problema de negocio');
        if (!cf.answers.scope.in.trim()) missing.push('alcance inicial');
        if (missing.length) { toast(`Falta completar: ${missing.join(' y ')}.`, 'error'); return; }
        const role = ROLES[state.role].name;
        const author = role;
        const version = (cf.version || 0) + 1;
        cf.version = version;
        cf.status = 'confirmed';
        // Snapshot inmutable: mismo esquema que plan (version, at, by, role, fields).
        cf.confirmedSnapshot = { reviewId: `REV-${version}`, version, at: nowIso(), role, fields: JSON.parse(JSON.stringify(cf.answers)), openItems: JSON.parse(JSON.stringify(cf.openItems)) };
        // Cada confirmación abre una revisión nueva: la aprobación anterior deja de valer.
        cf.approvedReview = null;
        cf.workRevision = (cf.workRevision || 1) + 1;
        // Una sola fuente para el gate: la ficha confirmada completa los campos de Discovery vacíos o sin confirmar.
        const synced = syncCallToDiscovery(i);
        i.history.unshift({ date: nowIso(), actor: author, action: `Contexto inicial confirmado · versión ${version}` });
        if (synced.skipped.length) i.history.unshift({ date: nowIso(), actor: 'Sistema', action: `Discovery: no se sobrescribió ${synced.skipped.join(', ')} (ya tenía valor confirmado)` });

        // Sincronizar pendientes bloqueantes como decisiones en el backend.
        if (API.isLoggedIn()) {
          try {
            const blocking = (cf.openItems || []).filter(x => x.blocking && x.status !== 'closed');
            for (const item of blocking) {
              await API.saveDecision({
                decisionCode: item.id.startsWith('p') ? `DEC-${item.id}` : item.id,
                title: item.question || 'Pendiente sin título',
                detail: `Pendiente del Discovery · responsable: ${item.owner || 'Sin asignar'} · área: ${item.area || 'General'}`,
                status: 'DRAFT',
                blocking: true,
                source: 'DISCOVERY',
                sourceId: item.id,
                owner: item.owner
              });
            }
            // Trazabilidad inicial: snapshot -> campos confirmados de Discovery.
            const snapshotId = `REV-${version}`;
            for (const field of synced.updated) {
              const fieldKey = { 'Problema': 'problem', 'Alcance': 'scope', 'Fuera de alcance': 'outOfScope' }[field];
              if (!fieldKey) continue;
              await API.saveTraceLink({
                sourceType: 'DISCOVERY_SNAPSHOT',
                sourceId: snapshotId,
                targetType: 'DISCOVERY_FIELD',
                targetId: fieldKey,
                linkType: 'DERIVES',
                justification: `Campo confirmado desde la ficha de Discovery ${snapshotId}`
              });
            }
          } catch (err) {
            console.warn('No se pudieron sincronizar decisiones o trazabilidad:', err.message);
          }
        }

        save(); render();
        toast(`Contexto confirmado · versión ${version}. Ya podés proponer épicas e historias en Requirements.`, 'success');
      },
      'add-call-pending': () => {
        if (!canEdit('discoveryCall')) return;
        i.callFicha.openItems.push({ id: 'p' + Date.now(), question: '', owner: '', area: 'General', blocking: false, status: 'open' });
        save(); render();
      },
      'load-sample-transcript': () => { if(!canEdit('discovery')) return; i.transcript=demoInitiative().transcript; save(); state.captureMode='transcript'; render(); toast('Transcripción de ejemplo cargada.'); },
      'clear-transcript': () => { if(!canEdit('discovery')) return; i.transcript=''; save(); render(); },
      'accept-field': () => { const k = button.dataset.key; i.discovery.statuses[k] = 'confirmed'; i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `Campo confirmado: ${k}` }); save(); render(); toast('Campo confirmado.', 'success'); },
      'edit-field': () => { state.captureMode = 'manual'; render(); document.querySelector(`[data-path="discovery.${button.dataset.key}"]`)?.focus(); },
      'analyze-transcript': () => analyzeTranscript(document.querySelector('[data-field="transcript"]')?.value || '', i),
      'file-transcript-selected': async () => {
        if(!canEdit('discovery')) return;
        const input = document.getElementById('transcript-file');
        const file = input?.files?.[0];
        if (!file) return;
        try {
          const text = await readUploadedTranscript(file);
          i.transcript = text;
          save();
          render();
          toast(`Archivo "${file.name}" cargado. Presioná Analizar y completar.`, 'success');
        } catch (err) {
          toast(err.message || 'No se pudo cargar el archivo.', 'error');
        }
      },
      'generate-solution': () => { generateSolution(i); save(); render(); toast('Propuesta generada desde el discovery.', 'success'); },
      'confirm-solution': () => { i.solution.status='confirmed'; i.approvals.architect=true; i.stage='specification'; i.history.unshift({date:nowIso(),actor:'Solution Architect',action:'Diseño de solución confirmado'}); save(); render(); toast('Solución guardada.', 'success'); },
      'generate-architecture': () => { generateArchitecture(i); save(); render(); toast('Arquitectura conceptual propuesta.', 'success'); },
      'save-architecture': () => { i.architecture.status='confirmed'; i.approvals.architect=true; save(); render(); toast('Arquitectura confirmada.', 'success'); },
      'arch-set-mode': () => { state.architectureMode = button.dataset.mode; state.archWizardStep = 0; state.archWizardRecommendation = null; render(); },
      'arch-wizard-select': () => {
        if (!canEdit('architecture') && !canEdit('genesis')) return;
        ArchitectureWizard.setAnswer(i, button.dataset.question, button.value);
        state.archWizardRecommendation = null;
        render();
      },
      'arch-wizard-next': () => {
        if (!canEdit('architecture') && !canEdit('genesis')) return;
        const questions = ArchitectureWizard.getVisibleQuestions(i);
        state.archWizardStep = Math.min(state.archWizardStep + 1, questions.length);
        state.archWizardRecommendation = null;
        render();
      },
      'arch-wizard-prev': () => {
        state.archWizardStep = Math.max(0, state.archWizardStep - 1);
        state.archWizardRecommendation = null;
        render();
      },
      'arch-wizard-recommend': async () => {
        if (!canEdit('architecture') && !canEdit('genesis')) return;
        const q = button.dataset.question;
        state._recommendQuestion = q;
        const current = ArchitectureWizard.getAnswer(i, q);
        state.aiLoading = true; state.archWizardRecommendation = null; render();
        try {
          const data = await API.recommendArchitectureOption(q, current?.value || 'unknown');
          state.archWizardRecommendation = data;
        } catch (err) {
          toast('Error obteniendo recomendación: ' + err.message, 'error');
        }
        state.aiLoading = false; render();
      },
      'arch-wizard-confirm': async () => {
        if (!canEdit('architecture') && !canEdit('genesis')) return;
        ArchitectureWizard.applyToArchitecture(i);
        if (state.page === 'genesis') {
          i.genesisDesign = buildGenesisDesignFromWizard(i);
          try {
            if (API.isLoggedIn()) await API.saveGenesisDesign(i.genesisDesign);
          } catch (err) {
            console.warn('No se pudo guardar GenesisDesign:', err.message);
          }
          i.history.unshift({ date: nowIso(), actor: 'Solution Architect', action: 'Diseño Genesis confirmado' });
          toast('Diseño Genesis confirmado.', 'success');
        } else {
          i.architecture.status = 'proposed';
          toast('Respuestas confirmadas y reflejadas en la definición técnica.', 'success');
        }
        save(); render();
      },
      'arch-wizard-free': () => { /* handled by input listener */ },
      'arch-wizard-accept': () => {
        if (!canEdit('architecture') && !canEdit('genesis')) return;
        const rec = state.archWizardRecommendation;
        if (!rec || !rec.recommendedOption) return;
        const q = state._recommendQuestion;
        if (q) ArchitectureWizard.setAnswer(i, q, rec.recommendedOption);
        state.archWizardRecommendation = null;
        state._recommendQuestion = null;
        render();
      },
      'arch-wizard-reject': () => {
        state.archWizardRecommendation = null;
        state._recommendQuestion = null;
        render();
      },
      'genesis-clear': () => {
        if (!canEdit('genesis')) return;
        i._guidedAnswers = {};
        state.archWizardStep = 0;
        state.archWizardRecommendation = null;
        i.genesisDesign = null;
        render();
      },
      'genesis-confirm': async () => {
        if (!canEdit('genesis')) return;
        ArchitectureWizard.applyToArchitecture(i);
        i.genesisDesign = buildGenesisDesignFromWizard(i);
        try {
          if (API.isLoggedIn()) await API.saveGenesisDesign(i.genesisDesign);
        } catch (err) {
          console.warn('No se pudo guardar GenesisDesign:', err.message);
        }
        i.history.unshift({ date: nowIso(), actor: 'Solution Architect', action: 'Diseño Genesis confirmado' });
        save(); render();
        toast('Diseño Genesis confirmado.', 'success');
      },
      'bmc-prefill': () => {
        if (!canEdit('businessModel')) return;
        const snap = i.callFicha?.confirmedSnapshot?.fields;
        if (!snap) { toast('Primero confirmá el contexto en Discovery.', 'error'); return; }
        i.businessModelCanvas = i.businessModelCanvas || {};
        i.businessModelCanvas.customerSegments = snap.problem?.users || '';
        i.businessModelCanvas.valuePropositions = snap.problem?.text || '';
        i.businessModelCanvas.channels = snap.case?.tools || '';
        i.businessModelCanvas.customerRelationships = 'Interacción guiada por la solución; control humano en decisiones sensibles.';
        i.businessModelCanvas.revenueStreams = snap.success?.expected || '';
        i.businessModelCanvas.keyResources = snap.case?.data || '';
        i.businessModelCanvas.keyActivities = snap.scope?.in || '';
        i.businessModelCanvas.keyPartnerships = 'Sistemas de origen: ' + (snap.case?.tools || '');
        i.businessModelCanvas.costStructure = 'Riesgos y restricciones: ' + (snap.exceptions?.constraints || '');
        render();
        toast('Canvas pre-llenado desde Discovery. Revisá y ajustá.', 'success');
      },
      'bmc-save': async () => {
        if (!canEdit('businessModel')) return;
        const canvas = i.businessModelCanvas || {};
        const fields = {};
        document.querySelectorAll('[data-bmc]').forEach(el => { fields[el.dataset.bmc] = el.value; });
        i.businessModelCanvas = { ...canvas, ...fields, status: 'CONFIRMED' };
        try {
          if (API.isLoggedIn()) await API.saveBusinessModelCanvas(i.businessModelCanvas);
        } catch (err) {
          console.warn('No se pudo guardar BusinessModelCanvas:', err.message);
        }
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: 'Business Model Canvas guardado' });
        save(); render();
        toast('Business Model Canvas guardado.', 'success');
      },
      'generate-requirements': async () => {
        await generateRequirements(i);
        i.approvals.reviewer = false;
        i.approvals.technical = false;
        i.history.unshift({ date: nowIso(), actor: 'Motor de reglas', action: 'Requisitos regenerados: aprobación de revisor invalidada' });
        save(); render();
        toast('Historias y criterios generados.', 'success');
      },
      'approve-specification': () => {
        if (state.role !== 'business' && state.role !== 'reviewer') return;
        const cf = i.callFicha;
        const snap = cf.confirmedSnapshot;
        if (!snap) { toast('Primero confirmá el contexto inicial.', 'error'); return; }
        const blocking = (cf.openItems || []).filter(x => x.blocking && x.status !== 'closed');
        if (blocking.length) { toast(`No se puede aprobar: quedan ${blocking.length} pendiente(s) bloqueante(s) en ${snap.reviewId}.`, 'error'); return; }
        cf.approvedReview = { reviewId: snap.reviewId, by: ROLES[state.role].name, at: nowIso() };
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `Especificación aprobada · ${snap.reviewId}` });
        save(); render(); toast(`Aprobada ${snap.reviewId}. Solo esta revisión se puede exportar.`, 'success');
      },
      'propose-stories': async () => {
        if (!['business', 'technical'].includes(state.role)) return;
        if (!i.callFicha?.confirmedSnapshot) {
          toast('Primero confirmá el contexto inicial en la ficha de Discovery.', 'error');
          return;
        }
        await generateRequirements(i);
        i.stage = 'specification';
        save(); render(); window.scrollTo(0, 0);
        toast(`Se propusieron ${i.epics.length} épica(s) desde la ficha confirmada. Revisalas y confirmá la revisión técnica.`, 'success');
      },
      'generate-backlog': async () => {
        if (state.aiLoading) return;
        state.aiLoading = true; render();
        try {
          const data = await API.generateBacklog();
          i.epics = (data.epics || []).map((e, ei) => ({
            id: e.id || `EP-${ei + 1}`,
            title: e.title,
            description: e.description || '',
            status: 'proposed',
            source: 'IA',
            stories: (e.stories || []).map((s, si) => ({
              id: s.id || `US-${ei + 1}-${si + 1}`,
              title: s.title,
              statement: s.title,
              description: s.description || '',
              criteria: (s.acceptanceCriteria || []).map((c, ci) => ({ id: `AC-${ei + 1}-${si + 1}-${ci + 1}`, text: c })),
              priority: s.priority || 'Should',
              estimate: s.estimatedEffort || 'TBD',
              status: 'proposed',
              revision: 1
            }))
          }));
          i.backlog = i.epics.flatMap((e, ei) => e.stories.map((s, si) => ({
            id: s.id,
            title: s.title,
            type: 'Feature',
            priority: s.priority,
            estimate: s.estimate,
            status: 'proposed'
          })));
          i.testing.strategy = data.summary || 'Backlog generado por IA.';
          i.history.unshift({ date: nowIso(), actor: 'IA', action: 'Backlog generado desde la ficha' });
          save(); render(); toast('Backlog generado por IA.', 'success');
        } catch (err) {
          toast('Error generando backlog: ' + err.message, 'error'); render();
        }
        state.aiLoading = false;
      },
      'validate-quality': async () => {
        if (state.aiLoading) return;
        state.aiLoading = true; render();
        try {
          const data = await API.validateQuality();
          const issues = (data.issues || []).map(x => `${x.severity} [${x.field}]: ${x.message}`).join('\n');
          alert(`Validación de calidad\n\n${data.summary}\n\n${issues || 'Sin issues críticos'}`);
          i.history.unshift({ date: nowIso(), actor: 'IA', action: 'Validación de calidad ejecutada' });
        } catch (err) {
          toast('Error validando calidad: ' + err.message, 'error');
        }
        state.aiLoading = false; render();
      },
      'executive-summary': async () => {
        if (state.aiLoading) return;
        state.aiLoading = true; render();
        try {
          const data = await API.generateExecutiveSummary();
          alert(`Resumen ejecutivo\n\n${data.summary}\n\nProblema: ${data.problem}\nAlcance: ${data.scope}\nSupuestos: ${data.keyAssumptions}\nRiesgos: ${data.risks}\nPróximos pasos: ${data.nextSteps}`);
          i.history.unshift({ date: nowIso(), actor: 'IA', action: 'Resumen ejecutivo generado' });
        } catch (err) {
          toast('Error generando resumen: ' + err.message, 'error');
        }
        state.aiLoading = false; render();
      },
      'publish-revision': async () => {
        try {
          await API.publishRevision();
          i.callFicha.status = 'confirmed';
          i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: 'Revisión publicada' });
          save(); render();
          toast('Revisión publicada.', 'success');
        } catch (err) {
          toast('Error publicando revisión: ' + err.message, 'error');
        }
      },
      'confirm-technical': () => { i.approvals.technical=true; i.history.unshift({date:nowIso(),actor:'Developer / Technical',action:'Implementabilidad técnica revisada'}); save(); render(); toast('Revisión técnica registrada.', 'success'); },
      'resolve-decision': async () => {
        const d = i.decisions.find(x => x.id === button.dataset.id);
        if (!d) return;
        d.status = 'confirmed';
        i.history.unshift({ date: nowIso(), actor: 'Reviewer / Approver', action: `Decisión confirmada: ${d.id}` });
        try {
          if (API.isLoggedIn()) {
            await API.saveDecision({
              decisionCode: d.id,
              title: d.title,
              detail: d.detail,
              status: 'CONFIRMED',
              blocking: d.blocking,
              source: 'VALIDATION',
              sourceId: d.id
            });
          }
        } catch (err) {
          console.warn('No se pudo sincronizar decisión:', err.message);
        }
        save(); render();
        toast('Decisión confirmada con evidencia.', 'success');
      },
      'add-decision': async () => {
        const title = prompt('¿Qué decisión falta confirmar?');
        if (!title) return;
        const decisionCode = `DEC-${String(i.decisions.length + 1).padStart(3, '0')}`;
        const d = { id: decisionCode, title, detail: 'Pendiente de documentar evidencia.', status: 'missing', blocking: true };
        i.decisions.push(d);
        try {
          if (API.isLoggedIn()) {
            await API.saveDecision({
              decisionCode: d.id,
              title: d.title,
              detail: d.detail,
              status: 'DRAFT',
              blocking: true,
              source: 'VALIDATION',
              sourceId: d.id
            });
          }
        } catch (err) {
          console.warn('No se pudo sincronizar decisión:', err.message);
        }
        save(); render();
      },
      'review-all': () => { const r=readiness(i); toast(r.ready?'Todos los controles están completos.':'El control final encontró elementos pendientes.',r.ready?'success':'error'); },
      'edit-story': () => {
        if (!canEdit('requirements')) return;
        const story = i.epics.flatMap(e => e.stories).find(s => s.id === button.dataset.id);
        if (!story) return;
        const statement = prompt('Enunciado de la historia (como... quiero... para...):', story.statement);
        if (statement === null) return;
        const criteriaText = prompt('Criterios de aceptación (uno por línea):', story.criteria.map(c => c.text).join('\n'));
        if (criteriaText === null) return;
        const criteria = criteriaText.split('\n').map(s => s.trim()).filter(Boolean);
        if (!criteria.length) { toast('Una historia necesita al menos un criterio.', 'error'); return; }
        const changed = statement.trim() !== story.statement || criteria.join('\n') !== story.criteria.map(c => c.text).join('\n');
        if (!changed) return;
        story.statement = statement.trim();
        story.criteria = criteria.map((text, k) => ({ id: story.criteria[k]?.id || `AC-${story.id}-${k + 1}`, text }));
        story.revision = (story.revision ?? 1) + 1;
        story.evidence = { ...(story.evidence || {}), editedBy: ROLES[state.role].name, editedAt: nowIso() };
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `${story.id} editada: revisión ${story.revision} (aprobación invalidada)` });
        save(); render(); toast(`${story.id} editada. Requiere nueva aprobación.`, 'success');
      },
      'approve-story': () => {
        if (!canEdit('requirements')) return;
        const story = i.epics.flatMap(e => e.stories).find(s => s.id === button.dataset.id);
        if (!story) return;
        story.approvedRevision = story.revision ?? 1;
        story.status = 'confirmed';
        i.history.unshift({ date: nowIso(), actor: ROLES[state.role].name, action: `${story.id} aprobada en revisión ${story.approvedRevision}` });
        save(); render(); toast(`${story.id} aprobada en su revisión actual.`, 'success');
      },
      'approve-role': async () => {
        const role=button.dataset.role;
        try {
          await API.submitApproval(role, true, `Aprobado por ${ROLES[state.role].name}`);
          i.approvals[role]=true;
          if(role==='reviewer') i.stage='ready';
          i.history.unshift({date:nowIso(),actor:ROLES[role].name,action:'Revisión del rol aprobada'});
          save(); render();
          toast('Aprobación registrada.', 'success');
        } catch (err) {
          toast('No se pudo registrar aprobación: ' + err.message, 'error');
        }
      },
      'download-json': () => { downloadBlob(`${i.id}-canonical-spec.json`, new Blob([JSON.stringify(i,null,2)],{type:'application/json'})); toast('Especificación JSON descargada.', 'success'); },
      'export-package': () => exportPackage(i),
      'download-spec': () => downloadSpec(i),
      'arch-import-discard': () => { state.archImportResult = null; render(); },
      'arch-import-confirm': async () => {
        if (!state.archImportResult) return;
        const result = state.archImportResult;
        const diagram = ArchitectureDiagramEditor.getCurrentDiagram ? ArchitectureDiagramEditor.getCurrentDiagram() : null;
        if (!diagram) {
          toast('Abrí primero el Diagrama interactivo para incorporar los elementos.', 'error');
          return;
        }
        const nameMap = {};
        (result.nodes || []).forEach(n => {
          const node = ArchitectureDiagramEditor.addNode({
            name: n.name,
            type: n.type || 'SERVICE',
            description: n.description || '',
            status: n.confidence === 'CLARO' ? 'CONFIRMED' : 'PROPOSED',
            justification: n.justification || 'Importado desde imagen',
            sourceField: 'architecture.importedImage'
          });
          nameMap[n.name] = node.nodeId;
        });
        (result.edges || []).forEach(e => {
          if (nameMap[e.sourceName] && nameMap[e.targetName]) {
            ArchitectureDiagramEditor.addEdge({
              sourceNodeId: nameMap[e.sourceName],
              targetNodeId: nameMap[e.targetName],
              type: e.type || 'SYNC',
              label: e.label || '',
              status: e.confidence === 'CLARO' ? 'CONFIRMED' : 'PROPOSED'
            });
          }
        });
        // Trazabilidad: cada nodo importado se vincula al origen de la imagen.
        if (API.isLoggedIn()) {
          try {
            const sourceId = i.callFicha?.confirmedSnapshot?.reviewId || 'discovery-unknown';
            for (const [name, nodeId] of Object.entries(nameMap)) {
              await API.saveTraceLink({
                sourceType: 'ARCHITECTURE_IMAGE',
                sourceId,
                targetType: 'ARCHITECTURE_NODE',
                targetId: nodeId,
                linkType: 'DERIVES',
                justification: `Componente "${name}" detectado en imagen de arquitectura e incorporado tras revisión humana.`
              });
            }
          } catch (err) {
            console.warn('No se pudieron guardar trace links de importación:', err.message);
          }
        }
        state.archImportResult = null;
        state.architectureMode = 'diagram';
        toast('Elementos incorporados al diagrama. Guardá para persistir.', 'success');
        render();
      }
    };
    if (actions[action]) actions[action](button);
  }

  function handleInput(event) {
    if (state.screen === 'app' && event.target.matches && event.target.matches('[data-field-pending]') && canEdit('discoveryCall')) {
      const item = current().callFicha.openItems.find(x => x.id === event.target.dataset.fieldPending);
      if (item) { item.question = event.target.value; save(); }
      return;
    }
    if (state.screen === 'app' && event.target.matches && event.target.matches('[data-action="arch-wizard-free"]') && canEdit('architecture')) {
      const q = event.target.dataset.question;
      const initiative = current();
      const current = ArchitectureWizard.getAnswer(initiative, q) || {};
      ArchitectureWizard.setAnswer(initiative, q, current.value, { freeText: event.target.value });
      return;
    }
    const el = event.target.closest('[data-field]');
    if (!el || state.screen !== 'app') return;
    const i = current();
    const path = el.dataset.field;
    let value = el.value;
    if (['architecture.capabilities','architecture.tools'].includes(path)) value = lines(value);
    setPath(i, path, value);
    if (path.startsWith('discovery.')) {
      const key = path.split('.')[1];
      if (i.discovery.statuses[key]) i.discovery.statuses[key] = value && String(value).trim() ? 'confirmed' : 'missing';
    }
    if (path === 'transcript') i.transcript = value;
    if (path.startsWith('callFicha.answers.')) {
      const key = path.replace('callFicha.answers.', '');
      // Editar tras confirmar no toca confirmedSnapshot: la versión confirmada queda intacta.
      if (i.callFicha.status === 'confirmed') i.callFicha.status = 'draft';
      i.callFicha.workRevision = (i.callFicha.workRevision || 1) + 1;
      if (!String(value).trim()) delete i.callFicha.answerStates[key];
      else if (i.callFicha.answerStates[key] === 'to-confirm') delete i.callFicha.answerStates[key];
    }
    save();
  }

  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', async e => {
    if (e.target.matches && e.target.matches('#arch-import-file')) {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!canEdit('architecture')) return;
      if (state.aiLoading) return;
      state.aiLoading = true; render();
      try {
        const data = await API.analyzeArchitectureImage(file);
        state.archImportResult = data;
        toast('Imagen analizada. Revisá los elementos antes de incorporarlos.', 'success');
      } catch (err) {
        toast('Error analizando imagen: ' + err.message, 'error');
      }
      state.aiLoading = false; render();
      return;
    }
    if (e.target.matches && e.target.matches('[data-manual-epic]')) {
      // Épica existente: su título queda cargado y editable; "Nueva épica" vacía el campo.
      const epic = current().epics.find(x => x.id === e.target.value);
      const titleEl = document.getElementById('manual-epic-title');
      if (titleEl) titleEl.value = epic ? epic.title : '';
      return;
    }
    if (e.target.matches && e.target.matches('[data-field-blocking]')) {
      if (!canEdit('discoveryCall')) return;
      const item = current().callFicha.openItems.find(x => x.id === e.target.dataset.fieldBlocking);
      if (item) { item.blocking = e.target.checked; save(); render(); }
      return;
    }
    if (e.target.matches && e.target.matches('[data-field-auth]')) {
      if (!canEdit('discoveryCall')) return;
      current().callFicha.transcript.authorized = e.target.checked;
      save(); return;
    }
    const sel = e.target.closest && e.target.closest('[data-field-owner]');
    if (!sel || !canEdit('discoveryCall')) return;
    const item = current().callFicha.openItems.find(x => x.id === sel.dataset.fieldOwner);
    if (!item) return;
    item.owner = sel.value;
    save(); render();
  });
  document.addEventListener('change', async e => {
    if (!e.target.matches || !e.target.matches('#transcript-file')) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!canEdit('discoveryCall')) return;
    try {
      const text = await readUploadedTranscript(file);
      const cf = current().callFicha;
      cf.transcript.text = text;
      cf.transcript.mode = 'pasted';
      cf.transcript.fileName = file.name;
      save();
      render();
      toast(`Archivo "${file.name}" cargado y limpiado. Revisá el texto y guardá la fuente.`, 'success');
    } catch (err) {
      toast(err.message || 'No se pudo cargar el archivo.', 'error');
    } finally {
      e.target.value = '';
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.modal) { state.modal=null; render(); } });

  ['dragenter','dragover','dragleave','drop'].forEach(evt => document.body.addEventListener(evt, e => {
    const dz = e.target.closest && e.target.closest('#transcript-dropzone');
    if (!dz) return;
    e.preventDefault();
    if (evt === 'dragenter' || evt === 'dragover') dz.classList.add('drag-over');
    else dz.classList.remove('drag-over');
    if (evt === 'drop' && e.dataTransfer?.files?.[0]) {
      const file = e.dataTransfer.files[0];
      if (!canEdit('discoveryCall')) return;
      readUploadedTranscript(file).then(text => {
        const cf = current().callFicha;
        cf.transcript.text = text;
        cf.transcript.mode = 'pasted';
        cf.transcript.fileName = file.name;
        save();
        render();
        toast(`Archivo "${file.name}" cargado y limpiado. Revisá el texto y guardá la fuente.`, 'success');
      }).catch(err => toast(err.message || 'No se pudo cargar el archivo.', 'error'));
    }
  }));

  (async function init() {
    const params = new URLSearchParams(location.search);
    const themeParam = params.get('theme');
    applyTheme(themeParam === 'dark' || themeParam === 'light' ? themeParam : getSavedTheme());
    if (API.isLoggedIn()) {
      try {
        state.currentUser = await API.getCurrentUser();
        await loadDashboard();
      } catch (e) {
        console.error('Error cargando sesion:', e);
        API.logout && API.logout();
      }
    }
    if (!API.isLoggedIn()) {
      state.screen = 'login';
    }
    restoreUi();
    if (state.screen === 'app' && !state.initiatives.length) {
      state.screen = 'dashboard';
    }
    if (params.has('autostart') && ROLES[params.get('autostart')]) {
      state.role = params.get('autostart');
      state.page = params.get('page') || 'overview';
      if (state.initiatives.length) {
        state.screen = 'app';
      } else {
        try {
          await load();
          state.screen = state.initiatives.length ? 'app' : 'dashboard';
        } catch (e) {
          state.screen = 'dashboard';
        }
      }
    }
    render();
  })();

  async function loadDashboard() {
    try {
      state.projects = await API.getProjects();
      state.selectedProjectId = state.selectedProjectId || state.projects[0]?.id || null;
      if (state.selectedProjectId) {
        state.initiativesList = await API.getInitiatives(state.selectedProjectId);
      }
      state.screen = 'dashboard';
    } catch (e) {
      console.error('Error cargando dashboard:', e);
      state.screen = 'login';
    }
  }

  async function loadDashboardProject() {
    if (!state.selectedProjectId) return;
    try {
      state.initiativesList = await API.getInitiatives(state.selectedProjectId);
      render();
    } catch (e) {
      console.error('Error cargando iniciativas:', e);
    }
  }
})();
