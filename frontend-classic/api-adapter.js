// Adaptador: Frontend clasico (HTML/CSS/JS) + Backend Spring Boot
const API = (function () {
  const API_URL = '/api';
  let token = localStorage.getItem('agentic_fabric_token') || null;
  let currentRevisionId = null;

  async function request(path, opts = {}) {
    const url = API_URL + path;
    const res = await fetch(url, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {})
      }
    });
    if (res.status === 401) {
      localStorage.removeItem('agentic_fabric_token');
      token = null;
      throw new Error('Sesion expirada');
    }
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Error ${res.status}`);
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) return res.json();
    if (contentType.includes('application/zip') || contentType.includes('octet-stream')) return res.blob();
    return res.text();
  }

  // Mapa de roles visibles del frontend a roles del backend
  const ROLE_MAP = {
    business: 'BUSINESS',
    architect: 'ARCHITECT',
    technical: 'TECHNICAL',
    reviewer: 'REVIEWER'
  };

  // Convierte una iniciativa del backend al formato que espera el frontend clasico
  async function backendToFrontend(project, initiative, revision) {
    currentRevisionId = revision?.id || null;
    const fields = parseJSON(revision?.fields, {});
    const answers = {
      problem: { text: fields.problem || initiative.title || '', impact: '', team: '', users: fields.users || '' },
      case: { trigger: '', steps: fields.currentProcess || '', people: '', tools: '', result: '', example: '', volume: fields.volume || '', data: fields.data || '' },
      exceptions: { frequent: '', rule: '', businessRules: fields.businessRules || '', constraints: fields.constraints || '' },
      scope: { in: fields.scope || '', out: fields.outOfScope || '' },
      success: { expected: fields.success || '', currentMetric: '' }
    };
    const created = initiative.createdAt || new Date().toISOString();
    const openItems = parseJSON(revision?.openItems, []);
    const approvals = parseApprovals(revision?.approvals);

    // Cargar entidades enriquecidas del dominio cuando existan.
    let decisions = [];
    let traceLinks = [];
    let genesisDesign = null;
    let businessModelCanvas = null;
    let requirementCatalog = null;
    try {
      decisions = await request(`/decisions/revision/${currentRevisionId}`);
      traceLinks = await request(`/trace-links/revision/${currentRevisionId}`);
      genesisDesign = await request(`/genesis-design/revision/${currentRevisionId}`).catch(() => null);
      businessModelCanvas = await request(`/business-model-canvas/revision/${currentRevisionId}`).catch(() => null);
      requirementCatalog = await request(`/requirement-catalog/revision/${currentRevisionId}`).catch(() => null);
    } catch (err) {
      console.warn('No se pudieron cargar entidades enriquecidas:', err.message);
    }

    return {
      id: initiative.id,
      title: initiative.title,
      client: project.name || '',
      industry: project.templateKey || 'Otros',
      owner: 'Juan Bautista Galan',
      stage: mapStatus(initiative.status),
      createdAt: created,
      updatedAt: initiative.updatedAt || created,
      transcript: '',
      prep: { answers: {}, completedAt: null },
      callFicha: {
        status: mapRevisionState(revision?.state),
        version: revision?.revisionNumber || 1,
        workRevision: revision?.revisionNumber || 1,
        answers,
        answerStates: {},
        transcript: { mode: 'none', text: '', link: '', authorized: false, savedAt: null },
        suggestions: [],
        confirmedSnapshot: null,
        openItems: openItems.map((it, idx) => ({
          id: it.id || `OI-${idx}`,
          field: it.field || '',
          question: typeof it === 'string' ? it : (it.question || ''),
          answered: it.answered || false
        }))
      },
      discovery: {
        problem: fields.problem || '',
        objective: fields.objective || '',
        users: fields.users || '',
        volume: fields.volume || '',
        currentProcess: fields.currentProcess || '',
        scope: fields.scope || '',
        outOfScope: fields.outOfScope || '',
        businessRules: fields.businessRules || '',
        data: fields.data || '',
        constraints: fields.constraints || '',
        success: fields.success || '',
        statuses: {
          problem: fields.problem ? 'confirmed' : 'missing',
          objective: fields.objective ? 'confirmed' : 'missing',
          users: fields.users ? 'confirmed' : 'missing',
          volume: fields.volume ? 'confirmed' : 'missing',
          currentProcess: fields.currentProcess ? 'confirmed' : 'missing',
          scope: fields.scope ? 'confirmed' : 'missing',
          outOfScope: fields.outOfScope ? 'confirmed' : 'missing',
          businessRules: fields.businessRules ? 'confirmed' : 'missing',
          data: fields.data ? 'confirmed' : 'missing',
          constraints: fields.constraints ? 'confirmed' : 'missing',
          success: fields.success ? 'confirmed' : 'missing'
        }
      },
      solution: { summary: fields.solutionSummary || '', workflow: [], agents: [], integrations: [], humanControl: '', aiRequirements: [], provider: 'No definido', risks: [], status: 'missing' },
      architecture: { experience: fields.architectureExperience || '', orchestrator: '', capabilities: [], tools: [], dataStore: fields.dataStore || '', security: '', nfr: '', status: 'missing' },
      epics: [], backlog: [],
      testing: { strategy: fields.testingStrategy || '', pocScope: '', environments: '', status: 'missing' },
      decisions: decisions.map(d => ({
        id: d.decisionCode,
        title: d.title,
        detail: d.detail,
        status: mapDecisionStatus(d.status),
        blocking: d.blocking
      })),
      traceLinks: traceLinks || [],
      genesisDesign: genesisDesign || null,
      businessModelCanvas: businessModelCanvas || null,
      requirementCatalog: requirementCatalog || null,
      approvals,
      history: []
    };
  }

  function mapDecisionStatus(status) {
    switch (status) {
      case 'CONFIRMED': return 'confirmed';
      case 'PROPOSED': return 'proposed';
      case 'ASSUMPTION': return 'assumption';
      case 'REJECTED': return 'missing';
      default: return 'missing';
    }
  }

  function mapStatus(status) {
    switch (status) {
      case 'READY_TO_BUILD': return 'validation';
      case 'IN_REVIEW': return 'solution';
      case 'ARCHIVED': return 'validation';
      default: return 'discovery';
    }
  }

  function mapRevisionState(state) {
    switch (state) {
      case 'PUBLISHED': return 'confirmed';
      case 'APPROVED': return 'confirmed';
      case 'REJECTED': return 'draft';
      default: return 'draft';
    }
  }

  function parseApprovals(approvals) {
    const result = { business: false, architect: false, technical: false, reviewer: false };
    if (!Array.isArray(approvals)) return result;
    approvals.forEach(a => {
      const key = Object.keys(ROLE_MAP).find(k => ROLE_MAP[k] === a.role);
      if (key) result[key] = a.decision === 'APPROVED';
    });
    return result;
  }

  function parseJSON(value, fallback) {
    if (!value) return fallback;
    try { return JSON.parse(value); } catch { return fallback; }
  }

  // Convierte la iniciativa del frontend al formato de campos del backend
  function frontendToFields(initiative) {
    const d = initiative.discovery || {};
    const s = initiative.solution || {};
    const a = initiative.architecture || {};
    return {
      problem: d.problem || '',
      objective: d.objective || '',
      users: d.users || '',
      volume: d.volume || '',
      currentProcess: d.currentProcess || '',
      scope: d.scope || '',
      outOfScope: d.outOfScope || '',
      businessRules: d.businessRules || '',
      data: d.data || '',
      constraints: d.constraints || '',
      success: d.success || '',
      solutionSummary: s.summary || '',
      architectureExperience: a.experience || '',
      dataStore: a.dataStore || '',
      testingStrategy: a.strategy || ''
    };
  }

  return {
    isLoggedIn() { return !!token; },

    logout() {
      token = null;
      localStorage.removeItem('agentic_fabric_token');
      currentRevisionId = null;
    },

    async login(email) {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      token = data.token;
      localStorage.setItem('agentic_fabric_token', token);
      return data;
    },

    async getCurrentUser() {
      return request('/users/me');
    },

    async getProjects() {
      return request('/projects');
    },

    async createProject(name, description = '') {
      return request('/projects', {
        method: 'POST',
        body: JSON.stringify({ name, description })
      });
    },

    async getInitiatives(projectId) {
      return request(`/initiatives/project/${projectId}`);
    },

    async createInitiative(projectId, code, title) {
      return request('/initiatives', {
        method: 'POST',
        body: JSON.stringify({ projectId, code, title })
      });
    },

    async loadInitiative(initiativeId) {
      const projects = await request('/projects');
      if (!projects.length) return null;
      let project = projects[0];
      let initiative;
      if (initiativeId) {
        for (const p of projects) {
          const list = await request(`/initiatives/project/${p.id}`);
          const found = list.find(x => x.id === initiativeId);
          if (found) { project = p; initiative = found; break; }
        }
      }
      if (!initiative) {
        const list = await request(`/initiatives/project/${project.id}`);
        if (!list.length) return null;
        initiative = list[0];
      }
      const revision = await request(`/revisions/initiative/${initiative.id}/current`);
      return backendToFrontend(project, initiative, revision);
    },

    async saveInitiative(initiative) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      const fields = frontendToFields(initiative);
      const openItems = (initiative.callFicha?.openItems || []).map(it => ({
        id: it.id || `OI-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        field: it.field || '',
        question: it.question || '',
        answered: it.answered || false
      }));
      const data = await request(`/revisions/${currentRevisionId}/fields`, {
        method: 'PATCH',
        body: JSON.stringify({ fields: JSON.stringify(fields), openItems: JSON.stringify(openItems) })
      });
      currentRevisionId = data.id;
      return data;
    },

    async publishRevision() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/revisions/${currentRevisionId}/publish`, { method: 'POST' });
    },

    async submitApproval(role, decision, comment) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      const backendRole = ROLE_MAP[role];
      if (!backendRole) throw new Error('Rol no valido');
      return request(`/approvals/revision/${currentRevisionId}/role/${backendRole}`, {
        method: 'POST',
        body: JSON.stringify({ decision: decision ? 'APPROVED' : 'REJECTED', comment: comment || '' })
      });
    },

    async checkReadyToBuild() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/approvals/revision/${currentRevisionId}/ready-to-build`);
    },

    async generateBacklog() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/ai/generate-backlog/${currentRevisionId}`, { method: 'POST' });
    },

    async validateQuality() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/ai/validate-quality/${currentRevisionId}`, { method: 'POST' });
    },

    async generateExecutiveSummary() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/ai/executive-summary/${currentRevisionId}`, { method: 'POST' });
    },

    async exportPackage() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/export/${currentRevisionId}/download`);
    },

    async recommendArchitectureOption(questionKey, selectedOption) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/ai/recommend-architecture-option/${currentRevisionId}`, {
        method: 'POST',
        body: JSON.stringify({ questionKey, selectedOption })
      });
    },

    async extractFromTranscription(transcription) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/ai/transcribe/${currentRevisionId}`, {
        method: 'POST',
        body: JSON.stringify({ transcription })
      });
    },

    async analyzeArchitectureImage(imageFile) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      const formData = new FormData();
      formData.append('image', imageFile);
      const url = `${API_URL}/ai/analyze-architecture-image/${currentRevisionId}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      if (res.status === 401) {
        localStorage.removeItem('agentic_fabric_token');
        token = null;
        throw new Error('Sesion expirada');
      }
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Error ${res.status}`);
      }
      return res.json();
    },

    async getArchitectureDiagram() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      try {
        return await request(`/architecture-diagrams/revision/${currentRevisionId}`);
      } catch (err) {
        if (err.message && err.message.includes('404')) return null;
        throw err;
      }
    },

    async saveArchitectureDiagram(diagram) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/architecture-diagrams/revision/${currentRevisionId}`, {
        method: 'POST',
        body: JSON.stringify(diagram)
      });
    },

    async analyzeImpact(nodeId) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/architecture-diagrams/impact-analysis/${currentRevisionId}`, {
        method: 'POST',
        body: JSON.stringify({ nodeId })
      });
    },

    // DecisionLog
    async getDecisions() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/decisions/revision/${currentRevisionId}`);
    },
    async saveDecision(decision) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request('/decisions', {
        method: 'POST',
        body: JSON.stringify({ ...decision, revisionId: currentRevisionId })
      });
    },
    async deleteDecision(id) {
      return request(`/decisions/${id}`, { method: 'DELETE' });
    },

    // TraceLink
    async getTraceLinks() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/trace-links/revision/${currentRevisionId}`);
    },
    async getTraceLinksBySource(type, id) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/trace-links/revision/${currentRevisionId}/source?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`);
    },
    async getTraceLinksByTarget(type, id) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request(`/trace-links/revision/${currentRevisionId}/target?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`);
    },
    async saveTraceLink(link) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request('/trace-links', {
        method: 'POST',
        body: JSON.stringify({ ...link, revisionId: currentRevisionId })
      });
    },
    async deleteTraceLink(id) {
      return request(`/trace-links/${id}`, { method: 'DELETE' });
    },

    // Genesis design
    async getGenesisDesign() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      try {
        return await request(`/genesis-design/revision/${currentRevisionId}`);
      } catch (err) {
        if (err.message && err.message.includes('404')) return null;
        throw err;
      }
    },
    async saveGenesisDesign(design) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request('/genesis-design', {
        method: 'POST',
        body: JSON.stringify({ ...design, revisionId: currentRevisionId })
      });
    },

    // Business Model Canvas
    async getBusinessModelCanvas() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      try {
        return await request(`/business-model-canvas/revision/${currentRevisionId}`);
      } catch (err) {
        if (err.message && err.message.includes('404')) return null;
        throw err;
      }
    },
    async saveBusinessModelCanvas(canvas) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request('/business-model-canvas', {
        method: 'POST',
        body: JSON.stringify({ ...canvas, revisionId: currentRevisionId })
      });
    },

    // Requirement catalog
    async getRequirementCatalog() {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      try {
        return await request(`/requirement-catalog/revision/${currentRevisionId}`);
      } catch (err) {
        if (err.message && err.message.includes('404')) return null;
        throw err;
      }
    },
    async saveRequirementCatalog(catalog) {
      if (!currentRevisionId) throw new Error('No hay revision activa');
      return request('/requirement-catalog', {
        method: 'POST',
        body: JSON.stringify({ ...catalog, revisionId: currentRevisionId })
      });
    },

    getRevisionId() { return currentRevisionId; }
  };
})();
