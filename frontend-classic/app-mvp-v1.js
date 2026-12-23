(() => {
  'use strict';

  // Estado global
  const STORAGE_KEY = 'agentic-fabric-mvp-v1';
  const THEME_KEY = 'agentic-fabric-theme-v1';

  const state = {
    screen: 'login',
    role: null,
    page: 'dashboard',
    stage: 'discovery',
    projectId: null,
    projects: [],
    modal: null,
    mobileMenu: false,
    prototypeScreen: 'list',
    toastQueue: []
  };

  // Utilidades
  const uid = (prefix = 'ID') => `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const nowIso = () => new Date().toISOString();
  const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
  const formatDate = iso => iso ? new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '-';

  function getSavedTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || getSavedTheme();
    applyTheme(current === 'dark' ? 'light' : 'dark');
    render();
  }

  // Datos demo
  const DEMO_PROJECT = createDemoProject();

  function createDemoProject() {
    const req1 = { id: 'AF-REQ-001', title: 'Capturar solicitud interna con origen, tipo y prioridad', status: 'confirmed', source: 'Intake' };
    const req2 = { id: 'AF-REQ-002', title: 'Validar que el solicitante pertenezca a una unidad habilitada', status: 'confirmed', source: 'Intake' };
    const req3 = { id: 'AF-REQ-003', title: 'Enrutar automáticamente según monto y tipo de gasto', status: 'confirmed', source: 'Analysis' };
    const req4 = { id: 'AF-REQ-004', title: 'Notificar al aprobador y registrar timestamp de decisión', status: 'confirmed', source: 'Genesis' };

    const task1 = {
      id: 'AF-TASK-001', type: 'LEGACY_DISCOVERY', objective: 'Reconstruir el flujo de creación de solicitudes internas',
      businessContext: 'El usuario necesita comprender el proceso actual antes de modernizarlo.',
      repository: 'demo://solicitudes-internas-legacy', version: '2.4.1',
      scope: 'Controller, service, repository e integración de notificaciones.',
      questions: ['¿Cuál es el punto de entrada?', '¿Qué validaciones existen?', '¿Cómo se enruta la solicitud?', '¿Qué ocurre ante un error de persistencia?'],
      restrictions: ['No modificar código.', 'No ejecutar operaciones destructivas.', 'No asumir reglas sin evidencia.'],
      expectedEvidence: ['Archivo y método del controlador', 'Llamadas al servicio de validación', 'Consultas de reglas de enrutamiento'],
      deliverables: ['03_Technical_Architecture.md', '04_Execution_Flow.md', '05_Dependencies.md'],
      acceptanceCriteria: ['Punto de entrada identificado', 'Flujo documentado', 'Dependencias críticas registradas'],
      status: 'COMPLETED', assignedAgent: 'Devin', createdAt: '2026-12-10T10:00:00Z'
    };
    const task2 = {
      id: 'AF-TASK-002', type: 'FOCUSED_INVESTIGATION', objective: 'Profundizar en el comportamiento ante fallo del servicio de notificaciones',
      businessContext: 'Copilot detectó que no se conocía el comportamiento ante error del notificador.',
      repository: 'demo://solicitudes-internas-legacy', version: '2.4.1',
      scope: 'Método de notificación, reintentos y respuesta al usuario.',
      questions: ['¿Se reintenta?', '¿Hay rollback?', '¿Se guarda estado de fallo?'],
      restrictions: ['No modificar código.', 'No ejecutar operaciones destructivas.'],
      expectedEvidence: ['Bloque try/catch del notificador', 'Lógica de reintentos', 'Registro de eventos'],
      deliverables: ['Ampliación de 04_Execution_Flow.md'],
      acceptanceCriteria: ['Escenarios de error documentados'],
      status: 'COMPLETED', assignedAgent: 'Devin', createdAt: '2026-12-11T09:15:00Z'
    };

    const findings = [
      { id: 'AF-FIND-001', taskId: 'AF-TASK-001', file: 'SolicitudController.java', method: 'crearSolicitud', lines: '42-78', evidence: 'El controlador recibe DTO SolicitudRequest, valida campos obligatorios y delega a SolicitudService.', status: 'confirmed' },
      { id: 'AF-FIND-002', taskId: 'AF-TASK-001', file: 'SolicitudService.java', method: 'procesarNuevaSolicitud', lines: '88-134', evidence: 'El servicio invoca UnidadValidationService.validarUnidadHabilitada antes de enrutar.', status: 'confirmed' },
      { id: 'AF-FIND-003', taskId: 'AF-TASK-001', file: 'ReglaEnrutamientoRepository.java', method: 'buscarPorMontoYTipo', lines: '22-31', evidence: 'La regla de enrutamiento selecciona aprobador según monto y tipo de gasto.', status: 'confirmed' },
      { id: 'AF-FIND-004', taskId: 'AF-TASK-002', file: 'NotificacionService.java', method: 'notificarAprobador', lines: '55-72', evidence: 'Ante fallo se registra estado PENDING_NOTIFICATION y no se hace rollback de la solicitud.', status: 'confirmed' }
    ];

    const rules = [
      { id: 'AF-RULE-001', reqId: 'AF-REQ-002', findingId: 'AF-FIND-002', text: 'No se permite crear una solicitud para una unidad no habilitada.', status: 'confirmed' },
      { id: 'AF-RULE-002', reqId: 'AF-REQ-003', findingId: 'AF-FIND-003', text: 'Una solicitud con monto mayor a $10.000 requiere aprobación de director.', status: 'confirmed' },
      { id: 'AF-RULE-003', reqId: 'AF-REQ-003', findingId: 'AF-FIND-003', text: 'Las solicitudes de tipo "Capacitación" siempre se enrutan al área de RRHH.', status: 'confirmed' },
      { id: 'AF-RULE-004', reqId: 'AF-REQ-004', findingId: 'AF-FIND-004', text: 'Si falla la notificación, la solicitud queda registrada y se reintenta en batch.', status: 'confirmed' }
    ];

    const decisions = [
      { id: 'AF-DEC-001', title: 'Conservar motor de reglas de enrutamiento existente', rationale: 'Las reglas son estables y están externalizadas en tabla de base de datos.', approvedBy: 'Carlos Arquitecto', approvedAt: '2026-12-14T10:00:00Z' },
      { id: 'AF-DEC-002', title: 'Reemplazar NotificacionService por adaptador a cola de mensajes', rationale: 'Permite reintentos asíncronos y desacopla el aprobador.', approvedBy: 'Carlos Arquitecto', approvedAt: '2026-12-14T10:30:00Z' }
    ];

    const implementations = [
      { id: 'AF-IMP-001', title: 'Nuevo SolicitudController REST con validación de entrada', agent: 'Devin', status: 'completed', files: ['SolicitudController.java', 'SolicitudRequestDto.java'], evidence: 'Pruebas unitarias AF-TEST-001 y AF-TEST-002.' },
      { id: 'AF-IMP-002', title: 'Adaptador de notificación a cola de mensajes', agent: 'Devin', status: 'completed', files: ['NotificationQueueAdapter.java', 'NotificationRetryJob.java'], evidence: 'Pruebas de integración AF-TEST-005.' },
      { id: 'AF-IMP-003', title: 'Pantallas de prototipo navegable (demo)', agent: 'Devin', status: 'completed', files: ['prototype/'], evidence: 'Observaciones registradas en prototipo.' }
    ];

    const tests = [
      { id: 'AF-TEST-001', reqId: 'AF-REQ-002', type: 'Unitaria', title: 'Solicitud rechazada para unidad inactiva', status: 'PASSED', evidence: 'Demo' },
      { id: 'AF-TEST-002', reqId: 'AF-REQ-002', type: 'Unitaria', title: 'Solicitud aceptada para unidad activa', status: 'PASSED', evidence: 'Demo' },
      { id: 'AF-TEST-003', reqId: 'AF-REQ-003', type: 'Funcional', title: 'Enrutamiento a director por monto mayor a $10.000', status: 'PASSED', evidence: 'Demo' },
      { id: 'AF-TEST-004', reqId: 'AF-REQ-003', type: 'Funcional', title: 'Enrutamiento a RRHH para capacitación', status: 'PASSED', evidence: 'Demo' },
      { id: 'AF-TEST-005', reqId: 'AF-REQ-004', type: 'Integración', title: 'Reintento de notificación ante fallo de cola', status: 'PASSED', evidence: 'Demo' },
      { id: 'AF-TEST-006', reqId: 'AF-REQ-001', type: 'Seguridad', title: 'Validación de roles en endpoint de aprobación', status: 'NOT_EXECUTED', evidence: 'Pendiente' }
    ];

    const traceLinks = [
      { from: 'AF-REQ-002', to: 'AF-TASK-001' },
      { from: 'AF-TASK-001', to: 'AF-FIND-002' },
      { from: 'AF-FIND-002', to: 'AF-RULE-001' },
      { from: 'AF-RULE-001', to: 'AF-DEC-001' },
      { from: 'AF-DEC-001', to: 'AF-IMP-001' },
      { from: 'AF-IMP-001', to: 'AF-TEST-001' },
      { from: 'AF-REQ-003', to: 'AF-TASK-001' },
      { from: 'AF-TASK-001', to: 'AF-FIND-003' },
      { from: 'AF-FIND-003', to: 'AF-RULE-002' },
      { from: 'AF-RULE-002', to: 'AF-DEC-002' },
      { from: 'AF-DEC-002', to: 'AF-IMP-002' },
      { from: 'AF-IMP-002', to: 'AF-TEST-005' }
    ];

    const history = [
      { date: '2026-12-10T09:30:00Z', actor: 'Ana Orquestadora', action: 'Aprobó plan de investigación en Discovery' },
      { date: '2026-12-11T09:15:00Z', actor: 'Devin', action: 'Completó AF-TASK-001' },
      { date: '2026-12-11T14:00:00Z', actor: 'Copilot', action: 'Solicitó investigación focalizada de notificaciones (AF-TASK-002)' },
      { date: '2026-12-12T16:45:00Z', actor: 'Ana Orquestadora', action: 'Aprobó evidencias de Analysis' },
      { date: '2026-12-15T11:20:00Z', actor: 'Carlos Arquitecto', action: 'Aprobó diseño objetivo en Genesis' },
      { date: '2026-12-18T14:10:00Z', actor: 'Ana Orquestadora', action: 'Aprobó ejecución en Implementation' },
      { date: '2026-12-20T10:00:00Z', actor: 'Devin', action: 'Completó pruebas de integración' }
    ];

    return {
      id: 'AF-DEMO-001',
      name: 'Gestión de solicitudes internas',
      description: 'Modernizar el proceso de captura, enrutamiento y aprobación de solicitudes internas sin perder las reglas de negocio del sistema legacy.',
      status: 'in_progress',
      currentStage: 'validation',
      demo: true,
      mode: 'SIMULADO',
      repository: 'demo://solicitudes-internas-legacy',
      version: '2.4.1',
      stages: {
        discovery: { status: 'completed', approved: true, approvedBy: 'Ana Orquestadora', approvedAt: '2026-12-10T09:30:00Z', question: '¿Qué necesitamos comprender o resolver?' },
        analysis: { status: 'completed', approved: true, approvedBy: 'Ana Orquestadora', approvedAt: '2026-12-12T16:45:00Z', question: '¿Cómo funciona realmente el sistema y qué reglas contiene?' },
        genesis: { status: 'completed', approved: true, approvedBy: 'Carlos Arquitecto', approvedAt: '2026-12-15T11:20:00Z', question: '¿Cómo debe ser la solución objetivo?' },
        implementation: { status: 'completed', approved: true, approvedBy: 'Ana Orquestadora', approvedAt: '2026-12-18T14:10:00Z', question: '¿Cómo ejecutamos lo aprobado?' },
        validation: { status: 'review_required', approved: false, question: '¿Cómo demostramos que funciona?' },
        closure: { status: 'pending', approved: false, question: '¿Se cumplió el objetivo y qué conocimiento queda?' }
      },
      requirements: [req1, req2, req3, req4],
      tasks: [task1, task2],
      findings,
      rules,
      decisions,
      implementations,
      tests,
      traceLinks,
      history,
      prototypeComments: [],
      knowledge: {
        reusable: [
          { id: 'AF-KNOW-001', title: 'Contrato de validación de unidad habilitada', linkedTo: 'AF-RULE-001', commit: 'demo-commit-abc123', environment: 'Demo' },
          { id: 'AF-KNOW-002', title: 'Estrategia de notificación asíncrona con reintentos', linkedTo: 'AF-RULE-004', commit: 'demo-commit-def456', environment: 'Demo' }
        ]
      }
    };
  }

  // Persistencia
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects: state.projects, projectId: state.projectId }));
    } catch (e) {
      console.error('Error guardando estado:', e);
    }
  }
  function load() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (stored) {
        state.projects = stored.projects || [];
        state.projectId = stored.projectId || null;
      }
    } catch (e) {
      console.error('Error cargando estado:', e);
    }
  }

  function currentProject() {
    return state.projects.find(p => p.id === state.projectId) || null;
  }

  function toast(message, type = 'info') {
    const id = uid('toast');
    state.toastQueue.push({ id, message, type });
    renderToasts();
    setTimeout(() => {
      state.toastQueue = state.toastQueue.filter(t => t.id !== id);
      renderToasts();
    }, 4000);
  }

  function renderToasts() {
    const region = document.getElementById('toast-region');
    if (!region) return;
    region.innerHTML = state.toastQueue.map(t => `<div class="toast ${t.type}" role="status">${escapeHtml(t.message)}</div>`).join('');
  }

  // Roles
  const ROLES = {
    business: { name: 'Solicitante de negocio', short: 'Negocio', description: 'Define la necesidad y aprueba el alcance.', icon: '◎' },
    analyst: { name: 'Analista / Orquestador', short: 'Analista', description: 'Planifica investigaciones y revisa evidencias como Copilot.', icon: '◉' },
    technical: { name: 'Investigador técnico', short: 'Técnico', description: 'Ejecuta tareas de análisis e implementación como Devin.', icon: '⌘' },
    architect: { name: 'Arquitecto', short: 'Arquitecto', description: 'Diseña la solución objetivo y aprueba Genesis.', icon: '◇' },
    approver: { name: 'Aprobador', short: 'Aprobador', description: 'Aprueba transiciones críticas y el cierre.', icon: '✓' }
  };

  const STAGES = [
    { key: 'discovery', label: 'Discovery', responsible: 'Copilot', role: 'analyst' },
    { key: 'analysis', label: 'Analysis', responsible: 'Devin', role: 'technical' },
    { key: 'genesis', label: 'Genesis', responsible: 'Copilot + Devin', role: 'architect' },
    { key: 'implementation', label: 'Implementation', responsible: 'Devin', role: 'technical' },
    { key: 'validation', label: 'Validation', responsible: 'Devin + Copilot', role: 'analyst' },
    { key: 'closure', label: 'Closure', responsible: 'Usuario + Copilot', role: 'approver' }
  ];

  const PAGES = [
    { key: 'dashboard', label: 'Dashboard', icon: '▦', group: 'General' },
    { key: 'project', label: 'Proyecto activo', icon: '◈', group: 'Proyecto' },
    { key: 'tasks', label: 'Tareas y agentes', icon: '⌘', group: 'Orquestación' },
    { key: 'traceability', label: 'Trazabilidad', icon: '↔', group: 'Control' },
    { key: 'evidence', label: 'Evidencias y conocimiento', icon: '≡', group: 'Control' },
    { key: 'prototype', label: 'Prototipo navegable', icon: '◐', group: 'Diseño' },
    { key: 'settings', label: 'Configuración', icon: '⚙', group: 'General' }
  ];

  // Navegación
  function setPage(page) {
    state.page = page;
    state.mobileMenu = false;
    saveUi();
    render();
  }
  function setStage(stage) {
    state.page = 'project';
    state.stage = stage;
    saveUi();
    render();
  }

  function saveUi() {
    try {
      localStorage.setItem('agentic-fabric-mvp-ui-v1', JSON.stringify({ screen: state.screen, role: state.role, page: state.page, stage: state.stage, projectId: state.projectId }));
    } catch (e) {}
  }
  function restoreUi() {
    try {
      const ui = JSON.parse(localStorage.getItem('agentic-fabric-mvp-ui-v1') || 'null');
      if (ui) {
        state.screen = ui.screen || 'login';
        state.role = ui.role || null;
        state.page = ui.page || 'dashboard';
        state.stage = ui.stage || 'discovery';
        state.projectId = ui.projectId || null;
      }
    } catch (e) {}
  }

  // Renderizado principal
  function render() {
    const app = document.getElementById('app');
    if (!app) return;
    if (state.screen === 'login') {
      app.innerHTML = renderLogin();
    } else {
      app.innerHTML = renderLayout();
    }
    if (state.modal) {
      const modalContainer = document.createElement('div');
      modalContainer.id = 'modal-container';
      modalContainer.innerHTML = renderModal();
      document.body.appendChild(modalContainer);
    } else {
      const existing = document.getElementById('modal-container');
      if (existing) existing.remove();
    }
  }

  function renderLogin() {
    return `
      <div class="login-screen">
        <div class="login-card">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <span style="font-size:1.6rem;color:var(--color-primary);font-weight:700;">Agentic Fabric</span>
            <span class="badge badge-simulated">MVP Demo</span>
          </div>
          <p>Transformá una necesidad de negocio en un proceso de ingeniería estructurado, verificable y trazable.</p>
          <div class="demo-banner" style="margin:16px 0;">
            <span>⚠</span>
            <span>Todo el contenido de esta demo es ficticio. No se ejecutan acciones reales contra sistemas externos.</span>
          </div>
          <h2 style="margin-top:20px;">Seleccioná tu perfil</h2>
          <div class="role-grid">
            ${Object.entries(ROLES).map(([key, role]) => `
              <button class="role-card" data-action="select-role" data-role="${key}">
                <div style="font-size:1.4rem;margin-bottom:6px;">${role.icon}</div>
                <h3>${role.name}</h3>
                <p>${role.description}</p>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderLayout() {
    const project = currentProject();
    return `
      <div class="layout">
        ${renderSidebar(project)}
        <div class="main">
          ${renderTopbar(project)}
          <main id="main" class="content">
            ${renderPage(project)}
          </main>
        </div>
        ${state.mobileMenu ? '<div class="overlay" data-action="close-menu"></div>' : ''}
      </div>
    `;
  }

  function renderSidebar(project) {
    const page = state.page;
    return `
      <aside class="sidebar ${state.mobileMenu ? 'open' : ''}" role="navigation" aria-label="Navegación principal">
        <div class="sidebar-header">
          <div class="logo">
            <span>Agentic Fabric</span>
            <span class="logo-badge">MVP</span>
          </div>
          <button class="menu-toggle" data-action="toggle-menu" aria-label="Cerrar menú">✕</button>
        </div>
        <div class="sidebar-nav">
          ${renderNavGroup('General', PAGES.filter(p => p.group === 'General'))}
          ${project ? renderNavGroup('Proyecto demo', PAGES.filter(p => p.group === 'Proyecto' || p.group === 'Orquestación' || p.group === 'Diseño')) : ''}
          ${project ? renderNavGroup('Control', PAGES.filter(p => p.group === 'Control')) : ''}
          ${project ? `
            <div class="nav-group-title">Etapas</div>
            <div class="nav-steps">
              ${STAGES.map(s => {
                const st = project.stages[s.key];
                const active = state.page === 'project' && state.stage === s.key;
                const completed = st.status === 'completed' || st.approved;
                const locked = !isStageAccessible(project, s.key);
                return `<button class="nav-step ${active ? 'active' : ''} ${completed ? 'completed' : ''} ${locked ? 'locked' : ''}" data-action="nav-stage" data-stage="${s.key}" ${locked ? 'disabled' : ''}>
                  <span class="dot"></span>
                  <span>${s.label}</span>
                </button>`;
              }).join('')}
            </div>
          ` : ''}
        </div>
        <div class="sidebar-footer">
          <div>Perfil: <strong>${state.role ? ROLES[state.role].name : '-'}</strong></div>
          <div style="margin-top:4px;">${project ? `Proyecto: ${project.name}` : 'Sin proyecto activo'}</div>
        </div>
      </aside>
    `;
  }

  function renderNavGroup(title, pages) {
    if (!pages.length) return '';
    return `
      <div class="nav-group-title">${title}</div>
      ${pages.map(p => `
        <button class="nav-link ${state.page === p.key ? 'active' : ''}" data-action="nav-page" data-page="${p.key}">
          <span>${p.icon}</span>
          <span>${p.label}</span>
        </button>
      `).join('')}
    `;
  }

  function renderTopbar(project) {
    return `
      <header class="topbar">
        <div class="topbar-left">
          <button class="menu-toggle" data-action="toggle-menu" aria-label="Abrir menú">☰</button>
          <div class="breadcrumb">
            ${project ? `<strong>${escapeHtml(project.name)}</strong> · ${PAGES.find(p => p.key === state.page)?.label || ''}` : 'Agentic Fabric MVP'}
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-sm btn-ghost" data-action="toggle-theme" title="Cambiar tema">◐</button>
          ${project ? `<span class="badge badge-${project.mode.toLowerCase()}">${project.mode}</span>` : ''}
          <button class="btn btn-sm" data-action="logout">Salir</button>
        </div>
      </header>
    `;
  }

  function renderPage(project) {
    if (!project) {
      if (state.page === 'dashboard') return renderDashboardNoProject();
      return renderEmptyState('No hay proyecto activo', 'Seleccioná o creá un proyecto desde el Dashboard para continuar.');
    }
    switch (state.page) {
      case 'dashboard': return renderDashboard(project);
      case 'project': return renderStage(project);
      case 'tasks': return renderTasks(project);
      case 'traceability': return renderTraceability(project);
      case 'evidence': return renderEvidence(project);
      case 'prototype': return renderPrototype(project);
      case 'settings': return renderSettings(project);
      default: return renderDashboard(project);
    }
  }

  function isStageAccessible(project, stageKey) {
    const idx = STAGES.findIndex(s => s.key === stageKey);
    if (idx === 0) return true;
    const prev = STAGES[idx - 1];
    return project.stages[prev.key].approved;
  }

  function renderEmptyState(title, text) {
    return `
      <div class="empty-state">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(text)}</p>
      </div>
    `;
  }

  // Dashboard
  function renderDashboardNoProject() {
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · Ninguna acción afecta sistemas reales.</span>
      </div>
      <h1>Bienvenido a Agentic Fabric</h1>
      <p>Plataforma de ingeniería asistida por agentes. Seleccioná un proyecto de ejemplo para recorrer el flujo Discovery → Analysis → Genesis → Implementation → Validation → Closure.</p>
      <div class="grid grid-3" style="margin-top:20px;">
        <div class="card">
          <div class="card-body">
            <div class="metric">
              <span class="metric-value">0</span>
              <span class="metric-label">Proyectos propios</span>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="metric">
              <span class="metric-value">1</span>
              <span class="metric-label">Demo disponible</span>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="metric">
              <span class="metric-value">6</span>
              <span class="metric-label">Etapas del flujo</span>
            </div>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Cargar demo de gestión de solicitudes internas</h2></div>
        <div class="card-body">
          <p>Un caso ficticio completo con contratos Copilot-Devin, hallazgos, reglas de negocio, diseño objetivo, implementación simulada, pruebas y prototipo navegable.</p>
          <button class="btn btn-primary" data-action="load-demo">Cargar proyecto demo</button>
        </div>
      </div>
    `;
  }

  function renderDashboard(project) {
    const pendingApprovals = STAGES.filter(s => project.stages[s.key].status === 'review_required').length;
    const completedStages = STAGES.filter(s => project.stages[s.key].status === 'completed').length;
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · ${project.mode}</span>
      </div>
      <div class="flex justify-between items-center" style="margin-bottom:16px;">
        <h1>Dashboard</h1>
        <span class="status-badge ${project.stages.validation.status}">${stageStatusLabel(project.stages.validation.status)}</span>
      </div>
      <div class="grid grid-4">
        <div class="card">
          <div class="card-body">
            <div class="metric"><span class="metric-value">${completedStages}/6</span><span class="metric-label">Etapas completadas</span></div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="metric"><span class="metric-value">${pendingApprovals}</span><span class="metric-label">Aprobaciones pendientes</span></div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="metric"><span class="metric-value">${project.tasks.length}</span><span class="metric-label">Tareas Devin</span></div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="metric"><span class="metric-value">${project.tests.length}</span><span class="metric-label">Pruebas registradas</span></div>
          </div>
        </div>
      </div>

      <div class="grid grid-2" style="margin-top:20px;">
        <div class="card">
          <div class="card-header"><h2>Proyecto actual</h2></div>
          <div class="card-body">
            <h3>${escapeHtml(project.name)}</h3>
            <p>${escapeHtml(project.description)}</p>
            <div class="form-row-inline">
              <div><label>Repositorio</label><div class="font-mono text-sm text-muted">${escapeHtml(project.repository)}</div></div>
              <div><label>Versión</label><div class="font-mono text-sm text-muted">${escapeHtml(project.version)}</div></div>
            </div>
            <div style="margin-top:12px;"><span class="badge badge-${project.mode.toLowerCase()}">${project.mode}</span></div>
          </div>
          <div class="card-footer">
            <button class="btn btn-primary" data-action="nav-page" data-page="project">Ver etapas</button>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>Próxima acción</h2></div>
          <div class="card-body">
            ${project.stages.validation.status === 'review_required' ? `
              <p>La etapa <strong>Validation</strong> requiere revisión de evidencias y decisión de aceptación.</p>
              <button class="btn btn-primary" data-action="nav-stage" data-stage="validation">Revisar validación</button>
            ` : project.stages.closure.status === 'pending' && project.stages.validation.approved ? `
              <p>La etapa <strong>Closure</strong> está lista para cierre humano.</p>
              <button class="btn btn-primary" data-action="nav-stage" data-stage="closure">Cerrar proyecto</button>
            ` : `<p>Todas las acciones críticas del proyecto demo están resueltas.</p>`}
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Conexiones y capacidades</h2></div>
        <div class="card-body">
          <table>
            <thead><tr><th>Capacidad</th><th>Estado</th><th>Origen</th></tr></thead>
            <tbody>
              <tr><td>Persistencia local</td><td><span class="badge badge-real">REAL</span></td><td>localStorage del navegador</td></tr>
              <tr><td>Contrato Copilot-Devin</td><td><span class="badge badge-simulated">SIMULADO</span></td><td>Datos demo</td></tr>
              <tr><td>Análisis de repositorio legacy</td><td><span class="badge badge-simulated">SIMULADO</span></td><td>Referencias ficticias</td></tr>
              <tr><td>Integración con backend Java</td><td><span class="badge badge-pending">PENDIENTE</span></td><td>No conectado en este MVP</td></tr>
              <tr><td>Exportación de paquete</td><td><span class="badge badge-simulated">SIMULADO</span></td><td>Descarga JSON/Markdown demo</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function stageStatusLabel(status) {
    const map = { pending: 'Pendiente', review_required: 'Revisión requerida', completed: 'Completada', rejected: 'Rechazada', running: 'En ejecución', blocked: 'Bloqueada' };
    return map[status] || status;
  }

  // Renderizado de etapas
  function renderStage(project) {
    const stageKey = state.stage;
    const stageDef = STAGES.find(s => s.key === stageKey);
    const stage = project.stages[stageKey];
    const canApprove = !stage.approved && stage.status === 'review_required';
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · ${project.mode}</span>
      </div>
      <div class="flex justify-between items-center" style="margin-bottom:16px;">
        <div>
          <div class="breadcrumb" style="margin-bottom:4px;">Proyecto · ${stageDef.label}</div>
          <h1>${stageDef.label} <span class="text-muted" style="font-weight:400;font-size:1rem;">— ${stageDef.responsible}</span></h1>
        </div>
        <span class="status-badge ${stage.status}">${stageStatusLabel(stage.status)}</span>
      </div>
      <div class="stage-bar" style="margin-bottom:24px;">
        ${STAGES.map(s => {
          const st = project.stages[s.key];
          const accessible = isStageAccessible(project, s.key);
          return `<button class="stage-pill ${state.stage === s.key ? 'active' : ''} ${st.approved ? 'completed' : ''} ${!accessible ? 'locked' : ''}" data-action="stage-bar" data-stage="${s.key}" ${!accessible ? 'disabled' : ''}>
            <span class="name">${s.label}</span>
            <span class="role">${s.responsible}</span>
            <span class="state status-badge ${st.status}">${stageStatusLabel(st.status)}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="card">
        <div class="card-header">
          <h2>${escapeHtml(stage.question)}</h2>
          ${canApprove ? `<button class="btn btn-primary" data-action="approve-stage" data-stage="${stageKey}">Aprobar ${stageDef.label}</button>` : ''}
        </div>
        <div class="card-body">
          ${renderStageContent(project, stageKey)}
        </div>
      </div>
    `;
  }

  function renderStageContent(project, stageKey) {
    switch (stageKey) {
      case 'discovery': return renderDiscovery(project);
      case 'analysis': return renderAnalysis(project);
      case 'genesis': return renderGenesis(project);
      case 'implementation': return renderImplementation(project);
      case 'validation': return renderValidation(project);
      case 'closure': return renderClosure(project);
      default: return '<p>Etapa no implementada.</p>';
    }
  }

  function renderDiscovery(project) {
    return `
      <div class="grid grid-2">
        <div>
          <h3>Necesidad y alcance</h3>
          <div class="form-row"><label>Objetivo</label><textarea data-field="discovery.objective" rows="3">${escapeHtml(project.description)}</textarea></div>
          <div class="form-row-inline">
            <div class="form-row"><label>Sistema</label><input type="text" data-field="discovery.system" value="Sistema legacy de solicitudes internas" /></div>
            <div class="form-row"><label>Prioridad</label><input type="text" data-field="discovery.priority" value="Alta" /></div>
          </div>
          <div class="form-row"><label>Restricciones</label><textarea data-field="discovery.constraints" rows="2">No modificar producción; no exponer datos reales; conservar reglas de negocio.</textarea></div>
        </div>
        <div>
          <h3>Contrato de investigación a Devin</h3>
          ${project.tasks.map(t => renderTaskCard(t)).join('')}
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Entregables visuales</h3></div>
        <div class="card-body">
          <div class="grid grid-2">
            <div>
              <h4>01_Requirement.md</h4>
              <p class="text-sm text-muted">Requerimiento aprobado: comprender y modernizar el proceso de solicitudes internas conservando reglas de negocio.</p>
              <button class="btn btn-sm" data-action="download-md" data-file="01_Requirement.md">Descargar plantilla</button>
            </div>
            <div>
              <h4>02_Discovery_Plan.md</h4>
              <p class="text-sm text-muted">Plan con punto de entrada, alcance, preguntas técnicas y entregables esperados.</p>
              <button class="btn btn-sm" data-action="download-md" data-file="02_Discovery_Plan.md">Descargar plantilla</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAnalysis(project) {
    return `
      <h3>Hallazgos técnicos</h3>
      <p class="text-muted text-sm">Referencias inequívocamente ficticias del repositorio demo.</p>
      <div class="evidence-list" style="margin-bottom:20px;">
        ${project.findings.map(f => `
          <div class="evidence-item">
            <header>
              <div><h4>${escapeHtml(f.id)} · ${escapeHtml(f.file)}</h4><div class="ref">${escapeHtml(f.method)} · líneas ${escapeHtml(f.lines)}</div></div>
              <span class="badge badge-real">${f.status === 'confirmed' ? 'Confirmado' : 'Pendiente'}</span>
            </header>
            <p>${escapeHtml(f.evidence)}</p>
          </div>
        `).join('')}
      </div>
      <h3>Reglas de negocio identificadas</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Regla</th><th>Requisito</th><th>Hallazgo</th></tr></thead>
          <tbody>
            ${project.rules.map(r => `
              <tr>
                <td class="font-mono">${escapeHtml(r.id)}</td>
                <td>${escapeHtml(r.text)}</td>
                <td class="font-mono">${escapeHtml(r.reqId)}</td>
                <td class="font-mono">${escapeHtml(r.findingId)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Revisión de Copilot</h3></div>
        <div class="card-body">
          <p>Estado: <strong>Suficiente con iteración focalizada.</strong> Se detectó que faltaba evidencia del comportamiento ante fallo del notificador. Se creó <span class="font-mono">AF-TASK-002</span> para profundizar sin reiniciar la investigación.</p>
          <div class="timeline" style="margin-top:12px;">
            <div class="timeline-item"><div class="timeline-avatar copilot">C</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Copilot solicita investigación inicial</span><span class="timeline-meta">10 dic</span></div><p>Investigá el flujo de creación de solicitudes, identificá componentes y documentá reglas de negocio.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar devin">D</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Devin entrega hallazgos</span><span class="timeline-meta">11 dic</span></div><p>Se identificó el controlador, servicios internos y reglas de enrutamiento. Falta comportamiento del notificador ante errores.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar copilot">C</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Copilot pide profundización focalizada</span><span class="timeline-meta">11 dic</span></div><p>Investigá exclusivamente el comportamiento del servicio de notificaciones ante fallos.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar devin">D</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Devin completa AF-TASK-002</span><span class="timeline-meta">12 dic</span></div><p>Se documentó reintento asíncrono y registro de estado PENDING_NOTIFICATION.</p></div></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderGenesis(project) {
    return `
      <div class="grid grid-2">
        <div>
          <h3>Arquitectura actual vs. objetivo</h3>
          <div class="evidence-item"><h4>Actual</h4><p>Monolito Java + JSP con base de datos relacional, notificaciones sincrónicas y reglas de enrutamiento en tablas.</p></div>
          <div class="evidence-item"><h4>Objetivo</h4><p>API REST con Spring Boot, frontend desacoplado, notificaciones por cola de mensajes, reglas de enrutamiento conservadas.</p></div>
        </div>
        <div>
          <h3>Decisiones de diseño</h3>
          ${project.decisions.map(d => `
            <div class="evidence-item">
              <header><h4>${escapeHtml(d.id)} · ${escapeHtml(d.title)}</h4></header>
              <p>${escapeHtml(d.rationale)}</p>
              <div class="ref">Aprobado por ${escapeHtml(d.approvedBy)} · ${formatDate(d.approvedAt)}</div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Diagrama conceptual</h3></div>
        <div class="card-body">
          <div class="trace-graph">
            <div class="trace-node">SolicitudController</div><span class="trace-arrow">→</span>
            <div class="trace-node">SolicitudService</div><span class="trace-arrow">→</span>
            <div class="trace-node">UnidadValidationService</div><span class="trace-arrow">→</span>
            <div class="trace-node">ReglaEnrutamientoRepository</div><span class="trace-arrow">→</span>
            <div class="trace-node">NotificationQueueAdapter</div>
          </div>
          <p class="text-sm text-muted mt-3">Diagrama ilustrativo. No está sincronizado con código real.</p>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Estrategia de transición</h3></div>
        <div class="card-body">
          <ul>
            <li>Conservar: motor de reglas de enrutamiento y validación de unidades.</li>
            <li>Reemplazar: notificaciones sincrónicas por cola de mensajes.</li>
            <li>Modernizar: controlador a API REST con contratos explícitos.</li>
            <li>Migrar: datos maestros de unidades y aprobadores.</li>
          </ul>
        </div>
      </div>
    `;
  }

  function renderImplementation(project) {
    return `
      <h3>Backlog de cambios autorizados</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Tarea</th><th>Agente</th><th>Archivos</th><th>Estado</th></tr></thead>
          <tbody>
            ${project.implementations.map(imp => `
              <tr>
                <td class="font-mono">${escapeHtml(imp.id)}</td>
                <td>${escapeHtml(imp.title)}</td>
                <td>${escapeHtml(imp.agent)}</td>
                <td class="font-mono text-sm">${escapeHtml(imp.files.join(', '))}</td>
                <td><span class="badge badge-real">${imp.status === 'completed' ? 'Completado' : imp.status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Contrato de ejecución</h3></div>
        <div class="card-body">
          <p><strong>Alcance autorizado:</strong> migrar controlador y notificador dentro del diseño aprobado en Genesis. No modificar reglas de enrutamiento ni tabla de aprobadores.</p>
          <p><strong>Validación previa:</strong> Genesis aprobado por Carlos Arquitecto el ${formatDate(project.stages.genesis.approvedAt)}.</p>
          <p><strong>Evidencia:</strong> todas las ejecuciones son demo. Los archivos listados son ilustrativos.</p>
        </div>
      </div>
    `;
  }

  function renderValidation(project) {
    const pending = project.tests.filter(t => t.status === 'NOT_EXECUTED').length;
    const passed = project.tests.filter(t => t.status === 'PASSED').length;
    return `
      <div class="grid grid-3" style="margin-bottom:20px;">
        <div class="card"><div class="card-body"><div class="metric"><span class="metric-value">${passed}</span><span class="metric-label">Aprobadas</span></div></div></div>
        <div class="card"><div class="card-body"><div class="metric"><span class="metric-value">${pending}</span><span class="metric-label">No ejecutadas</span></div></div></div>
        <div class="card"><div class="card-body"><div class="metric"><span class="metric-value">${project.tests.length}</span><span class="metric-label">Total</span></div></div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>Matriz requisito → criterio → prueba → resultado</h3></div>
        <div class="card-body table-wrap">
          <table>
            <thead><tr><th>Prueba</th><th>Requisito</th><th>Tipo</th><th>Título</th><th>Resultado</th></tr></thead>
            <tbody>
              ${project.tests.map(t => `
                <tr>
                  <td class="font-mono">${escapeHtml(t.id)}</td>
                  <td class="font-mono">${escapeHtml(t.reqId)}</td>
                  <td>${escapeHtml(t.type)}</td>
                  <td>${escapeHtml(t.title)}</td>
                  <td><span class="badge ${t.status === 'PASSED' ? 'badge-real' : 'badge-pending'}">${t.status === 'PASSED' ? 'Aprobada' : 'No ejecutada'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Informe de validación</h3></div>
        <div class="card-body">
          <p>Entregable: <span class="font-mono">12_Validation_Report.md</span></p>
          <p>Resumen: las pruebas demo confirman el comportamiento esperado para unidad habilitada, enrutamiento y reintento de notificación. Queda pendiente la prueba de seguridad de roles de aprobación.</p>
        </div>
        <div class="card-footer">
          ${project.stages.validation.status === 'review_required' ? `
            <button class="btn" data-action="reject-stage" data-stage="validation">Devolver para corrección</button>
            <button class="btn btn-primary" data-action="approve-stage" data-stage="validation">Aceptar validación</button>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderClosure(project) {
    const allApproved = STAGES.every(s => project.stages[s.key].approved);
    return `
      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><h3>Resumen de cierre</h3></div>
          <div class="card-body">
            <p><strong>Alcance:</strong> ${escapeHtml(project.name)}</p>
            <p><strong>Resultado:</strong> ${allApproved ? 'Todas las etapas aprobadas.' : 'Faltan aprobaciones.'}</p>
            <p><strong>Evidencias:</strong> ${project.findings.length} hallazgos, ${project.rules.length} reglas, ${project.tests.length} pruebas registradas.</p>
            <p><strong>Riesgos residuales:</strong> prueba de seguridad de roles pendiente; integración con cola de mensajes no desplegada en producción.</p>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3>Conocimiento reutilizable</h3></div>
          <div class="card-body">
            ${project.knowledge.reusable.map(k => `
              <div class="evidence-item">
                <h4>${escapeHtml(k.id)} · ${escapeHtml(k.title)}</h4>
                <div class="ref">Vinculado a ${escapeHtml(k.linkedTo)} · Commit ${escapeHtml(k.commit)} · Entorno ${escapeHtml(k.environment)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h3>Historial de aprobaciones</h3></div>
        <div class="card-body">
          <div class="timeline">
            ${project.history.map(h => `
              <div class="timeline-item">
                <div class="timeline-avatar user">${escapeHtml(h.actor.charAt(0))}</div>
                <div class="timeline-body">
                  <div class="timeline-head"><span class="timeline-title">${escapeHtml(h.actor)}</span><span class="timeline-meta">${formatDate(h.date)}</span></div>
                  <p>${escapeHtml(h.action)}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card-footer">
          ${allApproved && project.stages.closure.status !== 'completed' ? `
            <button class="btn" data-action="reopen-project">Reabrir</button>
            <button class="btn btn-primary" data-action="close-project">Aceptar y cerrar proyecto</button>
          ` : project.stages.closure.status === 'completed' ? `<span class="badge badge-real">Proyecto cerrado</span>` : ''}
        </div>
      </div>
    `;
  }

  function renderTaskCard(t) {
    return `
      <div class="evidence-item">
        <header>
          <div><h4>${escapeHtml(t.id)} · ${escapeHtml(t.type)}</h4><div class="ref">${escapeHtml(t.objective)}</div></div>
          <span class="status-badge ${t.status.toLowerCase()}">${taskStatusLabel(t.status)}</span>
        </header>
        <p class="text-sm"><strong>Alcance:</strong> ${escapeHtml(t.scope)}</p>
        <p class="text-sm"><strong>Preguntas:</strong> ${escapeHtml(t.questions.join('; '))}</p>
        <p class="text-sm"><strong>Restricciones:</strong> ${escapeHtml(t.restrictions.join('; '))}</p>
        <div class="ref">Asignado a ${escapeHtml(t.assignedAgent)} · ${formatDate(t.createdAt)}</div>
      </div>
    `;
  }

  function taskStatusLabel(status) {
    const map = { CREATED: 'Creada', READY: 'Lista', RUNNING: 'En ejecución', BLOCKED: 'Bloqueada', REVIEW_REQUIRED: 'Revisión', APPROVED: 'Aprobada', REJECTED: 'Rechazada', COMPLETED: 'Completada', FAILED: 'Fallida', CANCELLED: 'Cancelada' };
    return map[status] || status;
  }

  // Tareas y agentes
  function renderTasks(project) {
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · ${project.mode}</span>
      </div>
      <h1>Tareas y agentes</h1>
      <p>Vista del ciclo Copilot ↔ Devin con contratos, estados, hallazgos, revisión y nuevas iteraciones.</p>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Ciclo Copilot → Devin</h2></div>
        <div class="card-body">
          <div class="timeline">
            <div class="timeline-item"><div class="timeline-avatar user">U</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Usuario define la necesidad</span><span class="timeline-meta">10 dic</span></div><p>"Necesito comprender el proceso de solicitudes internas y modernizarlo sin perder las reglas de negocio."</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar copilot">C</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Copilot interpreta y planifica</span><span class="timeline-meta">10 dic</span></div><p>Crea el contrato de investigación con alcance, preguntas, restricciones y entregables.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar devin">D</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Devin investiga</span><span class="timeline-meta">11 dic</span></div><p>Entrega hallazgos técnicos del repositorio demo.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar copilot">C</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Copilot revisa evidencias</span><span class="timeline-meta">11 dic</span></div><p>Detecta vacío en comportamiento de notificaciones y solicita iteración focalizada.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar devin">D</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Devin profundiza</span><span class="timeline-meta">12 dic</span></div><p>Documenta reintentos y estado PENDING_NOTIFICATION.</p></div></div>
            <div class="timeline-item"><div class="timeline-avatar copilot">C</div><div class="timeline-body"><div class="timeline-head"><span class="timeline-title">Copilot consolida</span><span class="timeline-meta">12 dic</span></div><p>Presenta evidencias al usuario para aprobación de Analysis.</p></div></div>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Contratos de tarea</h2></div>
        <div class="card-body evidence-list">
          ${project.tasks.map(t => renderTaskCard(t)).join('')}
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Registrar nueva iteración (demo)</h2></div>
        <div class="card-body">
          <div class="form-row"><label>Objetivo de la nueva tarea</label><input type="text" id="new-task-objective" placeholder="Ej: investigar validación de duplicados" /></div>
          <div class="form-row"><label>Preguntas específicas</label><textarea id="new-task-questions" rows="2" placeholder="Separar con punto y coma"></textarea></div>
          <button class="btn btn-primary" data-action="add-task">Crear tarea focalizada</button>
        </div>
      </div>
    `;
  }

  // Trazabilidad
  function renderTraceability(project) {
    const selectedId = state.modal?.type === 'trace-detail' ? state.modal.id : null;
    const allItems = buildTraceItems(project);
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · Relaciones ilustrativas, no vinculadas a código real.</span>
      </div>
      <h1>Trazabilidad</h1>
      <p>IDs estables y relaciones entre requisito, tarea, hallazgo, regla, decisión, implementación y prueba.</p>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Grafo de relaciones del caso demo</h2></div>
        <div class="card-body">
          <div class="trace-graph">
            ${renderTraceGraph(project)}
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Tabla de elementos</h2></div>
        <div class="card-body table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Tipo</th><th>Título</th><th>Estado</th><th>Acción</th></tr></thead>
            <tbody>
              ${allItems.map(item => `
                <tr>
                  <td class="font-mono">${escapeHtml(item.id)}</td>
                  <td>${escapeHtml(item.type)}</td>
                  <td>${escapeHtml(item.title)}</td>
                  <td><span class="badge badge-${item.status === 'confirmed' || item.status === 'PASSED' || item.status === 'completed' ? 'real' : 'pending'}">${escapeHtml(item.status)}</span></td>
                  <td><button class="btn btn-sm" data-action="trace-detail" data-id="${escapeHtml(item.id)}">Ver</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
      ${selectedId ? renderTraceDetailModal(project, selectedId) : ''}
    `;
  }

  function buildTraceItems(project) {
    const items = [];
    project.requirements.forEach(r => items.push({ id: r.id, type: 'Requisito', title: r.title, status: r.status }));
    project.tasks.forEach(t => items.push({ id: t.id, type: 'Tarea', title: t.objective, status: t.status.toLowerCase() }));
    project.findings.forEach(f => items.push({ id: f.id, type: 'Hallazgo', title: `${f.file} · ${f.method}`, status: f.status }));
    project.rules.forEach(r => items.push({ id: r.id, type: 'Regla', title: r.text, status: r.status }));
    project.decisions.forEach(d => items.push({ id: d.id, type: 'Decisión', title: d.title, status: 'approved' }));
    project.implementations.forEach(i => items.push({ id: i.id, type: 'Implementación', title: i.title, status: i.status }));
    project.tests.forEach(t => items.push({ id: t.id, type: 'Prueba', title: t.title, status: t.status === 'PASSED' ? 'passed' : 'pending' }));
    return items;
  }

  function renderTraceGraph(project) {
    const nodes = {};
    project.requirements.forEach(r => nodes[r.id] = 'REQ');
    project.tasks.forEach(t => nodes[t.id] = 'TASK');
    project.findings.forEach(f => nodes[f.id] = 'FIND');
    project.rules.forEach(r => nodes[r.id] = 'RULE');
    project.decisions.forEach(d => nodes[d.id] = 'DEC');
    project.implementations.forEach(i => nodes[i.id] = 'IMP');
    project.tests.forEach(t => nodes[t.id] = 'TEST');

    const lines = [];
    project.traceLinks.forEach(link => {
      if (nodes[link.from] && nodes[link.to]) {
        lines.push(`<button class="trace-node ${state.modal?.id === link.from ? 'active' : ''}" data-action="trace-detail" data-id="${escapeHtml(link.from)}">${escapeHtml(link.from)}</button>`);
        lines.push('<span class="trace-arrow">→</span>');
      }
    });
    // Cerrar último nodo si existe
    const last = project.traceLinks[project.traceLinks.length - 1];
    if (last && nodes[last.to]) {
      lines.push(`<button class="trace-node ${state.modal?.id === last.to ? 'active' : ''}" data-action="trace-detail" data-id="${escapeHtml(last.to)}">${escapeHtml(last.to)}</button>`);
    }
    return lines.join('');
  }

  function renderTraceDetailModal(project, id) {
    // Modal se renderiza en render() con state.modal
    return '';
  }

  // Evidencias y conocimiento
  function renderEvidence(project) {
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · Evidencias ilustrativas, no hallazgos reales.</span>
      </div>
      <h1>Evidencias y conocimiento</h1>
      <div class="grid grid-2" style="margin-top:20px;">
        <div class="card">
          <div class="card-header"><h2>Entregables del proceso</h2></div>
          <div class="card-body">
            <ul class="text-sm">
              <li><span class="font-mono">01_Requirement.md</span> — Requerimiento aprobado</li>
              <li><span class="font-mono">02_Discovery_Plan.md</span> — Plan de investigación</li>
              <li><span class="font-mono">03_Technical_Architecture.md</span> — Arquitectura técnica</li>
              <li><span class="font-mono">04_Execution_Flow.md</span> — Flujo de ejecución</li>
              <li><span class="font-mono">05_Dependencies.md</span> — Dependencias</li>
              <li><span class="font-mono">06_Business_Rules.md</span> — Reglas de negocio</li>
              <li><span class="font-mono">07_Functional_Flow.md</span> — Flujo funcional</li>
              <li><span class="font-mono">08_Genesis_Architecture.md</span> — Arquitectura Genesis</li>
              <li><span class="font-mono">09_Target_Design.md</span> — Diseño objetivo</li>
              <li><span class="font-mono">10_Migration_Strategy.md</span> — Estrategia de migración</li>
              <li><span class="font-mono">11_Acceptance_Criteria.md</span> — Criterios de aceptación</li>
              <li><span class="font-mono">12_Validation_Report.md</span> — Informe de validación</li>
            </ul>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>Exportar paquete</h2></div>
          <div class="card-body">
            <p>Exportación demo del proyecto en Markdown y JSON. No reemplaza un paquete productivo.</p>
            <button class="btn" data-action="download-json">Descargar canonical-spec.json</button>
            <button class="btn" style="margin-top:8px;" data-action="download-md-package">Descargar paquete Markdown</button>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Conocimiento reutilizable</h2></div>
        <div class="card-body evidence-list">
          ${project.knowledge.reusable.map(k => `
            <div class="evidence-item">
              <h4>${escapeHtml(k.id)} · ${escapeHtml(k.title)}</h4>
              <p class="text-sm">Vinculado a <span class="font-mono">${escapeHtml(k.linkedTo)}</span>. Commit <span class="font-mono">${escapeHtml(k.commit)}</span>. Entorno: ${escapeHtml(k.environment)}.</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // Prototipo navegable
  function renderPrototype(project) {
    return `
      <div class="demo-banner">
        <span>⚠</span>
        <span>Demo · DATOS FICTICIOS · Prototipo navegable de gestión de solicitudes internas.</span>
      </div>
      <h1>Prototipo navegable</h1>
      <p>Cuatro pantallas enlazadas: listado, alta, detalle y aprobación. Las acciones usan estado local.</p>
      <div class="prototype-frame" style="margin-top:20px;">
        <div class="prototype-header">
          <div>
            <strong>${prototypeTitle(state.prototypeScreen)}</strong>
            <div class="text-sm text-muted">Pantalla: ${state.prototypeScreen}</div>
          </div>
          <div class="prototype-toolbar">
            <button class="btn btn-sm" data-action="prototype-comment">Comentar esta pantalla</button>
            <button class="btn btn-sm" data-action="prototype-change">Solicitar cambio</button>
          </div>
        </div>
        <div class="prototype-screen">
          ${prototypeScreenContent(project)}
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Observaciones del prototipo</h2></div>
        <div class="card-body">
          ${project.prototypeComments.length ? `<div class="timeline">${project.prototypeComments.map(c => `
            <div class="timeline-item">
              <div class="timeline-avatar user">${escapeHtml(c.author.charAt(0))}</div>
              <div class="timeline-body">
                <div class="timeline-head"><span class="timeline-title">${escapeHtml(c.author)} · ${escapeHtml(c.screen)}</span><span class="timeline-meta">${formatDate(c.date)}</span></div>
                <p>${escapeHtml(c.text)}</p>
              </div>
            </div>
          `).join('')}</div>` : '<p class="text-muted">Sin observaciones aún.</p>'}
        </div>
      </div>
    `;
  }

  function prototypeTitle(screen) {
    const map = { list: 'Listado de solicitudes', create: 'Alta de solicitud', detail: 'Detalle de solicitud', approve: 'Aprobación de solicitud' };
    return map[screen] || screen;
  }

  function prototypeScreenContent(project) {
    switch (state.prototypeScreen) {
      case 'list': return `
        <h3>Solicitudes internas</h3>
        <button class="btn btn-primary" data-action="prototype-nav" data-screen="create">Nueva solicitud</button>
        <div class="table-wrap mt-3">
          <table>
            <thead><tr><th>ID</th><th>Tipo</th><th>Monto</th><th>Estado</th></tr></thead>
            <tbody>
              <tr data-action="prototype-nav" data-screen="detail" style="cursor:pointer;"><td>SI-2026-001</td><td>Capacitación</td><td>$8.000</td><td><span class="badge badge-real">Pendiente</span></td></tr>
              <tr data-action="prototype-nav" data-screen="detail" style="cursor:pointer;"><td>SI-2026-002</td><td>Insumos</td><td>$12.500</td><td><span class="badge badge-warning">En aprobación</span></td></tr>
            </tbody>
          </table>
        </div>
      `;
      case 'create': return `
        <h3>Alta de solicitud</h3>
        <div class="form-row"><label>Tipo de gasto</label><select><option>Capacitación</option><option>Insumos</option><option>Servicios</option></select></div>
        <div class="form-row"><label>Monto estimado</label><input type="text" value="" placeholder="0,00" /></div>
        <div class="form-row"><label>Justificación</label><textarea rows="3"></textarea></div>
        <div class="prototype-nav">
          <button class="btn" data-action="prototype-nav" data-screen="list">Volver al listado</button>
          <button class="btn btn-primary" data-action="prototype-submit">Guardar solicitud</button>
        </div>
      `;
      case 'detail': return `
        <h3>Detalle de solicitud SI-2026-001</h3>
        <div class="grid grid-2">
          <div><label>Tipo</label><div>Capacitación</div></div>
          <div><label>Monto</label><div>$8.000</div></div>
          <div><label>Solicitante</label><div>Unidad de Operaciones</div></div>
          <div><label>Estado</label><div><span class="badge badge-real">Pendiente</span></div></div>
        </div>
        <div class="prototype-nav">
          <button class="btn" data-action="prototype-nav" data-screen="list">Volver</button>
          <button class="btn btn-primary" data-action="prototype-nav" data-screen="approve">Aprobar / Rechazar</button>
        </div>
      `;
      case 'approve': return `
        <h3>Aprobación de solicitud SI-2026-001</h3>
        <p>La solicitud de <strong>Capacitación</strong> por <strong>$8.000</strong> será enrutada según las reglas de negocio.</p>
        <div class="form-row"><label>Comentario del aprobador</label><textarea rows="3"></textarea></div>
        <div class="prototype-nav">
          <button class="btn" data-action="prototype-nav" data-screen="detail">Volver</button>
          <button class="btn btn-danger" data-action="prototype-reject">Rechazar</button>
          <button class="btn btn-primary" data-action="prototype-approve">Aprobar</button>
        </div>
      `;
      default: return '<p>Pantalla no encontrada.</p>';
    }
  }

  // Configuración
  function renderSettings(project) {
    return `
      <h1>Configuración</h1>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Modo de operación</h2></div>
        <div class="card-body">
          <p>En este MVP todas las capacidades operan en modo demo con datos sintéticos.</p>
          <div class="form-row"><label>Modo actual</label><div><span class="badge badge-simulated">SIMULADO</span></div></div>
          <div class="form-row"><label>API backend</label><input type="text" value="http://localhost:8080/api" disabled /></div>
          <p class="text-sm text-muted">La integración con el backend Java está pendiente para este MVP.</p>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2>Datos locales</h2></div>
        <div class="card-body">
          <p>Los cambios del demo se guardan en localStorage del navegador.</p>
          <button class="btn btn-danger" data-action="reset-demo">Reiniciar demo</button>
        </div>
      </div>
    `;
  }

  // Modal
  function renderModal() {
    if (!state.modal) return '';
    const { type, id } = state.modal;
    if (type === 'trace-detail') {
      const project = currentProject();
      const item = buildTraceItems(project).find(i => i.id === id);
      const related = project.traceLinks.filter(l => l.from === id || l.to === id);
      return `
        <div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head"><div><h2>${item ? escapeHtml(item.id) : ''}</h2><p>${item ? escapeHtml(item.title) : ''}</p></div><button class="close-btn" data-action="close-modal">✕</button></div>
          <div class="modal-body">
            <p><strong>Tipo:</strong> ${item ? escapeHtml(item.type) : '-'}</p>
            <p><strong>Estado:</strong> ${item ? escapeHtml(item.status) : '-'}</p>
            <h3>Relaciones</h3>
            ${related.length ? `<ul>${related.map(r => `<li>${escapeHtml(r.from)} → ${escapeHtml(r.to)}</li>`).join('')}</ul>` : '<p class="text-muted">Sin relaciones registradas.</p>'}
          </div>
          <div class="modal-foot"><button class="btn" data-action="close-modal">Cerrar</button></div>
        </div></div>
      `;
    }
    if (type === 'prototype-comment') {
      return `
        <div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head"><div><h2>Comentar pantalla</h2><p>${prototypeTitle(state.prototypeScreen)}</p></div><button class="close-btn" data-action="close-modal">✕</button></div>
          <div class="modal-body">
            <div class="form-row"><label>Comentario</label><textarea id="prototype-comment-text" rows="3"></textarea></div>
            <div class="form-row"><label>Requisito relacionado</label><input type="text" id="prototype-comment-req" placeholder="Ej: AF-REQ-001" /></div>
          </div>
          <div class="modal-foot"><button class="btn" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="save-prototype-comment">Guardar</button></div>
        </div></div>
      `;
    }
    if (type === 'prototype-change') {
      return `
        <div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head"><div><h2>Solicitar cambio</h2><p>${prototypeTitle(state.prototypeScreen)}</p></div><button class="close-btn" data-action="close-modal">✕</button></div>
          <div class="modal-body">
            <div class="form-row"><label>Descripción del cambio</label><textarea id="prototype-change-text" rows="3"></textarea></div>
            <div class="form-row"><label>Requisito relacionado</label><input type="text" id="prototype-change-req" placeholder="Ej: AF-REQ-001" /></div>
          </div>
          <div class="modal-foot"><button class="btn" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="save-prototype-change">Guardar solicitud</button></div>
        </div></div>
      `;
    }
    return '';
  }

  // Manejadores de eventos
  function handleClick(event) {
    const target = event.target;
    const button = target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const project = currentProject();

    const actions = {
      'select-role': () => {
        state.role = button.dataset.role;
        state.screen = 'app';
        saveUi();
        render();
        toast(`Perfil seleccionado: ${ROLES[state.role].name}`);
      },
      'nav-page': () => setPage(button.dataset.page),
      'nav-stage': () => setStage(button.dataset.stage),
      'stage-bar': () => setStage(button.dataset.stage),
      'toggle-menu': () => { state.mobileMenu = !state.mobileMenu; render(); },
      'close-menu': () => { state.mobileMenu = false; render(); },
      'toggle-theme': toggleTheme,
      'logout': () => {
        state.screen = 'login';
        state.role = null;
        saveUi();
        render();
      },
      'load-demo': () => {
        state.projects = [JSON.parse(JSON.stringify(DEMO_PROJECT))];
        state.projectId = DEMO_PROJECT.id;
        state.page = 'dashboard';
        save();
        saveUi();
        render();
        toast('Proyecto demo cargado.', 'success');
      },
      'approve-stage': () => {
        if (!project) return;
        const stageKey = button.dataset.stage;
        const stage = project.stages[stageKey];
        if (stage.approved) return;
        stage.status = 'completed';
        stage.approved = true;
        stage.approvedBy = state.role ? ROLES[state.role].name : 'Usuario';
        stage.approvedAt = nowIso();
        project.history.unshift({ date: nowIso(), actor: stage.approvedBy, action: `Aprobó etapa ${STAGES.find(s => s.key === stageKey).label}` });
        const idx = STAGES.findIndex(s => s.key === stageKey);
        if (idx < STAGES.length - 1) {
          const next = STAGES[idx + 1].key;
          if (project.stages[next].status === 'pending') project.stages[next].status = 'review_required';
        }
        save();
        render();
        toast(`${STAGES.find(s => s.key === stageKey).label} aprobada.`, 'success');
      },
      'reject-stage': () => {
        if (!project) return;
        const stageKey = button.dataset.stage;
        const stage = project.stages[stageKey];
        stage.status = 'rejected';
        stage.approved = false;
        project.history.unshift({ date: nowIso(), actor: state.role ? ROLES[state.role].name : 'Usuario', action: `Rechazó etapa ${STAGES.find(s => s.key === stageKey).label}` });
        save();
        render();
        toast('Etapa devuelta para corrección.', 'warning');
      },
      'add-task': () => {
        if (!project) return;
        const objective = document.getElementById('new-task-objective')?.value.trim();
        const questions = document.getElementById('new-task-questions')?.value.split(/[;\n]/).map(q => q.trim()).filter(Boolean);
        if (!objective) { toast('Ingresá un objetivo.', 'error'); return; }
        const newTask = {
          id: `AF-TASK-${String(project.tasks.length + 1).padStart(3, '0')}`,
          type: 'FOCUSED_INVESTIGATION',
          objective,
          businessContext: 'Solicitada por Copilot durante revisión de evidencias.',
          repository: project.repository,
          version: project.version,
          scope: 'Investigación focalizada.',
          questions: questions.length ? questions : ['Pendiente de definir'],
          restrictions: ['No modificar código.', 'No ejecutar operaciones destructivas.'],
          expectedEvidence: ['Referencias de código demo'],
          deliverables: ['Actualización de flujo de ejecución'],
          acceptanceCriteria: ['Preguntas respondidas con evidencia'],
          status: 'READY',
          assignedAgent: 'Devin',
          createdAt: nowIso()
        };
        project.tasks.push(newTask);
        project.history.unshift({ date: nowIso(), actor: 'Copilot', action: `Creó tarea ${newTask.id}` });
        save();
        render();
        toast('Tarea focalizada registrada.', 'success');
      },
      'trace-detail': () => { state.modal = { type: 'trace-detail', id: button.dataset.id }; render(); },
      'close-modal': () => { state.modal = null; render(); },
      'download-json': () => {
        if (!project) return;
        downloadBlob(`${project.id}-canonical-spec.json`, new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }));
        toast('Especificación JSON descargada.', 'success');
      },
      'download-md': () => {
        const file = button.dataset.file;
        const content = `# ${file}\n\n_Este documento es una plantilla demo. No contiene hallazgos reales._\n\n## Estado\n\n- Modo: SIMULADO\n- Proyecto: Gestión de solicitudes internas\n\n## Contenido\n\n[Contenido generado por el proceso Agentic Fabric]`;
        downloadBlob(file, new Blob([content], { type: 'text/markdown;charset=utf-8' }));
        toast(`Plantilla ${file} descargada.`, 'success');
      },
      'download-md-package': () => {
        if (!project) return;
        const content = `# Paquete Agentic Fabric · ${project.id}\n\n${Object.entries(project.stages).map(([k, s]) => `- ${k}: ${s.status}`).join('\n')}\n\n## Requisitos\n${project.requirements.map(r => `- ${r.id}: ${r.title}`).join('\n')}\n\n## Reglas\n${project.rules.map(r => `- ${r.id}: ${r.text}`).join('\n')}\n\n_Exportación demo. No reemplaza un paquete productivo._`;
        downloadBlob(`AF-PACKAGE-${project.id}.md`, new Blob([content], { type: 'text/markdown;charset=utf-8' }));
        toast('Paquete Markdown descargado.', 'success');
      },
      'prototype-nav': () => {
        state.prototypeScreen = button.dataset.screen;
        render();
      },
      'prototype-submit': () => {
        toast('Solicitud guardada en estado local (demo).', 'success');
        state.prototypeScreen = 'list';
        render();
      },
      'prototype-approve': () => {
        toast('Solicitud aprobada en estado local (demo).', 'success');
        state.prototypeScreen = 'list';
        render();
      },
      'prototype-reject': () => {
        toast('Solicitud rechazada en estado local (demo).', 'warning');
        state.prototypeScreen = 'list';
        render();
      },
      'prototype-comment': () => { state.modal = { type: 'prototype-comment' }; render(); },
      'prototype-change': () => { state.modal = { type: 'prototype-change' }; render(); },
      'save-prototype-comment': () => {
        if (!project) return;
        const text = document.getElementById('prototype-comment-text')?.value.trim();
        const req = document.getElementById('prototype-comment-req')?.value.trim();
        if (!text) { toast('Ingresá un comentario.', 'error'); return; }
        project.prototypeComments.push({ id: uid('PC'), author: state.role ? ROLES[state.role].name : 'Usuario', screen: state.prototypeScreen, text, req: req || null, date: nowIso() });
        state.modal = null;
        save();
        render();
        toast('Comentario registrado.', 'success');
      },
      'save-prototype-change': () => {
        if (!project) return;
        const text = document.getElementById('prototype-change-text')?.value.trim();
        const req = document.getElementById('prototype-change-req')?.value.trim();
        if (!text) { toast('Ingresá la descripción del cambio.', 'error'); return; }
        project.prototypeComments.push({ id: uid('PC'), author: state.role ? ROLES[state.role].name : 'Usuario', screen: state.prototypeScreen, text: `[Solicitud de cambio] ${text}`, req: req || null, date: nowIso() });
        state.modal = null;
        save();
        render();
        toast('Solicitud de cambio registrada.', 'success');
      },
      'reset-demo': () => {
        state.projects = [];
        state.projectId = null;
        localStorage.removeItem(STORAGE_KEY);
        saveUi();
        render();
        toast('Demo reiniciada.', 'warning');
      },
      'close-project': () => {
        if (!project) return;
        project.stages.closure.status = 'completed';
        project.stages.closure.approved = true;
        project.stages.closure.approvedBy = state.role ? ROLES[state.role].name : 'Usuario';
        project.stages.closure.approvedAt = nowIso();
        project.history.unshift({ date: nowIso(), actor: project.stages.closure.approvedBy, action: 'Cerró el proyecto' });
        save();
        render();
        toast('Proyecto cerrado.', 'success');
      },
      'reopen-project': () => {
        if (!project) return;
        project.stages.closure.status = 'pending';
        project.stages.closure.approved = false;
        project.history.unshift({ date: nowIso(), actor: state.role ? ROLES[state.role].name : 'Usuario', action: 'Reabrió el proyecto' });
        save();
        render();
        toast('Proyecto reabierto.', 'success');
      }
    };

    if (actions[action]) {
      event.preventDefault();
      actions[action]();
    }
  }

  function handleInput(event) {
    const el = event.target.closest('[data-field]');
    if (!el || !currentProject()) return;
    // En este MVP no persistimos ediciones de campos de etapa más allá de la demostración visual.
  }

  function downloadBlob(name, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.modal) { state.modal = null; render(); } });

  // Inicialización
  (function init() {
    const params = new URLSearchParams(location.search);
    const themeParam = params.get('theme');
    applyTheme(themeParam === 'dark' || themeParam === 'light' ? themeParam : getSavedTheme());
    load();
    restoreUi();

    // Autostart vía query params para demo y pruebas visuales
    const autoRole = params.get('autostart');
    if (autoRole && ROLES[autoRole]) {
      state.role = autoRole;
      state.screen = 'app';
      state.page = params.get('page') || 'dashboard';
      state.stage = params.get('stage') || 'discovery';
    }

    if (state.screen !== 'login' && !state.role) state.screen = 'login';
    if (state.screen === 'app' && state.projects.length === 0) {
      state.projects = [JSON.parse(JSON.stringify(DEMO_PROJECT))];
      state.projectId = DEMO_PROJECT.id;
      save();
    }
    render();
  })();
})();







