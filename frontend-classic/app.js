(() => {
  'use strict';

  const STORAGE_KEY = 'agentic-fabric-santander-v1';

  const state = {
    screen: 'login',
    role: null,
    stage: 'genesis',
    section: 'work',
    subTab: 'model',
    projectId: null,
    modal: null,
    modalData: null,
    detail: null,
    search: '',
    toastQueue: []
  };

  const ROLES = {
    business: { name: 'Solicitante de negocio', short: 'Negocio', icon: '◎', avatar: 'N' },
    analyst: { name: 'Analista / Orquestador', short: 'Analista', icon: '◉', avatar: 'A' },
    technical: { name: 'Investigador técnico', short: 'Técnico', icon: '⌘', avatar: 'D' },
    architect: { name: 'Arquitecto', short: 'Arquitecto', icon: '◇', avatar: 'C' },
    approver: { name: 'Aprobador', short: 'Aprobador', icon: '✓', avatar: 'R' }
  };

  const STAGES = [
    { key: 'resumen', label: 'Resumen' },
    { key: 'discovery', label: 'Discovery' },
    { key: 'genesis', label: 'Génesis', active: true },
    { key: 'business', label: 'Business Model' },
    { key: 'gofabric', label: 'Go-Fabric!' }
  ];

  const PROJECT = {
    id: 'CBS-CLEARING-2026',
    name: 'CBS Clearing',
    validatedProgress: 60,
    itemsToClose: 2,
    repository: 'repositorio-clearing-cbs',
    mode: 'SIMULADO',
    devinConnected: true
  };

  // Utilidades
  const uid = (prefix = 'ID') => `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
  const nowIso = () => new Date().toISOString();

  // Datos demo
  const KANBAN = {
    ready: [
      { id: 'GEN-REC-01', title: 'Recuadros', meta: 'Ver registro' },
      { id: 'GEN-REC-02', title: 'Maqueta de apoyo', meta: 'Opcional' }
    ],
    todo: [
      { id: 'GEN-TODO-01', title: 'Revisión de arquitectura', meta: 'Desactivada', disabled: true }
    ],
    inprogress: [
      { id: 'GEN-PROG-01', title: 'Propuesta técnica', meta: 'Devin trabajando' }
    ],
    copilot: [
      { id: 'GEN-COP-01', title: 'Validación de requisitos', meta: 'Para Copilot' }
    ],
    notstarted: [
      { id: 'GEN-NS-01', title: 'Modelo de datos', meta: 'Sin iniciar' },
      { id: 'GEN-NS-02', title: 'Matriz de pruebas', meta: 'Sin iniciar' }
    ]
  };

  const DELIVERABLES = [
    { id: 'DEL-01', title: 'Consultar contexto previo', meta: 'Referencia histórica', status: 'ready' },
    { id: 'DEL-02', title: 'HU refinadas', meta: 'Validado', status: 'ready' },
    { id: 'DEL-03', title: 'Demandas de infraestructura', meta: 'Validado', status: 'ready' },
    { id: 'DEL-04', title: 'Solución Técnica', meta: 'Validado', status: 'ready' },
    { id: 'DEL-05', title: 'APM', meta: 'Validado', status: 'ready' },
    { id: 'DEL-06', title: 'Wireframes refinados', meta: 'Validado', status: 'ready' }
  ];

  const MOTOR = {
    status: 'PROPOSED',
    components: 1,
    relations: 0,
    errors: 0,
    warnings: 1,
    tabs: [
      { key: 'model', label: 'Modelo y grafo' },
      { key: 'validation', label: 'Validación y Advisor (1)' },
      { key: 'impact', label: 'Impacto y cambios' },
      { key: 'diagrams', label: 'Diagramas recomendados (2)' },
      { key: 'decisions', label: 'Decisiones y revisiones (1)' }
    ],
    componentsList: [
      { id: 'COMP-01', shortName: 'Orquestador de solicitudes', fullName: 'Orquestador de solicitudes internas CBS Clearing', type: 'Servicio', technology: 'Tecnología sin asignar', origin: 'Propuesto por Devin', confidence: 'Alta' }
    ]
  };

  const ENTITIES = [
    { id: 'ENT-01', name: 'SolicitudInterna', status: 'Aprobada' },
    { id: 'ENT-02', name: 'Aprobador', status: 'Aprobada' },
    { id: 'ENT-03', name: 'TipoSolicitud', status: 'Propuesta' },
    { id: 'ENT-04', name: 'HistorialEstado', status: 'Propuesta' }
  ];

  // Persistencia
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        role: state.role,
        stage: state.stage,
        section: state.section,
        subTab: state.subTab
      }));
    } catch (e) {}
  }

  function load() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (stored.role && ROLES[stored.role]) state.role = stored.role;
      if (stored.stage) state.stage = stored.stage;
      if (stored.section) state.section = stored.section;
      if (stored.subTab) state.subTab = stored.subTab;
    } catch (e) {}
  }

  // Toast
  function toast(message, type = 'info') {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  // Renderizado
  function render() {
    const app = document.getElementById('app');
    if (!app) return;
    if (state.screen === 'login') {
      app.innerHTML = renderLogin();
    } else {
      app.innerHTML = renderAppShell();
    }
    if (state.modal) app.insertAdjacentHTML('beforeend', renderModal());
  }

  function renderLogin() {
    return `
      <div class="login-screen">
        <div class="login-card">
          <div class="logo" style="margin-bottom:16px;">
            <div class="logo-mark">S</div>
            <div>Agentic Fabric <span class="logo-sub">ESPACIO DE ENTREGA</span></div>
          </div>
          <h1>Seleccioná tu perfil</h1>
          <p>Este entorno es una demo con datos ficticios. Ninguna acción afecta sistemas reales.</p>
          <div class="role-grid">
            ${Object.entries(ROLES).map(([key, r]) => `
              <button class="role-card" data-action="select-role" data-role="${escapeHtml(key)}">
                <div class="icon">${r.icon}</div>
                <div class="name">${escapeHtml(r.name)}</div>
                <div class="desc">${escapeHtml(r.description || 'Perfil de interfaz')}</div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderAppShell() {
    const role = ROLES[state.role] || ROLES.analyst;
    return `
      <div class="app-shell">
        ${renderGlobalHeader(role)}
        ${renderStageProgress()}
        ${renderSubHeader()}
        <main id="main" class="workspace">
          ${renderWorkspace()}
        </main>
      </div>
    `;
  }

  function renderGlobalHeader(role) {
    return `
      <header class="global-header">
        <div class="left">
          <div class="logo">
            <div class="logo-mark">S</div>
            <div>Agentic Fabric <span class="logo-sub">ESPACIO DE ENTREGA</span></div>
          </div>
          <button class="project-select" data-action="project-menu">
            <span>${escapeHtml(PROJECT.name)}</span>
            <span style="color:var(--text-dim);">▾</span>
          </button>
          <span class="header-link">Resumen</span>
          <span class="header-link">Pasos de la capa</span>
          <span class="header-link">Repositorio</span>
        </div>
        <div class="right">
          ${PROJECT.devinConnected ? '<span class="badge-devin">Devin conectado</span>' : ''}
          <div class="avatar">${role.avatar}</div>
          <span style="font-size:13px;color:var(--text-muted);">${escapeHtml(role.name)}</span>
          <button class="btn btn-ghost" data-action="change-role">Cambiar rol</button>
          <button class="btn btn-ghost" data-action="logout">Salir</button>
        </div>
      </header>
    `;
  }

  function renderStageProgress() {
    return `
      <nav class="stage-progress" aria-label="Etapas del proyecto">
        ${STAGES.map(s => {
          const isActive = s.key === state.stage;
          const completed = s.key === 'discovery' || (s.key === 'genesis' && state.stage !== 'genesis' && state.stage !== 'resumen');
          return `
            <button class="stage-step ${isActive ? 'active' : ''} ${completed ? 'completed' : ''}" data-action="set-stage" data-stage="${escapeHtml(s.key)}">
              <span class="dot"></span>
              <span>${escapeHtml(s.label)}</span>
              ${isActive ? '<span class="sep">▾</span>' : ''}
            </button>
          `;
        }).join('')}
      </nav>
    `;
  }

  function renderSubHeader() {
    return `
      <div class="sub-header">
        <div class="sub-left">
          <span class="pill">Avance validado <strong>${PROJECT.validatedProgress}%</strong></span>
          <span class="pill">${PROJECT.itemsToClose} ítems por cerrar</span>
          <span class="pill">Repositorio <strong class="font-mono">${escapeHtml(PROJECT.repository)}</strong></span>
        </div>
        <div class="sub-right">
          <span class="text-sm text-muted">Modo: <strong>${PROJECT.mode}</strong></span>
        </div>
      </div>
    `;
  }

  function renderWorkspace() {
    const titles = {
      resumen: 'Resumen del proyecto',
      discovery: 'Discovery',
      genesis: 'Génesis',
      business: 'Business Model',
      gofabric: 'Go-Fabric!'
    };
    const isGoFabric = state.stage === 'gofabric';
    return `
      <div class="workspace-header">
        <h1 class="workspace-title">${escapeHtml(titles[state.stage] || titles.genesis)}</h1>
        <div class="workspace-actions">
          <button class="btn btn-ghost" data-action="next-step">Ver próximo paso ›</button>
          <button class="btn btn-ghost" data-action="resources">Recursos ▾</button>
          ${!isGoFabric ? '<button class="btn btn-primary" data-action="continue">Continuar a ' + escapeHtml(nextStageLabel()) + '</button>' : ''}
        </div>
      </div>
      ${renderSectionNav()}
      ${state.section === 'work' ? renderWorkView() : state.section === 'activity' ? renderActivityView() : renderCommentsView()}
    `;
  }

  function nextStageLabel() {
    const idx = STAGES.findIndex(s => s.key === state.stage);
    return STAGES[idx + 1]?.label || 'Go-Fabric!';
  }

  function renderSectionNav() {
    const tabs = [
      { key: 'work', label: 'Trabajo' },
      { key: 'activity', label: 'Estado y actividad' },
      { key: 'comments', label: 'Observaciones del equipo' }
    ];
    return `
      <div class="section-nav" role="tablist">
        ${tabs.map(t => `
          <button class="section-tab ${state.section === t.key ? 'active' : ''}" data-action="set-section" data-section="${escapeHtml(t.key)}" role="tab" aria-selected="${state.section === t.key}">
            ${escapeHtml(t.label)}
          </button>
        `).join('')}
        <button class="btn btn-ghost" style="margin-left:auto;" data-action="view-details">Ver detalles</button>
      </div>
    `;
  }

  function renderWorkView() {
    if (state.stage === 'genesis') return renderGenesis();
    if (state.stage === 'business') return renderBusiness();
    if (state.stage === 'gofabric') return renderGoFabric();
    if (state.stage === 'discovery') return renderDiscovery();
    return renderSummary();
  }

  function renderSummary() {
    return `
      <div class="card">
        <div class="card-body">
          <h2>Resumen del proyecto CBS Clearing</h2>
          <p class="text-muted">Vista de alto nivel del proyecto. En una implementación productiva se conecta con datos reales de backend.</p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:16px;">
            <div class="card" style="background:var(--surface-raised);"><div class="card-body"><div class="text-sm text-muted">Avance validado</div><div style="font-size:28px;font-weight:600;">${PROJECT.validatedProgress}%</div></div></div>
            <div class="card" style="background:var(--surface-raised);"><div class="card-body"><div class="text-sm text-muted">Ítems por cerrar</div><div style="font-size:28px;font-weight:600;">${PROJECT.itemsToClose}</div></div></div>
            <div class="card" style="background:var(--surface-raised);"><div class="card-body"><div class="text-sm text-muted">Etapas activas</div><div style="font-size:28px;font-weight:600;">Génesis</div></div></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderDiscovery() {
    return `
      <div class="card">
        <div class="card-body">
          <h2>Discovery</h2>
          <p class="text-muted">Captura de necesidad, planificación de investigación y contrato a Devin. Datos ficticios para demo.</p>
          <div class="package-card" style="margin-top:16px;">
            <h3>Contrato de investigación</h3>
            <p>Objetivo: reconstruir el proceso de solicitudes internas del sistema CBS Clearing legacy.</p>
            <button class="btn btn-ghost" data-action="open-task-contract">Ver contrato ›</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderGenesis() {
    return `
      <div class="two-col">
        <div class="main-col">
          <div class="package-card">
            <h3>Paquete de arquitectura</h3>
            <p>Recomendación de Devin para CBS Clearing. Incluye componentes, contratos, integraciones y estrategia de migración. La Solución Técnica requiere revisión antes de continuar.</p>
            <button class="btn btn-primary" data-action="continue">Continuar a Business Model</button>
          </div>
          <div class="card">
            <div class="card-body no-pad">
              <div class="compact-row">
                <div class="row-main">
                  <span class="row-title">Tablero de Génesis</span>
                  <span class="row-meta">2 por completar · 1 sin iniciar</span>
                </div>
                <button class="btn btn-ghost row-action" data-action="open-kanban">Ver tablero ›</button>
              </div>
              <div class="compact-row">
                <div class="row-main">
                  <span class="row-title">Entregables de Génesis</span>
                  <span class="row-meta">6 de 6 listos</span>
                </div>
                <button class="btn btn-ghost row-action" data-action="open-deliverables">Ver entregables ›</button>
              </div>
              <div class="compact-row">
                <div class="row-main">
                  <span class="row-title">Motor de Inteligencia Arquitectónica</span>
                  <span class="row-meta">1 componente · 0 relaciones · 1 advertencia</span>
                </div>
                <button class="btn btn-ghost row-action" data-action="open-motor">Abrir motor ›</button>
              </div>
            </div>
          </div>
        </div>
        <div class="side-col side-panel">
          <div class="card">
            <div class="card-header"><h3>Documentos .md y diagramas</h3></div>
            <div class="card-body">
              <a href="#" class="side-link" data-action="download-md">Ver .md <span>›</span></a>
              <a href="#" class="side-link" data-action="view-diagrams">Ver diagramas <span>›</span></a>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderBusiness() {
    return `
      <div class="workspace-header" style="margin-top:-8px;">
        <div class="sub-tabs">
          ${['model','entities','diagrams','board'].map(k => `
            <button class="sub-tab ${state.subTab === k ? 'active' : ''}" data-action="set-subtab" data-subtab="${k}">
              ${k === 'model' ? 'Modelo' : k === 'entities' ? 'Entidades y atributos' : k === 'diagrams' ? 'Diagramas' : 'Tablero'}
            </button>
          `).join('')}
        </div>
      </div>
      ${state.subTab === 'model' ? renderBusinessModel() : state.subTab === 'entities' ? renderEntitiesView() : state.subTab === 'diagrams' ? renderDiagramsView() : renderBusinessBoard()}
    `;
  }

  function renderBusinessModel() {
    return `
      <div class="card">
        <div class="card-body">
          <div class="flex justify-between items-center mb-3">
            <div>
              <h3 style="margin:0 0 4px;">Propuesta de modelo</h3>
              <div class="text-sm text-muted">Versión 1 · Origen: CBS_Clearing_modelo_v1.md</div>
            </div>
            <span class="status-pill completed">Aprobado</span>
          </div>
          <div class="card" style="background:var(--surface-raised);margin-bottom:16px;">
            <div class="card-body">
              <p class="text-sm" style="margin:0;">El modelo aprobado o el trabajo iniciado por entidad no se puede reemplazar.</p>
            </div>
          </div>
          <div class="flex gap-2">
            <button class="btn btn-primary">Editar modelo aprobado</button>
            <button class="btn">Refinar con Devin</button>
            <div style="position:relative;">
              <button class="btn" data-action="more-actions">Más acciones ▾</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderEntitiesView() {
    return `
      <div class="card">
        <div class="card-header">
          <input type="text" class="search-input" placeholder="Buscar entidades" data-field="search" value="${escapeHtml(state.search)}" />
          <button class="btn">Descargar SQL para H2</button>
        </div>
        <div class="card-body no-pad">
          ${ENTITIES.map(e => `
            <div class="compact-row">
              <div class="row-main">
                <span class="row-title font-mono">${escapeHtml(e.name)}</span>
                <span class="row-meta">${escapeHtml(e.status)}</span>
              </div>
              <button class="btn btn-ghost row-action" data-action="view-entity" data-id="${escapeHtml(e.id)}">Ver atributos ›</button>
            </div>
          `).join('')}
          <div style="padding:12px 16px;border-top:1px solid var(--border);" class="text-sm text-muted">
            ⚠ Revisa el script antes de aplicarlo. Agentic Fabric no lo ejecuta.
          </div>
        </div>
      </div>
    `;
  }

  function renderDiagramsView() {
    return `
      <div class="card">
        <div class="card-header"><h3>Diagramas</h3></div>
        <div class="card-body">
          <div class="diagram-toolbar">
            <button class="btn">Agregar ▾</button>
            <button class="btn">Ajustar a pantalla</button>
            <button class="btn">−</button>
            <span class="text-muted">100%</span>
            <button class="btn">+</button>
            <button class="btn">Guardar borrador</button>
          </div>
          <div class="diagram-canvas">
            <div style="position:absolute;left:80px;top:100px;background:#fff;border:1px solid #8FB3C9;border-radius:10px;padding:12px 16px;color:#1f2937;box-shadow:0 2px 6px rgba(0,0,0,0.08);">
              <strong>Analista SDLC</strong>
            </div>
            <div style="position:absolute;left:320px;top:100px;background:#fff;border:1px solid #8FB3C9;border-radius:10px;padding:12px 16px;color:#1f2937;box-shadow:0 2px 6px rgba(0,0,0,0.08);">
              <strong>Repositorio front clearing CBS</strong>
            </div>
            <div style="position:absolute;left:320px;top:200px;background:#fff;border:1px solid #8FB3C9;border-radius:10px;padding:12px 16px;color:#1f2937;box-shadow:0 2px 6px rgba(0,0,0,0.08);">
              <strong>Front clearing CBS actual</strong>
            </div>
            <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
              <line x1="230" y1="116" x2="310" y2="116" stroke="#8FB3C9" stroke-width="1.5" marker-end="url(#arrow)" />
              <line x1="390" y1="132" x2="390" y2="200" stroke="#8FB3C9" stroke-width="1.5" marker-end="url(#arrow)" />
              <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#8FB3C9"/></marker></defs>
            </svg>
            <div style="position:absolute;bottom:12px;left:12px;color:#6b7280;font-size:12px;">Arrastrá los bloques para moverlos. Conectá dos puertos para enlazarlos.</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderBusinessBoard() {
    return renderKanbanBoard('Tablero de Business Model', KANBAN);
  }

  function renderGoFabric() {
    return `
      <div class="two-col">
        <div class="main-col">
          <div class="card">
            <div class="card-header"><h3>Coordinación de Go-Fabric!</h3></div>
            <div class="card-body">
              <input type="text" class="search-input mb-3" placeholder="Buscar ítems de Go-Fabric!" data-field="search" value="${escapeHtml(state.search)}" />
              <div class="compact-row" style="border:1px solid var(--border);border-radius:var(--radius-sm);">
                <div class="row-main">
                  <span class="row-title">Tablero de Go-Fabric!</span>
                  <span class="row-meta">4 tarjetas · 4 sin iniciar</span>
                </div>
                <button class="btn btn-ghost row-action" data-action="open-kanban">Ver tablero ›</button>
              </div>
            </div>
          </div>
          <div class="card" style="margin-top:16px;">
            <div class="card-header"><h3>Solicitud para Devin</h3></div>
            <div class="card-body">
              <textarea rows="3" placeholder="Describí lo que necesitás que Devin revise o implemente…" data-field="devin-request"></textarea>
              <div class="flex justify-between items-center mt-2">
                <span class="text-sm text-muted">Devin recibirá el mensaje en modo demo.</span>
                <button class="btn btn-primary" data-action="ask-devin">Pedir ayuda a Devin</button>
              </div>
            </div>
          </div>
        </div>
        <div class="side-col side-panel">
          <div class="card">
            <div class="card-header"><h3>Actividad reciente</h3></div>
            <div class="card-body">
              <div class="text-sm text-muted">No hay actividad reciente en la demo.</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderActivityView() {
    return `
      <div class="card">
        <div class="card-header"><h2>Estado y actividad</h2></div>
        <div class="card-body">
          <p class="text-muted">Historial de transiciones, aprobaciones y acciones del equipo. En demo se muestran eventos ilustrativos.</p>
          <div class="timeline mt-3">
            <div style="padding:10px 0;border-bottom:1px solid var(--border);">
              <div class="text-sm"><strong>Devin</strong> completó <span class="font-mono">HU refinadas</span></div>
              <div class="text-sm text-muted">12 dic · SIMULADO</div>
            </div>
            <div style="padding:10px 0;border-bottom:1px solid var(--border);">
              <div class="text-sm"><strong>Copilot</strong> solicitó profundizar en integración externa</div>
              <div class="text-sm text-muted">11 dic · SIMULADO</div>
            </div>
            <div style="padding:10px 0;">
              <div class="text-sm"><strong>Usuario</strong> aprobó plan de investigación</div>
              <div class="text-sm text-muted">10 dic · SIMULADO</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCommentsView() {
    return `
      <div class="card">
        <div class="card-header"><h2>Observaciones del equipo</h2></div>
        <div class="card-body">
          <p class="text-muted">Comentarios y aprobaciones del equipo. En demo no hay observaciones reales.</p>
          <div class="empty-state">Sin observaciones registradas</div>
        </div>
      </div>
    `;
  }

  function renderKanbanBoard(title, data) {
    const cols = [
      { key: 'ready', label: 'Listos', cls: 'ready' },
      { key: 'todo', label: 'Por completar', cls: 'todo' },
      { key: 'inprogress', label: 'Devin trabajando', cls: 'inprogress' },
      { key: 'copilot', label: 'Para Copilot', cls: 'copilot' },
      { key: 'notstarted', label: 'Sin iniciar', cls: 'notstarted' }
    ];
    const search = state.search.toLowerCase();
    return `
      <div class="card">
        <div class="card-header">
          <h3>${escapeHtml(title)}</h3>
          <input type="text" class="search-input" placeholder="Buscar tareas" data-field="search" value="${escapeHtml(state.search)}" />
        </div>
        <div class="card-body">
          <div class="kanban-board">
            ${cols.map(c => {
              const items = (data[c.key] || []).filter(i => i.title.toLowerCase().includes(search) || i.meta.toLowerCase().includes(search));
              return `
                <div class="kanban-col">
                  <div class="kanban-header ${c.cls}">
                    <span>${escapeHtml(c.label)}</span>
                    <div style="display:flex;align-items:center;gap:6px;">
                      <span class="dot"></span>
                      <span>${items.length}</span>
                    </div>
                  </div>
                  <div class="kanban-body">
                    ${items.length ? items.map(i => `
                      <div class="kanban-card ${c.cls} ${i.disabled ? 'disabled' : ''}" data-action="kanban-detail" data-id="${escapeHtml(i.id)}">
                        <div class="kanban-card-title">${escapeHtml(i.title)}</div>
                        <div class="kanban-card-meta">${escapeHtml(i.meta)}</div>
                      </div>
                    `).join('') : '<div class="empty-state">Sin tarjetas</div>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderModal() {
    const { type, data } = state.modal || {};
    if (type === 'deliverables') return renderDeliverablesModal();
    if (type === 'motor') return renderMotorModal();
    if (type === 'kanban') return renderKanbanModal();
    if (type === 'detail') return renderDetailModal(data);
    if (type === 'task-contract') return renderTaskContractModal();
    return '';
  }

  function renderDeliverablesModal() {
    const search = state.search.toLowerCase();
    const filtered = DELIVERABLES.filter(d => d.title.toLowerCase().includes(search));
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head">
            <div>
              <div class="text-sm text-muted">Génesis</div>
              <h2>Entregables de Génesis</h2>
            </div>
            <button class="close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="flex justify-between items-center mb-3">
              <span class="status-pill completed">Etapa completada</span>
              <div class="card" style="background:var(--surface-raised);padding:10px 14px;display:flex;align-items:center;gap:12px;">
                <span>Paquete técnico para Business Model</span>
                <span class="status-pill completed">4 de 4 aprobados</span>
                <button class="btn btn-ghost" data-action="toggle-expand">Ver los 4 entregables</button>
              </div>
            </div>
            <input type="text" class="search-input mb-3" placeholder="Buscar entregables" data-field="search" value="${escapeHtml(state.search)}" />
            <div class="kanban-board">
              ${['ready','todo','inprogress','copilot','notstarted'].map(k => {
                const items = filtered.filter(d => d.status === k || (k === 'ready' && d.status === 'ready'));
                return `
                  <div class="kanban-col">
                    <div class="kanban-header ${k}">
                      <span>${k === 'ready' ? 'Listos' : k === 'todo' ? 'Por completar' : k === 'inprogress' ? 'Devin trabajando' : k === 'copilot' ? 'Para Copilot' : 'Sin iniciar'}</span>
                      <div style="display:flex;align-items:center;gap:6px;"><span class="dot"></span><span>${items.length}</span></div>
                    </div>
                    <div class="kanban-body">
                      ${items.map(i => `
                        <div class="kanban-card ${k}">
                          <div class="kanban-card-title">${escapeHtml(i.title)}</div>
                          <div class="kanban-card-meta">${escapeHtml(i.meta)}</div>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMotorModal() {
    const activeTab = state.modalData?.tab || 'model';
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal modal-wide" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head">
            <div>
              <div class="text-sm text-muted">Génesis</div>
              <h2>Motor de Inteligencia Arquitectónica</h2>
            </div>
            <button class="close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="card" style="background:var(--surface-raised);margin-bottom:16px;">
              <div class="card-body flex justify-between items-center">
                <div>
                  <span class="status-pill pending">${escapeHtml(MOTOR.status)}</span>
                  <span class="text-muted text-sm" style="margin-left:12px;">
                    ${MOTOR.components} componente · ${MOTOR.relations} relaciones · ${MOTOR.errors} errores de gobierno · ${MOTOR.warnings} advertencia / hipótesis
                  </span>
                </div>
                <div class="flex gap-2">
                  <button class="btn">Editar modelo interactivamente</button>
                  <button class="btn">Descargar diagrama</button>
                </div>
              </div>
            </div>
            <div class="sub-tabs">
              ${MOTOR.tabs.map(t => `
                <button class="sub-tab ${activeTab === t.key ? 'active' : ''}" data-action="motor-tab" data-tab="${t.key}">${escapeHtml(t.label)}</button>
              `).join('')}
            </div>
            ${activeTab === 'model' ? `
              <div class="diagram-canvas" style="min-height:300px;background:#181C22;border:1px solid var(--border);">
                <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;">
                  <div style="width:140px;height:60px;background:#2B323C;border:1px solid var(--accent-steel);border-radius:8px;display:grid;place-items:center;margin:0 auto;">
                    <span style="font-weight:500;">${escapeHtml(MOTOR.componentsList[0].shortName)}</span>
                  </div>
                </div>
              </div>
              <h3 style="margin-top:16px;">Componentes (${MOTOR.components})</h3>
              <div class="card" style="margin-top:8px;">
                ${MOTOR.componentsList.map(c => `
                  <div class="compact-row">
                    <div class="row-main">
                      <span class="row-title">${escapeHtml(c.shortName)}</span>
                      <span class="row-meta">${escapeHtml(c.technology)}</span>
                    </div>
                    <button class="btn btn-ghost row-action" data-action="toggle-component" data-id="${escapeHtml(c.id)}">Ver ficha ▾</button>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="empty-state">Vista ${escapeHtml(activeTab)} en construcción</div>`}
          </div>
        </div>
      </div>
    `;
  }

  function renderKanbanModal() {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal modal-wide" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head">
            <h2>Tablero de Génesis</h2>
            <button class="close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            ${renderKanbanBoard('Tablero de Génesis', KANBAN)}
          </div>
        </div>
      </div>
    `;
  }

  function renderDetailModal(data) {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head">
            <h2>${escapeHtml(data.title)}</h2>
            <button class="close-btn" data-action="close-modal">✕</button>
          </div>
          <div class="modal-body">
            <p class="text-muted">Detalle ilustrativo de la tarea. En producción se conecta con datos reales del backend.</p>
            <div class="card" style="background:var(--surface-raised);margin-top:12px;">
              <div class="card-body">
                <div class="text-sm text-muted">ID</div>
                <div class="font-mono mb-2">${escapeHtml(data.id)}</div>
                <div class="text-sm text-muted">Estado</div>
                <div>${escapeHtml(data.meta)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTaskContractModal() {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal" role="dialog" aria-modal="true" data-modal-panel>
          <div class="modal-head"><h2>Contrato de investigación</h2><button class="close-btn" data-action="close-modal">✕</button></div>
          <div class="modal-body">
            <p class="text-muted">Contrato ilustrativo entre Copilot y Devin para el proceso de solicitudes internas.</p>
            <div class="card" style="background:var(--surface-raised);margin-top:12px;"><div class="card-body">
              <p><strong>Task ID:</strong> AF-TASK-001</p>
              <p><strong>Tipo:</strong> LEGACY_DISCOVERY</p>
              <p><strong>Objetivo:</strong> Reconstruir el proceso de creación de solicitudes internas.</p>
              <p><strong>Restricciones:</strong> No modificar código, no ejecutar operaciones destructivas, no alterar bases de datos.</p>
            </div></div>
          </div>
        </div>
      </div>
    `;
  }

  // Manejadores
  function handleClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;

    const actions = {
      'select-role': () => {
        state.role = button.dataset.role;
        state.screen = 'app';
        save();
        render();
        toast(`Perfil: ${ROLES[state.role].name}`);
      },
      'change-role': () => { state.screen = 'login'; save(); render(); },
      'logout': () => { state.screen = 'login'; state.role = null; save(); render(); },
      'set-stage': () => { state.stage = button.dataset.stage; state.section = 'work'; save(); render(); },
      'set-section': () => { state.section = button.dataset.section; save(); render(); },
      'set-subtab': () => { state.subTab = button.dataset.subtab; save(); render(); },
      'continue': () => {
        const idx = STAGES.findIndex(s => s.key === state.stage);
        const next = STAGES[idx + 1];
        if (next) { state.stage = next.key; state.section = 'work'; save(); render(); }
      },
      'view-details': () => { state.modal = { type: 'detail', data: { id: 'DET-GEN', title: 'Detalles de Génesis', meta: 'Vista de detalle preservada' } }; render(); },
      'next-step': () => toast('Próximo paso: revisar entregables pendientes.'),
      'resources': () => toast('Menú Recursos: acceso a Motor, .md y diagramas.'),
      'project-menu': () => toast('Selector de proyecto deshabilitado en demo.'),
      'open-kanban': () => { state.modal = { type: 'kanban' }; state.search = ''; render(); },
      'open-deliverables': () => { state.modal = { type: 'deliverables' }; state.search = ''; render(); },
      'open-motor': () => { state.modal = { type: 'motor', data: { tab: 'model' } }; state.search = ''; render(); },
      'open-task-contract': () => { state.modal = { type: 'task-contract' }; render(); },
      'close-modal': () => { if (event.target.closest('[data-modal-panel]') && !event.target.closest('.close-btn')) return; state.modal = null; state.search = ''; render(); },
      'motor-tab': () => { state.modal = { type: 'motor', data: { tab: button.dataset.tab } }; render(); },
      'toggle-component': () => {
        const id = button.dataset.id;
        const comp = MOTOR.componentsList.find(c => c.id === id);
        if (comp) toast(`Ficha de ${comp.shortName}: tipo ${comp.type}, origen ${comp.origin}.`);
      },
      'kanban-detail': () => {
        const id = button.dataset.id;
        const all = [...KANBAN.ready, ...KANBAN.todo, ...KANBAN.inprogress, ...KANBAN.copilot, ...KANBAN.notstarted];
        const item = all.find(i => i.id === id);
        if (item) { state.modal = { type: 'detail', data: item }; render(); }
      },
      'view-entity': () => {
        const id = button.dataset.id;
        const ent = ENTITIES.find(e => e.id === id);
        if (ent) toast(`Atributos de ${ent.name}: datos ficticios en demo.`);
      },
      'ask-devin': () => {
        const textarea = document.querySelector('[data-field="devin-request"]');
        const val = textarea?.value.trim();
        if (!val) { toast('Ingresá una solicitud para Devin.', 'error'); return; }
        toast('Solicitud enviada a Devin (demo).');
        textarea.value = '';
      },
      'more-actions': () => toast('Más acciones: Rehacer desde Génesis (deshabilitado).'),
      'download-md': () => toast('Descarga .md en demo.'),
      'view-diagrams': () => toast('Visor de diagramas en demo.'),
      'toggle-expand': () => toast('Entregables expandidos.')
    };

    if (actions[action]) {
      event.preventDefault();
      actions[action]();
    }
  }

  function handleInput(event) {
    const el = event.target.closest('[data-field]');
    if (!el) return;
    const field = el.dataset.field;
    if (field === 'search') {
      state.search = el.value;
      render();
      // Restaurar foco en el input recreado
      const next = document.querySelector(`[data-field="search"][value="${CSS.escape(el.value)}"]`) || document.querySelector('[data-field="search"]');
      if (next) { next.focus(); next.setSelectionRange(el.value.length, el.value.length); }
    }
  }

  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.modal) { state.modal = null; state.search = ''; render(); } });

  // Inicialización
  (function init() {
    const params = new URLSearchParams(location.search);
    load();
    const autoRole = params.get('autostart');
    if (autoRole && ROLES[autoRole]) {
      state.role = autoRole;
      state.screen = 'app';
      if (params.get('stage')) state.stage = params.get('stage');
      if (params.get('section')) state.section = params.get('section');
      if (params.get('subtab')) state.subTab = params.get('subtab');
      const modalParam = params.get('modal');
      if (['deliverables','motor','kanban','task-contract'].includes(modalParam)) {
        state.modal = { type: modalParam, data: modalParam === 'motor' ? { tab: 'model' } : null };
      }
    }
    if (state.screen !== 'login' && !state.role) state.screen = 'login';
    render();
  })();
})();
